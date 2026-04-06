import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import JobList from './pages/JobList';
import NewAnalysis from './pages/NewAnalysis';
import JobStatus from './pages/JobStatus';
import AnalysisResults from './pages/AnalysisResults';
import CompareView from './pages/CompareView';

export default function App() {
  return (
    <BrowserRouter>
      <div style={{ minHeight: '100vh', padding: '32px 24px' }}>
        <Routes>
          <Route path="/" element={<JobList />} />
          <Route path="/new" element={<NewAnalysis />} />
          <Route path="/jobs/:jobId" element={<JobStatus />} />
          <Route path="/jobs/:jobId/results" element={<AnalysisResults />} />
          <Route path="/compare/:idA/:idB" element={<CompareView />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
