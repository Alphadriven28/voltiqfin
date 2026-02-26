import { useState, useMemo } from 'react';
import {
    ShieldAlert, AlertTriangle, AlertCircle, Info, Filter, Radio,
} from 'lucide-react';
import StatusBadge from '../components/shared/StatusBadge';
import ChartCard from '../components/shared/ChartCard';
import { useTelemetry } from '../contexts/TelemetryContext';
import './AlertsRiskCenter.css';

// Build live alerts from telemetry anomaly flags
interface LiveAlert {
    id: string;
    severity: 'Critical' | 'Warning' | 'Info';
    vehicleId: string;
    parameter: string;
    currentValue: string;
    timestamp: string;
    drivingMode: string;
    stressIndex: number;
}

function flagToSeverity(flag: string): 'Critical' | 'Warning' | 'Info' {
    if (flag === 'THERMAL_ALERT' || flag === 'HIGH_STRESS') return 'Critical';
    if (flag === 'HIGH_TEMP_WARNING' || flag === 'CURRENT_SPIKE_DETECTED' || flag === 'HIGH_IR') return 'Warning';
    return 'Info';
}

function flagToParameter(flag: string): string {
    switch (flag) {
        case 'THERMAL_ALERT': return 'Pack Temperature (Critical)';
        case 'HIGH_TEMP_WARNING': return 'Pack Temperature';
        case 'LOW_SOC': return 'State of Charge';
        case 'HIGH_IR': return 'Internal Resistance';
        case 'HIGH_STRESS': return 'Stress Index';
        case 'CURRENT_SPIKE_DETECTED': return 'Pack Current Spike';
        default: return flag.replace(/_/g, ' ');
    }
}

