import { useState, useMemo } from 'react';
import {
    LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
    CartesianGrid, BarChart, Bar, AreaChart, Area,
} from 'recharts';
import {
    Battery, Thermometer, Zap, Gauge, Activity, AlertTriangle,
    MapPin, Radio, TrendingDown, TrendingUp,
} from 'lucide-react';
import ChartCard from '../components/shared/ChartCard';
import StatusBadge from '../components/shared/StatusBadge';
import { useTelemetry } from '../contexts/TelemetryContext';
import type { TelemetrySnapshot } from '../data/telemetryEngine';
import './VehicleDiagnostics.css';

const VEHICLE_IDS = ['V101', 'V102', 'V103', 'V104', 'V105', 'V106', 'V107', 'V108', 'V109', 'V110'];

export default function VehicleDiagnostics() {
    const { snapshots, getVehicle, history, secondsAgo, isStreaming } = useTelemetry();
    const [selectedId, setSelectedId] = useState(VEHICLE_IDS[0]);

    const vehicle = getVehicle(selectedId);
    const vehicleHistory = history.get(selectedId) || [];

    // ── Build chart data from rolling history ──
    const voltageHistory = useMemo(() =>
        vehicleHistory.map((s, i) => ({ timestamp: `T-${vehicleHistory.length - i}`, value: s.battery.packVoltage })),
        [vehicleHistory]
    );
    const currentHistory = useMemo(() =>
        vehicleHistory.map((s, i) => ({ timestamp: `T-${vehicleHistory.length - i}`, value: s.battery.packCurrent })),
        [vehicleHistory]
    );
    const tempHistory = useMemo(() =>
        vehicleHistory.map((s, i) => ({ timestamp: `T-${vehicleHistory.length - i}`, value: s.battery.batteryTemperature })),
        [vehicleHistory]
    );
    const socHistory = useMemo(() =>
        vehicleHistory.map((s, i) => ({ timestamp: `T-${vehicleHistory.length - i}`, value: s.battery.soc })),
        [vehicleHistory]
    );
    const stressHistory = useMemo(() =>
        vehicleHistory.map((s, i) => ({ timestamp: `T-${vehicleHistory.length - i}`, value: s.cloud.stressIndex })),
        [vehicleHistory]
    );
    const irHistory = useMemo(() =>
        vehicleHistory.map((s, i) => ({ timestamp: `T-${vehicleHistory.length - i}`, value: s.battery.internalResistance })),
        [vehicleHistory]
    );

    const tabs = ['Voltage', 'Current', 'Temperature', 'SOC', 'Stress Index'];
    const [activeTab, setActiveTab] = useState(0);

    const chartDataMap = [voltageHistory, currentHistory, tempHistory, socHistory, stressHistory];
    const chartColors = ['#2563EB', '#8B5CF6', '#EF4444', '#10B981', '#F59E0B'];
    const chartLabels = ['Voltage (V)', 'Current (A)', 'Temperature (°C)', 'SOC (%)', 'Stress Index'];

    if (!vehicle) {
        return (
            <div className="page">
                <div className="page-header">
                    <h1 className="page-title">Vehicle Diagnostics</h1>
                    <p className="page-subtitle">Waiting for live telemetry data…</p>
                </div>
            </div>
        );
    }

    const metrics = [
        {
            label: 'SOH',
            value: `${vehicle.battery.soh.toFixed(1)}%`,
            color: vehicle.battery.soh >= 90 ? '#10B981' : vehicle.battery.soh >= 85 ? '#F59E0B' : '#EF4444',
            icon: <Activity size={18} />,
        },
        {
            label: 'SOC',
            value: `${vehicle.battery.soc.toFixed(1)}%`,
            color: vehicle.battery.soc >= 50 ? '#10B981' : vehicle.battery.soc >= 20 ? '#F59E0B' : '#EF4444',
            icon: <Battery size={18} />,
        },
        {
            label: 'Pack Voltage',
            value: `${vehicle.battery.packVoltage.toFixed(2)}V`,
            color: '#2563EB',
            icon: <Zap size={18} />,
        },
        {
            label: 'Pack Current',
            value: `${vehicle.battery.packCurrent > 0 ? '+' : ''}${vehicle.battery.packCurrent.toFixed(1)}A`,
            color: vehicle.battery.packCurrent < 0 ? '#2563EB' : '#8B5CF6',
            icon: <Gauge size={18} />,
        },
        {
            label: 'Temperature',
            value: `${vehicle.battery.batteryTemperature.toFixed(1)}°C`,
            color: vehicle.battery.batteryTemperature > 45 ? '#EF4444' : vehicle.battery.batteryTemperature > 38 ? '#F59E0B' : '#10B981',
            icon: <Thermometer size={18} />,
        },
        {
            label: 'Int. Resistance',
            value: `${vehicle.battery.internalResistance.toFixed(3)}mΩ`,
            color: vehicle.battery.internalResistance > 3.5 ? '#EF4444' : '#3B82F6',
            icon: <Radio size={18} />,
        },
        {
            label: 'Stress Index',
            value: `${vehicle.cloud.stressIndex.toFixed(1)}`,
            color: vehicle.cloud.stressIndex > 65 ? '#EF4444' : vehicle.cloud.stressIndex > 35 ? '#F59E0B' : '#10B981',
            icon: <AlertTriangle size={18} />,
        },
        {
            label: 'Driver Score',
            value: `${vehicle.driverScorecard.score.toFixed(0)}`,
            color: vehicle.driverScorecard.score >= 85 ? '#10B981' : vehicle.driverScorecard.score >= 70 ? '#2563EB' : vehicle.driverScorecard.score >= 50 ? '#F59E0B' : '#EF4444',
            icon: vehicle.driverScorecard.trend === 'improving' ? <TrendingUp size={18} /> : vehicle.driverScorecard.trend === 'declining' ? <TrendingDown size={18} /> : <Activity size={18} />,
        },
    ];

    return (
        <div className="page">
            <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
                <div>
                    <h1 className="page-title">Vehicle Diagnostics</h1>
                    <p className="page-subtitle">
                        Live battery analysis —{' '}
                        {isStreaming && (
                            <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>
                                <Radio size={12} style={{ verticalAlign: 'middle', marginRight: 4, animation: 'pulse 1.5s infinite' }} />
                                updated {secondsAgo}s ago
                            </span>
                        )}
                    </p>
                </div>
                <select
                    className="input select"
                    style={{ width: 200 }}
                    value={selectedId}
                    onChange={e => setSelectedId(e.target.value)}
                >
                    {VEHICLE_IDS.map(id => (
                        <option key={id} value={id}>{id}</option>
                    ))}
                </select>
            </div>

            {/* Vehicle Header */}
            <div className="diag-header card" style={{ marginBottom: 'var(--space-6)' }}>
                <div className="diag-header-grid">
                    <div className="diag-header-item">
                        <span className="diag-header-label"><MapPin size={14} /> Vehicle ID</span>
                        <span className="diag-header-value">{vehicle.vehicleId}</span>
                    </div>
                    <div className="diag-header-item">
                        <span className="diag-header-label"><Zap size={14} /> Charging</span>
                        <span className="diag-header-value">{vehicle.cloud.chargingType}</span>
                    </div>
                    <div className="diag-header-item">
                        <span className="diag-header-label"><Gauge size={14} /> Speed</span>
                        <span className="diag-header-value">{vehicle.gps.speed} km/h</span>
                    </div>
                    <div className="diag-header-item">
                        <span className="diag-header-label"><Activity size={14} /> Driving Mode</span>
                        <StatusBadge status={vehicle.gps.drivingMode} />
                    </div>
                    <div className="diag-header-item">
                        <span className="diag-header-label"><AlertTriangle size={14} /> Degradation Risk</span>
                        <StatusBadge status={vehicle.cloud.degradationRisk} />
                    </div>
                    <div className="diag-header-item">
                        <span className="diag-header-label"><Radio size={14} /> Edge Signal</span>
                        <span className="diag-header-value">{vehicle.edge.signalQuality}% · {vehicle.edge.dataLatencyMs}ms</span>
                    </div>
                </div>
            </div>

            {/* Battery Summary Metrics */}
            <div className="grid grid-4 animate-stagger" style={{ marginBottom: 'var(--space-6)' }}>
                {metrics.map(m => (
                    <div key={m.label} className="diag-metric-card card">
                        <div className="diag-metric-icon" style={{ color: m.color, background: `${m.color}15` }}>
                            {m.icon}
                        </div>
                        <div className="diag-metric-info">
                            <span className="diag-metric-label">{m.label}</span>
                            <span className="diag-metric-value" style={{ color: m.color, transition: 'color 0.3s ease' }}>
                                {m.value}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Anomaly Flags */}
            {vehicle.cloud.anomalyFlags.length > 0 && (
                <div className="card" style={{
                    marginBottom: 'var(--space-6)', padding: 'var(--space-4)',
                    background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 'var(--radius-lg)',
                    display: 'flex', gap: 'var(--space-3)', alignItems: 'center', flexWrap: 'wrap',
                }}>
                    <AlertTriangle size={16} color="#DC2626" />
                    <span style={{ fontWeight: 600, color: '#DC2626', fontSize: 13 }}>Active Anomalies:</span>
                    {vehicle.cloud.anomalyFlags.map(f => (
                        <span key={f} style={{
                            fontSize: 11, fontWeight: 600, padding: '3px 8px',
                            borderRadius: 4, background: '#FEE2E2', color: '#DC2626',
                        }}>
                            {f.replace(/_/g, ' ')}
                        </span>
                    ))}
                </div>
            )}

            {/* Live Trend Analysis */}
            <ChartCard title="Live Trend Analysis" subtitle="Real-time parameter history (last ~2 min)">
                <div className="tabs">
                    {tabs.map((tab, idx) => (
                        <button
                            key={tab}
                            className={`tab ${activeTab === idx ? 'active' : ''}`}
                            onClick={() => setActiveTab(idx)}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
                <ResponsiveContainer width="100%" height={320}>
                    <AreaChart data={chartDataMap[activeTab]}>
                        <defs>
                            <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={chartColors[activeTab]} stopOpacity={0.2} />
                                <stop offset="100%" stopColor={chartColors[activeTab]} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                        <XAxis
                            dataKey="timestamp"
                            tick={{ fontSize: 11, fill: '#94A3B8' }}
                            axisLine={false}
                            tickLine={false}
                        />
                        <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                        <Tooltip
                            contentStyle={{ background: '#0F172A', border: 'none', borderRadius: 8, color: '#F8FAFC', fontSize: 12 }}
                        />
                        <Area
                            type="monotone"
                            dataKey="value"
                            stroke={chartColors[activeTab]}
                            strokeWidth={2.5}
                            fill="url(#trendGrad)"
                            dot={false}
                            name={chartLabels[activeTab]}
                            isAnimationActive={false}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </ChartCard>

            {/* Internal Resistance + Summary */}
            <div className="grid grid-2" style={{ marginTop: 'var(--space-6)' }}>
                <ChartCard title="Internal Resistance History" subtitle="Live resistance trend for this vehicle">
                    <ResponsiveContainer width="100%" height={260}>
                        <LineChart data={irHistory}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                            <XAxis dataKey="timestamp" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ background: '#0F172A', border: 'none', borderRadius: 8, color: '#F8FAFC', fontSize: 12 }} />
                            <Line type="monotone" dataKey="value" stroke="#EF4444" strokeWidth={2.5} dot={false} name="Resistance (mΩ)" isAnimationActive={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </ChartCard>

                <div className="card diag-degradation-summary">
                    <h3 className="card-title" style={{ marginBottom: 'var(--space-5)' }}>Live Summary</h3>
                    <div className="diag-degrad-grid">
                        <div className="diag-degrad-item">
                            <span className="diag-degrad-label">Capacity Fade</span>
                            <span className="diag-degrad-value" style={{ color: 'var(--color-critical)' }}>
                                {(100 - vehicle.battery.soh).toFixed(1)}%
                            </span>
                            <div className="diag-degrad-bar">
                                <div style={{ width: `${(100 - vehicle.battery.soh) * 3}%`, background: 'var(--color-critical)', height: '100%', borderRadius: 4, transition: 'width 0.6s ease' }} />
                            </div>
                        </div>
                        <div className="diag-degrad-item">
                            <span className="diag-degrad-label">Predicted Monthly Decline</span>
                            <span className="diag-degrad-value" style={{ color: 'var(--color-warning)' }}>
                                {vehicle.cloud.predictiveSohDeclineRate.toFixed(3)}%/mo
                            </span>
                        </div>
                        <div className="diag-degrad-item">
                            <span className="diag-degrad-label">Driver Category</span>
                            <span className="diag-degrad-value" style={{
                                color: vehicle.driverScorecard.category === 'Excellent' ? 'var(--color-success)' :
                                    vehicle.driverScorecard.category === 'Good' ? 'var(--color-primary)' :
                                        vehicle.driverScorecard.category === 'Moderate' ? 'var(--color-warning)' : 'var(--color-critical)',
                            }}>
                                {vehicle.driverScorecard.category}
                            </span>
                        </div>
                        <div className="diag-degrad-item">
                            <span className="diag-degrad-label">GPS Location</span>
                            <span className="diag-degrad-value" style={{ fontSize: 12 }}>
                                {vehicle.gps.latitude.toFixed(4)}, {vehicle.gps.longitude.toFixed(4)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
