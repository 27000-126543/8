import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Vehicles from "./pages/Vehicles";
import Energy from "./pages/Energy";
import Catering from "./pages/Catering";
import Restrooms from "./pages/Restrooms";
import Inspection from "./pages/Inspection";
import Analytics from "./pages/Analytics";
import Permissions from "./pages/Permissions";
import Layout from "./components/Layout";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
        <Route path="/vehicles" element={<Layout><Vehicles /></Layout>} />
        <Route path="/energy" element={<Layout><Energy /></Layout>} />
        <Route path="/catering" element={<Layout><Catering /></Layout>} />
        <Route path="/restrooms" element={<Layout><Restrooms /></Layout>} />
        <Route path="/inspection" element={<Layout><Inspection /></Layout>} />
        <Route path="/analytics" element={<Layout><Analytics /></Layout>} />
        <Route path="/permissions" element={<Layout><Permissions /></Layout>} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}