export default function AlertsRiskCenter() {
    const { snapshots, secondsAgo, isStreaming } = useTelemetry();
    const [severityFilter, setSeverityFilter] = useState<string>('All');

    // Build live alerts from every vehicle's anomaly flags
    const liveAlerts = useMemo<LiveAlert[]>(() => {
        const alerts: LiveAlert[] = [];
        for (const snap of snapshots) {
            for (const flag of snap.cloud.anomalyFlags) {
                let currentValue = '';
                switch (flag) {
                    case 'THERMAL_ALERT':
                    case 'HIGH_TEMP_WARNING':
                        currentValue = `${snap.battery.batteryTemperature.toFixed(1)}°C`;
                        break;
                    case 'LOW_SOC':
                        currentValue = `${snap.battery.soc.toFixed(1)}%`;
                        break;
                    case 'HIGH_IR':
                        currentValue = `${snap.battery.internalResistance.toFixed(3)}mΩ`;
                        break;
                    case 'HIGH_STRESS':
                        currentValue = `${snap.cloud.stressIndex.toFixed(1)}/100`;
                        break;
                    case 'CURRENT_SPIKE_DETECTED':
                        currentValue = `${Math.abs(snap.battery.packCurrent).toFixed(1)}A`;
                        break;
                    default:
                        currentValue = '—';
                }
                alerts.push({
                    id: `${snap.vehicleId}-${flag}`,
                    severity: flagToSeverity(flag),
                    vehicleId: snap.vehicleId,
                    parameter: flagToParameter(flag),
                    currentValue,
                    timestamp: snap.timestamp,
                    drivingMode: snap.gps.drivingMode,
                    stressIndex: snap.cloud.stressIndex,
                });
            }
        }
        // Sort: Critical first, then Warning, then Info
        const sevOrder = { Critical: 0, Warning: 1, Info: 2 };
        alerts.sort((a, b) => sevOrder[a.severity] - sevOrder[b.severity]);
        return alerts;
    }, [snapshots]);

    const filtered = useMemo(() => {
        if (severityFilter === 'All') return liveAlerts;
        return liveAlerts.filter(a => a.severity === severityFilter);
    }, [liveAlerts, severityFilter]);

    const severityIcon = (s: string) => {
        if (s === 'Critical') return <AlertTriangle size={14} color="var(--color-critical)" />;
        if (s === 'Warning') return <AlertCircle size={14} color="var(--color-warning)" />;
        return <Info size={14} color="var(--color-info)" />;
    };

    const stats = {
        total: liveAlerts.length,
        critical: liveAlerts.filter(a => a.severity === 'Critical').length,
        warning: liveAlerts.filter(a => a.severity === 'Warning').length,
        info: liveAlerts.filter(a => a.severity === 'Info').length,
    };

    return (
        <div className="page">
            <div className="page-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <div className="alerts-header-icon">
                        <ShieldAlert size={24} />
                    </div>
                    <div>
                        <h1 className="page-title">Alerts & Risk Center</h1>
                        <p className="page-subtitle">
                            Live anomaly monitoring —{' '}
                            {isStreaming ? (
                                <span style={{ color: 'var(--color-success)', fontWeight: 600 }}>
                                    <Radio size={12} style={{ verticalAlign: 'middle', marginRight: 4, animation: 'pulse 1.5s infinite' }} />
                                    streaming · {secondsAgo}s ago
                                </span>
                            ) : (
                                'Connecting…'
                            )}
                        </p>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="alerts-stats animate-stagger" style={{ marginBottom: 'var(--space-6)' }}>
                <div className="alerts-stat-card">
                    <span className="alerts-stat-value">{stats.total}</span>
                    <span className="alerts-stat-label">Active Alerts</span>
                </div>
                <div className="alerts-stat-card alerts-stat-critical">
                    <span className="alerts-stat-value">{stats.critical}</span>
                    <span className="alerts-stat-label">Critical</span>
                </div>
                <div className="alerts-stat-card alerts-stat-open">
                    <span className="alerts-stat-value">{stats.warning}</span>
                    <span className="alerts-stat-label">Warning</span>
                </div>
                <div className="alerts-stat-card alerts-stat-resolved">
                    <span className="alerts-stat-value">{stats.info}</span>
                    <span className="alerts-stat-label">Info</span>
                </div>
            </div>

            {/* Alert Table */}
            <ChartCard
                title="Live Alert Feed"
                subtitle={`${filtered.length} active anomalies detected across fleet`}
                actions={
                    <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center', flexWrap: 'wrap' }}>
                        <Filter size={14} color="var(--color-text-tertiary)" />
                        <select className="input select" style={{ width: 130, padding: '6px 28px 6px 10px' }} value={severityFilter} onChange={e => setSeverityFilter(e.target.value)}>
                            <option value="All">All Severity</option>
                            <option value="Critical">Critical</option>
                            <option value="Warning">Warning</option>
                            <option value="Info">Info</option>
                        </select>
                    </div>
                }
            >
                <div className="table-container">
                    {filtered.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--color-text-tertiary)' }}>
                            <ShieldAlert size={32} style={{ marginBottom: 8, opacity: 0.3 }} />
                            <p>No active alerts — fleet operating normally</p>
                        </div>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Severity</th>
                                    <th>Vehicle</th>
                                    <th>Parameter</th>
                                    <th>Current Value</th>
                                    <th>Stress</th>
                                    <th>Mode</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map(alert => (
                                    <tr key={alert.id}>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                {severityIcon(alert.severity)}
                                                <StatusBadge status={alert.severity} />
                                            </div>
                                        </td>
                                        <td style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{alert.vehicleId}</td>
                                        <td>{alert.parameter}</td>
                                        <td style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700 }}>
                                            {alert.currentValue}
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                                <div style={{
                                                    width: 40, height: 5, background: 'var(--color-bg-alt)',
                                                    borderRadius: 3, overflow: 'hidden',
                                                }}>
                                                    <div style={{
                                                        width: `${alert.stressIndex}%`,
                                                        height: '100%',
                                                        borderRadius: 3,
                                                        transition: 'width 0.6s ease',
                                                        background: alert.stressIndex > 65 ? 'var(--color-critical)' : alert.stressIndex > 35 ? 'var(--color-warning)' : 'var(--color-success)',
                                                    }} />
                                                </div>
                                                <span style={{ fontSize: 11, fontWeight: 600 }}>{alert.stressIndex.toFixed(0)}</span>
                                            </div>
                                        </td>
                                        <td><StatusBadge status={alert.drivingMode as 'City' | 'Highway' | 'Idle' | 'Charging'} /></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </ChartCard>
        </div>
    );
}
