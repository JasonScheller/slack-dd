"""Generic Slack workspace scraper via conversations.history API."""

import json
import os
import re
import time
import urllib.request
import urllib.parse
from typing import Callable, Optional


def _slack_api(base_url: str, token: str, d_cookie: str, method: str, params: dict = None):
    """Call a Slack API method with auth. Returns parsed JSON or raises."""
    if params is None:
        params = {}
    params['token'] = token
    data = urllib.parse.urlencode(params).encode()
    req = urllib.request.Request(f"{base_url}/{method}", data=data)
    req.add_header('Cookie', f'd={d_cookie}')
    req.add_header('Content-Type', 'application/x-www-form-urlencoded')

    for attempt in range(5):
        try:
            resp = urllib.request.urlopen(req, timeout=30)
            result = json.loads(resp.read())
            if result.get('ok'):
                return result
            elif result.get('error') == 'ratelimited':
                retry_after = int(resp.headers.get('Retry-After', 10))
                time.sleep(retry_after + 1)
                continue
            else:
                return result
        except Exception as e:
            if attempt == 4:
                raise
            time.sleep(5 * (attempt + 1))
    return {'ok': False, 'error': 'max_retries'}


def extract_workspace_domain(url: str) -> str:
    """Extract workspace subdomain from various Slack URL formats.

    Handles:
      - https://xyz.slack.com/...
      - https://app.slack.com/client/TXXXXXX/...
      - https://join.slack.com/t/xyz/...
      - xyz (plain subdomain)
      - https://somecompany.com/community (non-slack URL — extracts domain prefix as guess)
    """
    url = url.strip().rstrip('/')
    # Direct match: xyz.slack.com
    m = re.search(r'https?://([^.]+)\.slack\.com', url)
    if m:
        domain = m.group(1)
        if domain not in ('app', 'join', 'api', 'files'):
            return domain
    # join.slack.com/t/xyz/... pattern
    m = re.search(r'slack\.com/t/([^/]+)', url)
    if m:
        return m.group(1)
    # Plain subdomain
    if re.match(r'^[a-zA-Z0-9_-]+$', url):
        return url
    # Non-slack URL like https://dlthub.com/community — extract domain prefix as best guess
    m = re.search(r'https?://([^./]+)', url)
    if m:
        return m.group(1)
    # Fallback
    url = re.sub(r'https?://', '', url)
    return url.split('.')[0].split('/')[0]


def validate_credentials(workspace_url: str, token: str, d_cookie: str) -> dict:
    """Test credentials by calling conversations.list. Returns channel list or raises."""
    domain = extract_workspace_domain(workspace_url)
    base_url = f"https://{domain}.slack.com/api"
    try:
        result = _slack_api(base_url, token, d_cookie, 'conversations.list', {
            'types': 'public_channel', 'limit': '5', 'exclude_archived': 'true',
        })
    except Exception as e:
        raise ValueError(
            f"Could not connect to {domain}.slack.com. If the Slack URL is not "
            f"in the format 'https://workspace.slack.com', please use the actual "
            f"Slack workspace URL instead. Error: {e}"
        )
    if not result.get('ok'):
        err = result.get('error', 'unknown')
        if err == 'invalid_auth':
            raise ValueError(
                "Invalid credentials. Make sure both the xoxc token and d cookie "
                "are fresh (copied from an active browser session)."
            )
        raise ValueError(f"Slack API error: {err}")
    return {'domain': domain, 'channels_preview': len(result.get('channels', []))}


