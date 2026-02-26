// ============================================
// VoltIQ — Comprehensive Mock Data
// EV Fleet Battery Intelligence Platform
// ============================================

// ---------- Types ----------

export interface Vehicle {
    id: string;
    name: string;
    depot: string;
    chemistry: 'LFP' | 'NMC';
    commissionDate: string;
    mileage: number;
    status: 'Active' | 'Charging' | 'Idle' | 'Maintenance' | 'Offline';
    lastSync: string;
    soh: number;
    soc: number;
    packVoltage: number;
    packCurrent: number;
    maxTemp: number;
    minTemp: number;
    internalResistance: number;
    imbalanceIndex: number;
    riskScore: number;
    failureProbability: number;
    dominantRiskFactor: string;
    recommendedAction: string;
    riskStatus: 'Normal' | 'Monitor' | 'Critical';
    rul: number; // remaining useful life in months
    capacityFade: number;
    modelConfidence: number;
}

export interface Alert {
    id: string;
    severity: 'Critical' | 'Warning' | 'Info';
    vehicleId: string;
    parameter: string;
    thresholdValue: string;
    timeDetected: string;
    status: 'Open' | 'Acknowledged' | 'Resolved';
    assignedTo: string;
}

export interface Recommendation {
    id: string;
    vehicleId: string;
    title: string;
    description: string;
    priority: 'High' | 'Medium' | 'Low';
    estimatedCostImpact: string;
    status: 'Pending' | 'Scheduled' | 'Resolved';
}

export interface TimeSeriesPoint {
    timestamp: string;
    value: number;
}

export interface DepotHealth {
    depot: string;
    avgSoh: number;
    vehicleCount: number;
    criticalCount: number;
    avgTemp: number;
}

// ---------- Depots ----------

export const depots = ['San Francisco Hub', 'LA Metro Center', 'Chicago Depot', 'NYC Fleet Yard', 'Austin Station'];

// ---------- Helper ----------

function rand(min: number, max: number, decimals = 0): number {
    const val = Math.random() * (max - min) + min;
    return Number(val.toFixed(decimals));
}

function randomItem<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

function generateSparkline(points: number, min: number, max: number): number[] {
    const data: number[] = [];
    let current = rand(min, max, 1);
    for (let i = 0; i < points; i++) {
        current += rand(-2, 2, 1);
        current = Math.max(min, Math.min(max, current));
        data.push(Number(current.toFixed(1)));
    }
    return data;
}

function generateTimeSeries(months: number, baseValue: number, decay: number, noise: number): TimeSeriesPoint[] {
    const points: TimeSeriesPoint[] = [];
    const now = new Date(2026, 1, 13);
    for (let i = months; i >= 0; i--) {
        const date = new Date(now);
        date.setMonth(date.getMonth() - i);
        const value = baseValue - (months - i) * decay + rand(-noise, noise, 1);
        points.push({
            timestamp: date.toISOString().split('T')[0],
            value: Number(Math.max(0, value).toFixed(1)),
        });
    }
    return points;
}

// ---------- Vehicle Fleet ----------

const vehicleNames = [
    'EV-BUS-001', 'EV-BUS-002',
];

const riskFactors = [
    'High temperature exposure',
    'Excessive fast charging',
    'Deep discharge cycles',
    'High C-rate usage',
    'Cell imbalance detected',
    'Accelerated resistance growth',
    'Calendar aging',
    'Thermal gradient anomaly',
];

const actions = [
    'Schedule inspection',
    'Reduce fast charging frequency',
    'Limit discharge below 15%',
    'Rotate vehicle out of high-temp routes',
    'Battery coolant system check',
    'Cell balancing service needed',
    'Monitor for 2 weeks',
    'No action required',
];

const statuses: Vehicle['status'][] = ['Active', 'Active', 'Active', 'Charging', 'Charging', 'Idle', 'Maintenance', 'Active', 'Active', 'Offline'];

