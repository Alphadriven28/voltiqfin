import {
    Truck,
    Zap,
    Activity,
    AlertTriangle,
    Battery,
    Clock,
    ArrowUpDown,
    Radio,
} from 'lucide-react';
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    LineChart, Line, CartesianGrid, Legend,
} from 'recharts';
import KpiCard from '../components/shared/KpiCard';
import ChartCard from '../components/shared/ChartCard';
import StatusBadge from '../components/shared/StatusBadge';
import { sohDistribution, degradationTrend, depotHealth, vehicles } from '../data/mockData';
import { useTelemetry } from '../contexts/TelemetryContext';
import { useState, useMemo } from 'react';
import './DashboardOverview.css';

export default function DashboardOverview() {
    const { snapshots, secondsAgo, isStreaming } = useTelemetry();

    const [sortField, setSortField] = useState<string>('stressIndex');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
    const [filterRisk, setFilterRisk] = useState<string>('All');

    // ── Live KPIs computed from streaming telemetry ──
    const liveKpis = useMemo(() => {
        if (snapshots.length === 0) return null;
        const totalVehicles = snapshots.length;
        const charging = snapshots.filter(s => s.cloud.chargingType !== 'Not Charging').length;
        const active = snapshots.filter(s => s.gps.drivingMode !== 'Idle' && s.gps.drivingMode !== 'Charging').length;
        const avgSoh = Number((snapshots.reduce((a, s) => a + s.battery.soh, 0) / totalVehicles).toFixed(1));
        const avgSoc = Number((snapshots.reduce((a, s) => a + s.battery.soc, 0) / totalVehicles).toFixed(1));
        const highRisk = snapshots.filter(s => s.cloud.degradationRisk === 'High' || s.cloud.stressIndex > 60).length;
        const avgStress = Number((snapshots.reduce((a, s) => a + s.cloud.stressIndex, 0) / totalVehicles).toFixed(1));

        return {
            totalVehicles,
            activeVehicles: active + charging,
            avgSoh,
            avgSoc,
            vehiclesAtRisk: highRisk,
            avgStress,
            sparkSoh: snapshots.map(s => s.battery.soh),
            sparkSoc: snapshots.map(s => s.battery.soc),
            sparkStress: snapshots.map(s => s.cloud.stressIndex),
        };
    }, [snapshots]);

    // ── Live vehicle table (from telemetry) ──
    const liveVehicles = useMemo(() => {
        if (snapshots.length === 0) return [];
        let data = [...snapshots];
        if (filterRisk !== 'All') {
            data = data.filter(s => s.cloud.degradationRisk === filterRisk);
        }
        data.sort((a, b) => {
            let aVal: number, bVal: number;
            switch (sortField) {
                case 'stressIndex': aVal = a.cloud.stressIndex; bVal = b.cloud.stressIndex; break;
                case 'soh': aVal = a.battery.soh; bVal = b.battery.soh; break;
                case 'soc': aVal = a.battery.soc; bVal = b.battery.soc; break;
                case 'temp': aVal = a.battery.batteryTemperature; bVal = b.battery.batteryTemperature; break;
                case 'current': aVal = a.battery.packCurrent; bVal = b.battery.packCurrent; break;
                case 'score': aVal = a.driverScorecard.score; bVal = b.driverScorecard.score; break;
                default: aVal = a.cloud.stressIndex; bVal = b.cloud.stressIndex;
            }
            return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
        });
        return data;
    }, [snapshots, sortField, sortDir, filterRisk]);

    const handleSort = (field: string) => {
        if (sortField === field) {
            setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDir('desc');
        }
    };

    const SortIcon = ({ field }: { field: string }) => (
        <ArrowUpDown
            size={12}
            style={{
                opacity: sortField === field ? 1 : 0.3,
                marginLeft: 4,
                verticalAlign: 'middle',
            }}
        />
    );

    // Use live values if streaming, fall back to static
    const kpiTotal = liveKpis?.totalVehicles ?? vehicles.length;
    const kpiActive = liveKpis?.activeVehicles ?? 0;
    const kpiSoh = liveKpis?.avgSoh ?? 0;
    const kpiRisk = liveKpis?.vehiclesAtRisk ?? 0;
    const kpiSoc = liveKpis?.avgSoc ?? 0;
    const kpiStress = liveKpis?.avgStress ?? 0;

    return (
        <div className="page">
            <div className="page-header">
                <h1 className="page-title">Dashboard Overview</h1>
                <p className="page-subtitle">
                    Real-time fleet battery intelligence —{' '}
                    {isStreaming ? (
                        <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>
                            <Radio size={12} style={{ verticalAlign: 'middle', marginRight: 4, animation: 'pulse 1.5s infinite' }} />
                            Live · updated {secondsAgo}s ago
                        </span>
                    ) : (
                        'Connecting…'
                    )}
                </p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-6 animate-stagger" style={{ marginBottom: 'var(--space-8)' }}>
                <KpiCard
                    label="Total Vehicles"
                    value={kpiTotal}
                    accentColor="#2563EB"
                    icon={<Truck size={18} color="#2563EB" />}
                    iconBg="#DBEAFE"
                />
                <KpiCard
                    label="Active / Charging"
                    value={kpiActive}
                    accentColor="#10B981"
                    icon={<Zap size={18} color="#10B981" />}
                    iconBg="#D1FAE5"
                    sparklineData={liveKpis?.sparkSoc}
                />
                <KpiCard
                    label="Avg Fleet SOH"
                    value={kpiSoh}
                    unit="%"
                    accentColor="#8B5CF6"
                    icon={<Activity size={18} color="#8B5CF6" />}
                    iconBg="#EDE9FE"
                    sparklineData={liveKpis?.sparkSoh}
                />
                <KpiCard
                    label="Vehicles at Risk"
                    value={kpiRisk}
                    accentColor="#EF4444"
                    icon={<AlertTriangle size={18} color="#EF4444" />}
                    iconBg="#FEE2E2"
                    sparklineData={liveKpis?.sparkStress}
                />
                <KpiCard
                    label="Average SOC"
                    value={kpiSoc}
                    unit="%"
                    accentColor="#F59E0B"
                    icon={<Battery size={18} color="#F59E0B" />}
                    iconBg="#FEF3C7"
                    sparklineData={liveKpis?.sparkSoc}
                />
                <KpiCard
                    label="Avg Stress Index"
                    value={kpiStress}
                    unit="/100"
                    accentColor="#6366F1"
                    icon={<Clock size={18} color="#6366F1" />}
                    iconBg="#EEF2FF"
                    sparklineData={liveKpis?.sparkStress}
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-3 animate-stagger" style={{ marginBottom: 'var(--space-8)' }}>
                <ChartCard title="SOH Distribution" subtitle="Battery health across entire fleet">
                    <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={sohDistribution} barSize={32}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                            <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                            <Tooltip
                                contentStyle={{
                                    background: '#0F172A',
                                    border: 'none',
                                    borderRadius: 8,
                                    color: '#F8FAFC',
                                    fontSize: 12,
                                    padding: '8px 12px',
                                }}
                            />
                            <Bar dataKey="count" radius={[6, 6, 0, 0]} name="Vehicles">
                                {sohDistribution.map((entry, index) => (
                                    <rect key={index} fill={entry.color} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Degradation Trend" subtitle="Average SOH over last 6 months">
                    <ResponsiveContainer width="100%" height={240}>
                        <LineChart data={degradationTrend}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                            <XAxis
                                dataKey="timestamp"
                                tick={{ fontSize: 11, fill: '#94A3B8' }}
                                axisLine={false}
                                tickLine={false}
                                tickFormatter={(v) => v.substring(5)}
                            />
                            <YAxis
                                domain={['dataMin - 1', 'dataMax + 1']}
                                tick={{ fontSize: 11, fill: '#94A3B8' }}
                                axisLine={false}
                                tickLine={false}
                            />
                            <Tooltip
                                contentStyle={{
                                    background: '#0F172A',
                                    border: 'none',
                                    borderRadius: 8,
                                    color: '#F8FAFC',
                                    fontSize: 12,
                                    padding: '8px 12px',
                                }}
                            />
                            <Line
                                type="monotone"
                                dataKey="value"
                                stroke="#2563EB"
                                strokeWidth={2.5}
                                dot={{ r: 3, fill: '#2563EB', stroke: '#fff', strokeWidth: 2 }}
                                activeDot={{ r: 5 }}
                                name="Avg SOH %"
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Fleet Health by Depot" subtitle="Average SOH per depot location">
                    <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={depotHealth} barSize={28}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                            <XAxis dataKey="depot" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                            <YAxis domain={[70, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                            <Tooltip
                                contentStyle={{
                                    background: '#0F172A',
                                    border: 'none',
                                    borderRadius: 8,
                                    color: '#F8FAFC',
                                    fontSize: 12,
                                    padding: '8px 12px',
                                }}
                            />
                            <Bar dataKey="avgSoh" fill="#8B5CF6" radius={[6, 6, 0, 0]} name="Avg SOH %" />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>

            {/* Live Fleet Telemetry Table */}
            <ChartCard
                title="Live Fleet Telemetry"
                subtitle={`Real-time data from ${liveVehicles.length} vehicles — click headers to sort`}
                actions={
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                        {['All', 'High', 'Medium', 'Low'].map(s => (
                            <button
                                key={s}
                                className={`btn btn-sm ${filterRisk === s ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => setFilterRisk(s)}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                }
            >
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Vehicle</th>
                                <th onClick={() => handleSort('soc')}>SOC <SortIcon field="soc" /></th>
                                <th onClick={() => handleSort('soh')}>SOH <SortIcon field="soh" /></th>
                                <th onClick={() => handleSort('current')}>Current <SortIcon field="current" /></th>
                                <th onClick={() => handleSort('temp')}>Temp <SortIcon field="temp" /></th>
                                <th onClick={() => handleSort('stressIndex')}>Stress <SortIcon field="stressIndex" /></th>
                                <th>Risk</th>
                                <th>Charging</th>
                                <th onClick={() => handleSort('score')}>Driver <SortIcon field="score" /></th>
                                <th>Flags</th>
                            </tr>
                        </thead>
                        <tbody>
                            {liveVehicles.map(v => (
                                <tr key={v.vehicleId}>
                                    <td style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{v.vehicleId}</td>
                                    <td>
                                        <span style={{
                                            color: v.battery.soc >= 50 ? 'var(--color-success)' : v.battery.soc >= 20 ? 'var(--color-warning)' : 'var(--color-critical)',
                                            fontWeight: 600,
                                            fontFamily: 'monospace',
                                        }}>
                                            {v.battery.soc.toFixed(1)}%
                                        </span>
                                    </td>
                                    <td>
                                        <span style={{
                                            color: v.battery.soh >= 90 ? 'var(--color-success)' : v.battery.soh >= 85 ? 'var(--color-warning)' : 'var(--color-critical)',
                                            fontWeight: 600,
                                            fontFamily: 'monospace',
                                        }}>
                                            {v.battery.soh.toFixed(1)}%
                                        </span>
                                    </td>
                                    <td style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>
                                        <span style={{ color: v.battery.packCurrent < 0 ? '#2563EB' : 'var(--color-text-primary)' }}>
                                            {v.battery.packCurrent > 0 ? '+' : ''}{v.battery.packCurrent.toFixed(1)}A
                                        </span>
                                    </td>
                                    <td>
                                        <span style={{
                                            fontFamily: 'monospace', fontSize: 12, fontWeight: 600,
                                            color: v.battery.batteryTemperature > 45 ? 'var(--color-critical)' : v.battery.batteryTemperature > 38 ? 'var(--color-warning)' : 'var(--color-text-primary)',
                                        }}>
                                            {v.battery.batteryTemperature.toFixed(1)}°C
                                        </span>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            <div style={{
                                                width: 50, height: 6, background: 'var(--color-bg-alt)',
                                                borderRadius: 3, overflow: 'hidden',
                                            }}>
                                                <div style={{
                                                    width: `${v.cloud.stressIndex}%`,
                                                    height: '100%',
                                                    background: v.cloud.stressIndex > 65 ? 'var(--color-critical)' : v.cloud.stressIndex > 35 ? 'var(--color-warning)' : 'var(--color-success)',
                                                    borderRadius: 3,
                                                    transition: 'width 0.6s ease',
                                                }} />
                                            </div>
                                            <span style={{ fontWeight: 600, fontSize: 12, fontFamily: 'monospace' }}>
                                                {v.cloud.stressIndex.toFixed(0)}
                                            </span>
                                        </div>
                                    </td>
                                    <td><StatusBadge status={v.cloud.degradationRisk} /></td>
                                    <td>
                                        <span style={{
                                            fontSize: 11, fontWeight: 500, padding: '2px 6px', borderRadius: 4,
                                            background: v.cloud.chargingType === 'DC Fast' ? '#DBEAFE' : v.cloud.chargingType === 'AC' ? '#D1FAE5' : 'transparent',
                                            color: v.cloud.chargingType === 'DC Fast' ? '#2563EB' : v.cloud.chargingType === 'AC' ? '#059669' : 'var(--color-text-tertiary)',
                                        }}>
                                            {v.cloud.chargingType}
                                        </span>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                            <span style={{
                                                fontWeight: 700, fontSize: 13, fontFamily: 'monospace',
                                                color: v.driverScorecard.score >= 85 ? 'var(--color-success)' : v.driverScorecard.score >= 70 ? '#2563EB' : v.driverScorecard.score >= 50 ? 'var(--color-warning)' : 'var(--color-critical)',
                                            }}>
                                                {v.driverScorecard.score.toFixed(0)}
                                            </span>
                                            <span style={{ fontSize: 10, color: 'var(--color-text-tertiary)' }}>
                                                {v.driverScorecard.trend === 'improving' ? '↑' : v.driverScorecard.trend === 'declining' ? '↓' : '→'}
                                            </span>
                                        </div>
                                    </td>
                                    <td>
                                        {v.cloud.anomalyFlags.length > 0 ? (
                                            <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                                                {v.cloud.anomalyFlags.slice(0, 2).map(f => (
                                                    <span key={f} style={{
                                                        fontSize: 9, fontWeight: 600, padding: '1px 5px',
                                                        borderRadius: 3, background: '#FEE2E2', color: '#DC2626',
                                                        whiteSpace: 'nowrap',
                                                    }}>
                                                        {f.replace(/_/g, ' ')}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <span style={{ fontSize: 11, color: 'var(--color-text-tertiary)' }}>—</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </ChartCard>
        </div>
    );
}