def scrape_workspace(
    workspace_url: str,
    token: str,
    d_cookie: str,
    output_dir: str,
    oldest: str = "1704067200",
    progress_callback: Optional[Callable] = None,
) -> dict:
    """
    Scrape all public channels, users, and messages from a Slack workspace.

    Args:
        workspace_url: Slack workspace URL or subdomain
        token: xoxc- token
        d_cookie: d= cookie value
        output_dir: Directory to save scraped JSON files
        oldest: Unix timestamp string for earliest messages
        progress_callback: Called with (field, value) to update job progress

    Returns:
        Summary dict with channels_total, messages_total, users_total
    """
    domain = extract_workspace_domain(workspace_url)
    base_url = f"https://{domain}.slack.com/api"
    os.makedirs(output_dir, exist_ok=True)

    def update(field, value):
        if progress_callback:
            progress_callback(field, value)

    # 1. Fetch all channels
    all_channels = []
    cursor = None
    while True:
        params = {'types': 'public_channel', 'limit': '200', 'exclude_archived': 'false'}
        if cursor:
            params['cursor'] = cursor
        result = _slack_api(base_url, token, d_cookie, 'conversations.list', params)
        if not result.get('ok'):
            raise RuntimeError(f"Failed to fetch channels: {result.get('error')}")
        all_channels.extend(result.get('channels', []))
        cursor = result.get('response_metadata', {}).get('next_cursor', '')
        if not cursor:
            break
        time.sleep(1)

    channels_meta = [
        {
            'id': ch['id'], 'name': ch['name'], 'is_channel': True,
            'is_private': ch.get('is_private', False), 'is_im': False,
            'is_mpim': False, 'is_archived': ch.get('is_archived', False),
            'num_members': ch.get('num_members', 0),
        }
        for ch in all_channels
    ]
    with open(os.path.join(output_dir, '_channels.json'), 'w') as f:
        json.dump(channels_meta, f, indent=2)

    active_channels = [ch for ch in all_channels if not ch.get('is_archived', False)]
    update('channels_total', len(active_channels))

    # 2. Fetch users
    users_map = {}
    cursor = None
    while True:
        params = {'limit': '200'}
        if cursor:
            params['cursor'] = cursor
        result = _slack_api(base_url, token, d_cookie, 'users.list', params)
        if not result.get('ok'):
            break  # Non-fatal
        for member in result.get('members', []):
            uid = member['id']
            name = member.get('real_name') or member.get('name') or uid
            users_map[uid] = name
        update('users_fetched', len(users_map))
        cursor = result.get('response_metadata', {}).get('next_cursor', '')
        if not cursor:
            break
        time.sleep(1.2)

    with open(os.path.join(output_dir, '_users.json'), 'w') as f:
        json.dump(users_map, f)

    # 3. Fetch messages per channel
    total_messages = 0
    for idx, ch in enumerate(sorted(active_channels, key=lambda x: -x.get('num_members', 0))):
        ch_id = ch['id']
        ch_name = ch['name']
        update('current_channel', ch_name)

        messages = []
        cursor = None
        while True:
            params = {
                'channel': ch_id, 'oldest': oldest,
                'limit': '200', 'inclusive': 'true',
            }
            if cursor:
                params['cursor'] = cursor
            result = _slack_api(base_url, token, d_cookie, 'conversations.history', params)
            if not result.get('ok'):
                break
            messages.extend(result.get('messages', []))
            if not result.get('has_more', False):
                break
            cursor = result.get('response_metadata', {}).get('next_cursor', '')
            if not cursor:
                break
            time.sleep(1.2)

        messages.sort(key=lambda m: float(m.get('ts', 0)))
        channel_data = {
            'channel_id': ch_id, 'channel_name': ch_name,
            'channel_type': 'Public', 'message_count': len(messages),
            'messages': messages,
        }
        safe_name = ch_name.replace('/', '_').replace(' ', '_')
        with open(os.path.join(output_dir, f'{safe_name}.json'), 'w') as f:
            json.dump(channel_data, f)

        total_messages += len(messages)
        update('channels_scraped', idx + 1)
        update('messages_fetched', total_messages)

    return {
        'channels_total': len(active_channels),
        'messages_total': total_messages,
        'users_total': len(users_map),
    }
