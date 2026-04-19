import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import Dashboard from './pages/Dashboard';
import Billing from './pages/Billing';
import Inventory from './pages/Inventory';
import DemandEntry from './pages/DemandEntry';
import BillsHistory from './pages/BillsHistory';
import Offers from './pages/Offers';

function App() {
  return (
    <Routes>
      <Route path="/" element={<AppLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="billing" element={<Billing />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="demand" element={<DemandEntry />} />
        <Route path="bills" element={<BillsHistory />} />
        <Route path="offers" element={<Offers />} />
      </Route>
    </Routes>
  );
}

export default App;