export const vehicles: Vehicle[] = vehicleNames.map((name, i) => {
    const soh = i < 5 ? rand(72, 82, 1) : i < 15 ? rand(80, 90, 1) : rand(88, 99, 1);
    const riskScore = soh < 80 ? rand(60, 95) : soh < 90 ? rand(20, 60) : rand(0, 25);
    const failureProbability = soh < 80 ? rand(15, 45, 1) : soh < 90 ? rand(3, 18, 1) : rand(0.2, 5, 1);
    const riskStatus: Vehicle['riskStatus'] = riskScore > 70 ? 'Critical' : riskScore > 35 ? 'Monitor' : 'Normal';
    const chemistry: Vehicle['chemistry'] = i % 3 === 0 ? 'LFP' : 'NMC';

    return {
        id: `VH-${String(i + 1).padStart(4, '0')}`,
        name,
        depot: depots[i % depots.length],
        chemistry,
        commissionDate: `202${rand(1, 4)}-${String(rand(1, 12)).padStart(2, '0')}-${String(rand(1, 28)).padStart(2, '0')}`,
        mileage: rand(8000, 185000),
        status: randomItem(statuses),
        lastSync: '2026-02-13T21:' + String(rand(0, 59)).padStart(2, '0') + ':00Z',
        soh,
        soc: rand(15, 98, 1),
        packVoltage: rand(348, 412, 1),
        packCurrent: rand(-120, 80, 1),
        maxTemp: rand(22, 48, 1),
        minTemp: rand(12, 28, 1),
        internalResistance: rand(45, 120, 1),
        imbalanceIndex: rand(0.5, 8.5, 2),
        riskScore,
        failureProbability,
        dominantRiskFactor: randomItem(riskFactors),
        recommendedAction: randomItem(actions),
        riskStatus,
        rul: soh < 80 ? rand(4, 18) : soh < 90 ? rand(18, 36) : rand(36, 72),
        capacityFade: Number((100 - soh).toFixed(1)),
        modelConfidence: rand(82, 97, 1),
    };
});

// ---------- KPI Data ----------

export const kpis = {
    totalVehicles: vehicles.length,
    activeVehicles: vehicles.filter(v => v.status === 'Active' || v.status === 'Charging').length,
    avgFleetSoh: Number((vehicles.reduce((s, v) => s + v.soh, 0) / vehicles.length).toFixed(1)),
    vehiclesAtRisk: vehicles.filter(v => v.riskStatus === 'Critical' || v.riskStatus === 'Monitor').length,
    avgSoc: Number((vehicles.reduce((s, v) => s + v.soc, 0) / vehicles.length).toFixed(1)),
    fleetDowntimePercent: rand(2.1, 6.4, 1),
    trends: {
        totalVehicles: { direction: 'up' as const, value: '+3 this month' },
        activeVehicles: { direction: 'up' as const, value: '+5% vs last week' },
        avgFleetSoh: { direction: 'down' as const, value: '-0.3% vs last month' },
        vehiclesAtRisk: { direction: 'up' as const, value: '+2 vs last week' },
        avgSoc: { direction: 'up' as const, value: '+4% vs yesterday' },
        fleetDowntimePercent: { direction: 'down' as const, value: '-0.8% vs last month' },
    },
    sparklines: {
        totalVehicles: generateSparkline(12, 42, 52),
        activeVehicles: generateSparkline(12, 30, 42),
        avgFleetSoh: generateSparkline(12, 85, 94),
        vehiclesAtRisk: generateSparkline(12, 3, 12),
        avgSoc: generateSparkline(12, 45, 75),
        fleetDowntimePercent: generateSparkline(12, 2, 8),
    },
};

// ---------- SOH Distribution ----------

export const sohDistribution = [
    { range: '95-100%', count: vehicles.filter(v => v.soh >= 95).length, color: '#10B981' },
    { range: '90-95%', count: vehicles.filter(v => v.soh >= 90 && v.soh < 95).length, color: '#34D399' },
    { range: '85-90%', count: vehicles.filter(v => v.soh >= 85 && v.soh < 90).length, color: '#3B82F6' },
    { range: '80-85%', count: vehicles.filter(v => v.soh >= 80 && v.soh < 85).length, color: '#F59E0B' },
    { range: '75-80%', count: vehicles.filter(v => v.soh >= 75 && v.soh < 80).length, color: '#F97316' },
    { range: '<75%', count: vehicles.filter(v => v.soh < 75).length, color: '#EF4444' },
];

