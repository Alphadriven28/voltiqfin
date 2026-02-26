import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { TelemetryProvider } from './contexts/TelemetryContext';
import AppShell from './components/layout/AppShell';
import DashboardOverview from './pages/DashboardOverview';
import FleetHealth from './pages/FleetHealth';
import VehicleDiagnostics from './pages/VehicleDiagnostics';
import PredictiveInsights from './pages/PredictiveInsights';
import AlertsRiskCenter from './pages/AlertsRiskCenter';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

export default function App() {
    return (
        <TelemetryProvider>
            <BrowserRouter>
                <Routes>
                    <Route element={<AppShell />}>
                        <Route path="/" element={<DashboardOverview />} />
                        <Route path="/fleet-health" element={<FleetHealth />} />
                        <Route path="/vehicle-diagnostics" element={<VehicleDiagnostics />} />
                        <Route path="/predictive-insights" element={<PredictiveInsights />} />
                        <Route path="/alerts" element={<AlertsRiskCenter />} />
                        <Route path="/reports" element={<Reports />} />
                        <Route path="/settings" element={<Settings />} />
                    </Route>
                </Routes>
            </BrowserRouter>
        </TelemetryProvider>
    );
}