// ---------- Degradation Trend (6 months) ----------

export const degradationTrend = generateTimeSeries(6, 92, 0.5, 0.3);

// ---------- Depot Health ----------

export const depotHealth: DepotHealth[] = depots.map(depot => {
    const depotVehicles = vehicles.filter(v => v.depot === depot);
    return {
        depot: depot.split(' ')[0] + ' ' + depot.split(' ')[1],
        avgSoh: Number((depotVehicles.reduce((s, v) => s + v.soh, 0) / depotVehicles.length).toFixed(1)),
        vehicleCount: depotVehicles.length,
        criticalCount: depotVehicles.filter(v => v.riskStatus === 'Critical').length,
        avgTemp: Number((depotVehicles.reduce((s, v) => s + v.maxTemp, 0) / depotVehicles.length).toFixed(1)),
    };
});

// ---------- Alerts ----------

const alertParams = [
    'Pack Temperature',
    'Cell Voltage Delta',
    'SOH Below Threshold',
    'Internal Resistance Spike',
    'Charging Anomaly',
    'SOC Drop Rate',
    'Thermal Runaway Risk',
    'Cell Imbalance',
];

const alertAssignees = ['James M.', 'Sarah K.', 'David L.', 'Priya R.', 'Alex T.', 'Unassigned'];

export const alerts: Alert[] = Array.from({ length: 24 }, (_, i) => {
    const severity: Alert['severity'] = i < 4 ? 'Critical' : i < 12 ? 'Warning' : 'Info';
    const status: Alert['status'] = i < 8 ? 'Open' : i < 16 ? 'Acknowledged' : 'Resolved';
    const hoursAgo = rand(0, 72);
    const d = new Date(2026, 1, 13, 21, 0);
    d.setHours(d.getHours() - hoursAgo);

    return {
        id: `ALT-${String(i + 1).padStart(4, '0')}`,
        severity,
        vehicleId: vehicles[i % vehicles.length].id,
        parameter: randomItem(alertParams),
        thresholdValue: `${rand(30, 95)}${randomItem(['°C', 'mΩ', '%', 'V'])}`,
        timeDetected: d.toISOString(),
        status,
        assignedTo: randomItem(alertAssignees),
    };
});

// ---------- Recommendations ----------

const recTitles = [
    'Reduce fast charging frequency',
    'Limit discharge below 15% SOC',
    'Schedule battery inspection',
    'Rotate vehicle to cooler routes',
    'Perform cell balancing service',
    'Update BMS firmware',
    'Check coolant system',
    'Replace degraded module',
];

const recDescriptions = [
    'Reducing DC fast charging from 80% to 50% of sessions can extend battery life by 8-12 months.',
    'Deep discharge cycles below 15% SOC accelerate capacity fade. Implement charge scheduling.',
    'Internal resistance trending above normal. Physical inspection recommended within 2 weeks.',
    'Persistent high-temperature operation detected. Reassign to lower ambient temperature depot.',
    'Cell voltage imbalance exceeding 30mV. Active balancing service needed.',
    'Current BMS version has known issues with SOC estimation. Update available.',
    'Coolant flow rate reduced by 15%. Check for blockages or pump degradation.',
    'Module 4 showing 22% higher resistance than fleet average. Replacement recommended.',
];

export const recommendations: Recommendation[] = Array.from({ length: 16 }, (_, i) => ({
    id: `REC-${String(i + 1).padStart(4, '0')}`,
    vehicleId: vehicles[i % vehicles.length].id,
    title: recTitles[i % recTitles.length],
    description: recDescriptions[i % recDescriptions.length],
    priority: i < 4 ? 'High' : i < 10 ? 'Medium' : 'Low',
    estimatedCostImpact: `$${rand(500, 15000).toLocaleString()}`,
    status: i < 6 ? 'Pending' : i < 12 ? 'Scheduled' : 'Resolved',
}));

// ---------- Vehicle Time Series (for diagnostics) ----------

export function getVehicleTimeSeries(vehicleId: string) {
    const vehicle = vehicles.find(v => v.id === vehicleId) || vehicles[0];
    return {
        voltage: generateTimeSeries(6, vehicle.packVoltage, 0.2, 5),
        current: generateTimeSeries(6, 35, 0, 15),
        temperature: generateTimeSeries(6, vehicle.maxTemp - 5, -0.1, 3),
        chargeCycles: Array.from({ length: 7 }, (_, i) => ({
            timestamp: `Week ${i + 1}`,
            value: rand(8, 22),
        })),
        energyConsumption: Array.from({ length: 30 }, (_, i) => ({
            timestamp: `Day ${i + 1}`,
            value: rand(120, 380, 1),
        })),
        resistanceGrowth: generateTimeSeries(12, vehicle.internalResistance - 20, 1.5, 2),
    };
}

// ---------- Degradation Drivers ----------

export const degradationDrivers = [
    { factor: 'High Temperature Exposure', contribution: 28, color: '#EF4444' },
    { factor: 'Fast Charging Frequency', contribution: 24, color: '#F97316' },
    { factor: 'Deep Discharge Cycles', contribution: 18, color: '#F59E0B' },
    { factor: 'High C-Rate Usage', contribution: 15, color: '#3B82F6' },
    { factor: 'Calendar Aging', contribution: 10, color: '#8B5CF6' },
    { factor: 'Idle Aging', contribution: 5, color: '#6B7280' },
];

// ---------- Scatter Plot Data (SOH vs Mileage) ----------

export const sohVsMileage = vehicles.map(v => ({
    id: v.id,
    name: v.name,
    mileage: v.mileage,
    soh: v.soh,
    chemistry: v.chemistry,
    depot: v.depot,
}));

// ---------- Internal Resistance Comparison ----------

export const resistanceComparison = vehicles.slice(0, 8).map(v => ({
    id: v.id,
    name: v.name,
    data: generateTimeSeries(6, v.internalResistance - 15, 2, 3),
}));

// ---------- Report Types ----------

export const reportTypes = [
    {
        id: 'fleet-health',
        title: 'Fleet Health Report',
        description: 'Comprehensive overview of fleet-wide battery health metrics, SOH distribution, and degradation trends.',
        icon: 'activity',
        lastGenerated: '2026-02-12',
        frequency: 'Weekly',
    },
    {
        id: 'vehicle-diagnostics',
        title: 'Vehicle Diagnostics Report',
        description: 'Detailed battery diagnostics for individual vehicles including voltage, temperature, and resistance analysis.',
        icon: 'car',
        lastGenerated: '2026-02-13',
        frequency: 'On-demand',
    },
    {
        id: 'degradation-summary',
        title: 'Monthly Degradation Summary',
        description: 'Month-over-month capacity fade analysis, resistance growth tracking, and predictive degradation curves.',
        icon: 'trending-down',
        lastGenerated: '2026-02-01',
        frequency: 'Monthly',
    },
    {
        id: 'maintenance-planning',
        title: 'Maintenance Planning Report',
        description: 'AI-generated maintenance schedule based on predicted failures, risk scores, and cost optimization.',
        icon: 'wrench',
        lastGenerated: '2026-02-10',
        frequency: 'Bi-weekly',
    },
    {
        id: 'risk-assessment',
        title: 'Risk Assessment Report',
        description: 'Fleet-wide risk analysis with failure probability rankings, contributing factors, and mitigation recommendations.',
        icon: 'shield-alert',
        lastGenerated: '2026-02-11',
        frequency: 'Weekly',
    },
    {
        id: 'compliance',
        title: 'Compliance & Audit Report',
        description: 'Regulatory compliance documentation, safety threshold adherence, and audit trail for battery operations.',
        icon: 'file-check',
        lastGenerated: '2026-01-31',
        frequency: 'Monthly',
    },
];
