// ══════════════════════════════════════════════════════════════
// VoltIQ — Production Telemetry Streaming Engine  v2.0
// Pipeline: Battery Pack → BMS → ESP32 Edge → GPS → Cloud
//           (VSD Squadron Analytics) → Fleet Dashboard
// ══════════════════════════════════════════════════════════════

// ─────────────────── Types ───────────────────────────────────

export type DrivingMode = 'City' | 'Highway' | 'Idle' | 'Charging';
export type ChargingType = 'AC' | 'DC Fast' | 'Not Charging';
export type DegradationRisk = 'Low' | 'Medium' | 'High';
export type DriverCategory = 'Excellent' | 'Good' | 'Moderate' | 'Risky';
export type DriverTrend = 'improving' | 'stable' | 'declining';

export type VehicleProfile =
    | 'aggressive_accel'    // V101 – frequent high-current spikes
    | 'aggressive_brake'    // V102 – hard braking + overspeeding
    | 'aggressive_deep'     // V103 – deep discharge + temp rise
    | 'charging_ac'         // V104 – AC charging, stationary
    | 'charging_dc'         // V105 – DC fast charging, stationary
    | 'overheating'         // V106 – thermal event > 48 °C
    | 'aging_fast'          // V107 – accelerated IR growth
    | 'normal_city'         // V108 – smooth city driver
    | 'normal_highway'      // V109 – highway cruiser
    | 'aging_calm'          // V110 – aging battery, calm driver
    ;

// ── BMS Telemetry (Layer 1 – Battery Pack) ──

export interface BatteryMetrics {
    packVoltage: number;            // V    46–54
    packCurrent: number;            // A    −40 to +60
    batteryTemperature: number;     // °C   28–52
    soc: number;                    // %    15–100
    soh: number;                    // %    82–100
    internalResistance: number;     // mΩ   1.5–5.0
}

// ── ESP32 Edge Node (Layer 2 – Aggregation) ──

export interface EdgeNodeData {
    signalQuality: number;          // 0–100 %
    samplesAggregated: number;      // how many raw BMS samples this tick
    dataLatencyMs: number;          // edge → cloud latency sim
    edgeFilterApplied: boolean;
}

// ── GPS Module (Layer 3) ──

export interface GPSData {
    latitude: number;
    longitude: number;
    speed: number;                  // km/h  0–80
    drivingMode: DrivingMode;
}

// ── Cloud Analytics — VSD Squadron (Layer 4) ──

export interface CloudAnalytics {
    stressIndex: number;            // 0–100
    degradationRisk: DegradationRisk;
    predictiveSohDeclineRate: number; // estimated monthly % drop
    chargingType: ChargingType;
    anomalyFlags: string[];
}

// ── Driver Scorecard ──

export interface DriverScorecard {
    score: number;                  // 0–100
    category: DriverCategory;
    trend: DriverTrend;
    sessionPenalties: number;
    sessionRewards: number;
}

// ── Internal state (not exported in snapshots) ──

export interface VehicleState {
    vehicleId: string;
    profile: VehicleProfile;
    battery: BatteryMetrics;
    edge: EdgeNodeData;
    gps: GPSData;
    cloud: CloudAnalytics;
    driverScorecard: DriverScorecard;
    // physics momentum
    _currentMomentum: number;
    _tempMomentum: number;
    _speedMomentum: number;
    _tickCount: number;
    _scoreTrend: DriverTrend;
    _scoreDriftBias: number;        // positive = improving, negative = declining
    _recentCurrents: number[];      // rolling window for spike detection
    _recentSocDeltas: number[];     // rolling window for rapid SOC drop
}

// ── Snapshot (what gets streamed to the dashboard) ──

export interface TelemetrySnapshot {
    vehicleId: string;
    timestamp: string;
    pipeline: {
        source: 'BMS';
        edge: 'ESP32';
        transport: 'MQTT/TLS';
        cloud: 'VSD Squadron';
        sink: 'Fleet Dashboard';
    };
    battery: BatteryMetrics;
    edge: EdgeNodeData;
    gps: GPSData;
    cloud: CloudAnalytics;
    driverScorecard: DriverScorecard;
}

// ─────────────────── Helpers ─────────────────────────────────

function clamp(v: number, lo: number, hi: number): number {
    return Math.max(lo, Math.min(hi, v));
}
function rand(lo: number, hi: number): number {
    return Math.random() * (hi - lo) + lo;
}
function r(lo: number, hi: number, d = 2): number {
    return Number(rand(lo, hi).toFixed(d));
}
function pick<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}
function driverCategory(s: number): DriverCategory {
    if (s >= 85) return 'Excellent';
    if (s >= 70) return 'Good';
    if (s >= 50) return 'Moderate';
    return 'Risky';
}
function rollingPush(arr: number[], val: number, maxLen = 20): void {
    arr.push(val);
    if (arr.length > maxLen) arr.shift();
}

// ─────────────────── City Bounding Box ───────────────────────

const CITY = { lat: 28.6139, lng: 77.2090 }; // Delhi
const R = 0.045;                              // ~5 km radius

// ─────────────────── Profile Seeds ───────────────────────────

interface Seed {
    soc: [number, number];
    soh: [number, number];
    ir: [number, number];
    temp: [number, number];
    volt: [number, number];
    currentBias: number;
    currentSpread: number;
    spikeProb: number;           // chance of a current spike per tick
    spikeRange: [number, number];
    speedRange: [number, number];
    drivingMode: DrivingMode;
    scoreStart: number;
    scoreTrend: DriverTrend;
    scoreDriftBias: number;
    irDrift: number;             // mΩ per tick
}

const SEEDS: Record<VehicleProfile, Seed> = {
    // ── 3 Aggressive (score declining) ──
    aggressive_accel: {
        soc: [55, 78], soh: [89, 95], ir: [2.0, 2.8], temp: [34, 40],
        volt: [48, 52], currentBias: 42, currentSpread: 18,
        spikeProb: 0.30, spikeRange: [48, 60],
        speedRange: [45, 80], drivingMode: 'City',
        scoreStart: 58, scoreTrend: 'declining', scoreDriftBias: -0.08,
        irDrift: 0.0006,
    },
    aggressive_brake: {
        soc: [50, 75], soh: [87, 94], ir: [2.1, 2.9], temp: [33, 39],
        volt: [47, 51], currentBias: 35, currentSpread: 22,
        spikeProb: 0.28, spikeRange: [-40, -28],
        speedRange: [50, 80], drivingMode: 'City',
        scoreStart: 52, scoreTrend: 'declining', scoreDriftBias: -0.10,
        irDrift: 0.0007,
    },
    aggressive_deep: {
        soc: [30, 55], soh: [86, 93], ir: [2.3, 3.1], temp: [36, 43],
        volt: [47, 51], currentBias: 45, currentSpread: 15,
        spikeProb: 0.22, spikeRange: [50, 60],
        speedRange: [40, 70], drivingMode: 'City',
        scoreStart: 48, scoreTrend: 'declining', scoreDriftBias: -0.12,
        irDrift: 0.0008,
    },

    // ── 2 Charging (score stable) ──
    charging_ac: {
        soc: [22, 42], soh: [91, 97], ir: [1.7, 2.3], temp: [29, 33],
        volt: [49, 52], currentBias: -16, currentSpread: 4,
        spikeProb: 0, spikeRange: [0, 0],
        speedRange: [0, 0], drivingMode: 'Charging',
        scoreStart: 80, scoreTrend: 'stable', scoreDriftBias: 0,
        irDrift: 0.0003,
    },
    charging_dc: {
        soc: [18, 38], soh: [88, 94], ir: [2.0, 2.6], temp: [33, 38],
        volt: [50, 53], currentBias: -36, currentSpread: 4,
        spikeProb: 0, spikeRange: [0, 0],
        speedRange: [0, 0], drivingMode: 'Charging',
        scoreStart: 78, scoreTrend: 'stable', scoreDriftBias: 0,
        irDrift: 0.0004,
    },

    // ── 1 Overheating (score declining) ──
    overheating: {
        soc: [38, 62], soh: [84, 90], ir: [2.8, 3.6], temp: [45, 49],
        volt: [47, 50], currentBias: 38, currentSpread: 14,
        spikeProb: 0.15, spikeRange: [42, 55],
        speedRange: [25, 55], drivingMode: 'City',
        scoreStart: 56, scoreTrend: 'stable', scoreDriftBias: -0.04,
        irDrift: 0.0010,
    },

    // ── 1 Aging Battery (score stable) ──
    aging_fast: {
        soc: [48, 72], soh: [82, 87], ir: [3.6, 4.3], temp: [32, 38],
        volt: [47, 50], currentBias: 18, currentSpread: 10,
        spikeProb: 0.05, spikeRange: [25, 35],
        speedRange: [20, 48], drivingMode: 'City',
        scoreStart: 72, scoreTrend: 'stable', scoreDriftBias: 0,
        irDrift: 0.0035,
    },

    // ── 2 Normal (score improving) ──
    normal_city: {
        soc: [52, 88], soh: [93, 98], ir: [1.6, 2.2], temp: [30, 36],
        volt: [49, 52], currentBias: 16, currentSpread: 7,
        spikeProb: 0.03, spikeRange: [22, 30],
        speedRange: [15, 50], drivingMode: 'City',
        scoreStart: 79, scoreTrend: 'improving', scoreDriftBias: 0.06,
        irDrift: 0.0003,
    },
    normal_highway: {
        soc: [60, 92], soh: [94, 99], ir: [1.5, 2.0], temp: [30, 34],
        volt: [50, 53], currentBias: 20, currentSpread: 5,
        spikeProb: 0.02, spikeRange: [24, 32],
        speedRange: [55, 80], drivingMode: 'Highway',
        scoreStart: 82, scoreTrend: 'improving', scoreDriftBias: 0.07,
        irDrift: 0.0002,
    },

    // ── 1 Aging + calm (score stable → risky IR though) ──
    aging_calm: {
        soc: [55, 80], soh: [83, 88], ir: [3.3, 4.1], temp: [30, 36],
        volt: [48, 51], currentBias: 14, currentSpread: 6,
        spikeProb: 0.02, spikeRange: [20, 28],
        speedRange: [18, 45], drivingMode: 'City',
        scoreStart: 74, scoreTrend: 'stable', scoreDriftBias: 0,
        irDrift: 0.0030,
    },
};

// ─────────────────── Vehicle ↔ Profile Map ───────────────────

const FLEET_CONFIG: { id: string; profile: VehicleProfile }[] = [
    { id: 'V101', profile: 'aggressive_accel' },
    { id: 'V102', profile: 'aggressive_brake' },
    { id: 'V103', profile: 'aggressive_deep' },
    { id: 'V104', profile: 'charging_ac' },
    { id: 'V105', profile: 'charging_dc' },
    { id: 'V106', profile: 'overheating' },
    { id: 'V107', profile: 'aging_fast' },
    { id: 'V108', profile: 'normal_city' },
    { id: 'V109', profile: 'normal_highway' },
    { id: 'V110', profile: 'aging_calm' },
];

// ═══════════════════ Initialisation ══════════════════════════

export function initializeFleet(): VehicleState[] {
    return FLEET_CONFIG.map(({ id, profile }) => {
        const s = SEEDS[profile];
        return {
            vehicleId: id,
            profile,
            battery: {
                packVoltage: r(s.volt[0], s.volt[1]),
                packCurrent: r(
                    s.currentBias - s.currentSpread / 2,
                    s.currentBias + s.currentSpread / 2,
                ),
                batteryTemperature: r(s.temp[0], s.temp[1]),
                soc: r(s.soc[0], s.soc[1], 1),
                soh: r(s.soh[0], s.soh[1], 3),
                internalResistance: r(s.ir[0], s.ir[1], 4),
            },
            edge: {
                signalQuality: r(88, 100, 0),
                samplesAggregated: Math.floor(rand(8, 16)),
                dataLatencyMs: r(12, 85, 0),
                edgeFilterApplied: true,
            },
            gps: {
                latitude: CITY.lat + rand(-R, R),
                longitude: CITY.lng + rand(-R, R),
                speed: r(s.speedRange[0], s.speedRange[1], 0),
                drivingMode: s.drivingMode,
            },
            cloud: {
                stressIndex: 0,
                degradationRisk: 'Low',
                predictiveSohDeclineRate: 0,
                chargingType: 'Not Charging',
                anomalyFlags: [],
            },
            driverScorecard: {
                score: s.scoreStart,
                category: driverCategory(s.scoreStart),
                trend: s.scoreTrend,
                sessionPenalties: 0,
                sessionRewards: 0,
            },
            _currentMomentum: 0,
            _tempMomentum: 0,
            _speedMomentum: 0,
            _tickCount: 0,
            _scoreTrend: s.scoreTrend,
            _scoreDriftBias: s.scoreDriftBias,
            _recentCurrents: [],
            _recentSocDeltas: [],
        };
    });
}

// ═══════════════════ Tick Engine ═════════════════════════════

export function tickFleet(fleet: VehicleState[]): void {
    for (const v of fleet) {
        tickVehicle(v);
    }
}

function tickVehicle(v: VehicleState): void {
    const s = SEEDS[v.profile];
    const b = v.battery;
    const g = v.gps;
    v._tickCount++;

    // ━━━ Layer 1: BMS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    // ── 1a. Pack Current ──
    const baseTarget = s.currentBias + rand(-s.currentSpread, s.currentSpread);
    let spike = 0;
    if (s.spikeProb > 0 && Math.random() < s.spikeProb) {
        spike = rand(s.spikeRange[0], s.spikeRange[1]);
    }
    v._currentMomentum =
        v._currentMomentum * 0.55 +
        (baseTarget + spike - b.packCurrent) * 0.45;
    b.packCurrent = Number(
        clamp(b.packCurrent + v._currentMomentum * 0.28, -40, 60).toFixed(2),
    );

    // Track for spike detection
    rollingPush(v._recentCurrents, b.packCurrent);

    // ── 1b. Pack Voltage (load-dependent) ──
    const nominalVolt = (s.volt[0] + s.volt[1]) / 2;
    const loadDip = -b.packCurrent * 0.018;
    const socEffect = (b.soc - 50) * 0.01; // higher SOC → slightly higher voltage
    b.packVoltage = Number(
        clamp(nominalVolt + loadDip + socEffect + rand(-0.25, 0.25), 46, 54).toFixed(2),
    );

    // ── 1c. Battery Temperature ──
    const ambientT = 30;
    const jouleHeat = Math.abs(b.packCurrent) * 0.013;
    const cooling = 0.048 * (b.batteryTemperature - ambientT);
    let dT = jouleHeat - cooling;

    // Overheating event: inject extra heat to push above 48 °C
    if (v.profile === 'overheating') {
        if (b.batteryTemperature < 48) dT += rand(0.15, 0.45);
        else dT += rand(0.02, 0.12); // sustain above 48
    }

    // High-current correlation: temp must rise when current > 35A
    if (b.packCurrent > 35) {
        dT += (b.packCurrent - 35) * 0.005;
    }

    v._tempMomentum = v._tempMomentum * 0.65 + dT * 0.35;
    b.batteryTemperature = Number(
        clamp(b.batteryTemperature + v._tempMomentum * 0.18, 28, 52).toFixed(2),
    );

    // ── 1d. SOC ──
    const prevSoc = b.soc;
    const socDelta = -b.packCurrent * 0.0035;
    b.soc = Number(clamp(b.soc + socDelta, 15, 100).toFixed(2));
    rollingPush(v._recentSocDeltas, prevSoc - b.soc);

    // Charging taper: slow down near 95%
    if (
        (v.profile === 'charging_ac' || v.profile === 'charging_dc') &&
        b.soc > 95
    ) {
        b.packCurrent = Number(
            clamp(b.packCurrent * 0.4 + rand(-1, 0), -40, -2).toFixed(2),
        );
    }

    // ── 1e. SOH (very slow decline) ──
    let sohDecay = 0.0008;
    if (b.batteryTemperature > 45) sohDecay += 0.0025;
    if (Math.abs(b.packCurrent) > 45) sohDecay += 0.0012;
    if (b.soc < 20) sohDecay += 0.0005;
    b.soh = Number(clamp(b.soh - sohDecay, 82, 100).toFixed(3));

    // ── 1f. Internal Resistance (slow upward drift) ──
    let irD = s.irDrift;
    if (b.batteryTemperature > 42) irD += 0.0008;
    if (b.soh < 86) irD += 0.0004;
    b.internalResistance = Number(
        clamp(b.internalResistance + irD + rand(-0.0002, 0.0002), 1.5, 5.0).toFixed(4),
    );

    // ━━━ Layer 2: ESP32 Edge Node ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    v.edge.samplesAggregated = Math.floor(rand(8, 16));
    v.edge.signalQuality = Number(clamp(v.edge.signalQuality + rand(-2, 2), 82, 100).toFixed(0));
    v.edge.dataLatencyMs = Number(clamp(rand(10, 90), 8, 120).toFixed(0));
    v.edge.edgeFilterApplied = true;

    // ━━━ Layer 3: GPS Module ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    const isStationary =
        v.profile === 'charging_ac' || v.profile === 'charging_dc';

    if (!isStationary) {
        const headingLat = rand(-0.0006, 0.0006);
        const headingLng = rand(-0.0006, 0.0006);
        g.latitude = Number(
            clamp(g.latitude + headingLat, CITY.lat - R, CITY.lat + R).toFixed(6),
        );
        g.longitude = Number(
            clamp(g.longitude + headingLng, CITY.lng - R, CITY.lng + R).toFixed(6),
        );

        const targetSpeed = rand(s.speedRange[0], s.speedRange[1]);
        v._speedMomentum = v._speedMomentum * 0.5 + (targetSpeed - g.speed) * 0.5;
        g.speed = Number(clamp(g.speed + v._speedMomentum * 0.3, 0, 80).toFixed(0));
    } else {
        g.speed = 0;
    }

    // Driving mode
    if (isStationary) {
        g.drivingMode = 'Charging';
    } else if (g.speed === 0) {
        g.drivingMode = 'Idle';
    } else if (g.speed > 55) {
        g.drivingMode = 'Highway';
    } else {
        g.drivingMode = 'City';
    }

    // ━━━ Layer 4: Cloud Analytics (VSD Squadron) ━━━━━━━━━━━━━

    computeCloudAnalytics(v);

    // ━━━ Layer 5: Driver Scorecard ━━━━━━━━━━━━━━━━━━━━━━━━━━━

    computeDriverScore(v);
}

// ─────────────────── Cloud Analytics ─────────────────────────

function computeCloudAnalytics(v: VehicleState): void {
    const b = v.battery;
    const c = v.cloud;

    // ── Stress Index (0–100) ──
    const currentStress = clamp(Math.abs(b.packCurrent) / 60, 0, 1);
    const tempStress = clamp((b.batteryTemperature - 28) / 24, 0, 1);

    // Rapid SOC drop component
    const avgSocDrop =
        v._recentSocDeltas.length > 0
            ? v._recentSocDeltas.reduce((a, x) => a + x, 0) / v._recentSocDeltas.length
            : 0;
    const socDropStress = clamp(avgSocDrop / 0.5, 0, 1); // normalise

    const rawStress = 0.35 * currentStress + 0.40 * tempStress + 0.25 * socDropStress;
    c.stressIndex = Number(clamp(rawStress * 100, 0, 100).toFixed(1));

    // ── Degradation Risk ──
    const irPct = (b.internalResistance - 1.5) / 3.5;
    if (c.stressIndex > 65 || irPct > 0.60) {
        c.degradationRisk = 'High';
    } else if (c.stressIndex > 35 || irPct > 0.30) {
        c.degradationRisk = 'Medium';
    } else {
        c.degradationRisk = 'Low';
    }

    // ── Predictive SOH Decline Rate (monthly % estimate) ──
    // Based on current stress + IR trend + temperature history
    const baseDecline = 0.15; // healthy baseline monthly loss
    const stressFactor = c.stressIndex / 100;
    const irFactor = irPct;
    c.predictiveSohDeclineRate = Number(
        (baseDecline + stressFactor * 0.35 + irFactor * 0.25).toFixed(3),
    );

    // ── Charging Type ──
    if (b.packCurrent < -25) {
        c.chargingType = 'DC Fast';
    } else if (b.packCurrent < -5) {
        c.chargingType = 'AC';
    } else {
        c.chargingType = 'Not Charging';
    }

    // ── Anomaly Flags ──
    const flags: string[] = [];
    if (b.batteryTemperature > 48) flags.push('THERMAL_ALERT');
    if (b.batteryTemperature > 44) flags.push('HIGH_TEMP_WARNING');
    if (b.soc < 20) flags.push('LOW_SOC');
    if (b.internalResistance > 4.0) flags.push('HIGH_IR');
    if (c.stressIndex > 70) flags.push('HIGH_STRESS');

    // Spike detection: any reading in recent window > 50A
    const hasSpike = v._recentCurrents.some(x => Math.abs(x) > 50);
    if (hasSpike) flags.push('CURRENT_SPIKE_DETECTED');

    c.anomalyFlags = flags;
}

// ─────────────────── Driver Scorecard ────────────────────────

function computeDriverScore(v: VehicleState): void {
    const b = v.battery;
    const g = v.gps;
    const ds = v.driverScorecard;

    let penalty = 0;
    let reward = 0;

    // ── Penalties ──

    // Aggressive acceleration (high positive current spikes)
    if (b.packCurrent > 45) {
        penalty += (b.packCurrent - 45) * 0.18;
    }
    // Hard braking (sudden negative current spikes)
    if (b.packCurrent < -28) {
        penalty += Math.abs(b.packCurrent + 28) * 0.14;
    }
    // Over-speeding in City mode
    if (g.drivingMode === 'City' && g.speed > 65) {
        penalty += (g.speed - 65) * 0.25;
    }
    // Temperature outside optimal 30–40 °C range
    if (b.batteryTemperature > 40) {
        penalty += (b.batteryTemperature - 40) * 0.08;
    } else if (b.batteryTemperature < 30) {
        penalty += (30 - b.batteryTemperature) * 0.06;
    }

    // ── Rewards ──

    // Smooth discharge pattern
    if (b.packCurrent > 0 && b.packCurrent < 22) {
        reward += 0.35;
    }
    // Optimal temperature
    if (b.batteryTemperature >= 30 && b.batteryTemperature <= 40) {
        reward += 0.45;
    }
    // Gentle speed in city
    if (g.drivingMode === 'City' && g.speed > 0 && g.speed <= 45) {
        reward += 0.20;
    }

    ds.sessionPenalties = Number(penalty.toFixed(2));
    ds.sessionRewards = Number(reward.toFixed(2));

    // Apply trend drift bias (makes some drivers trend up/down over time)
    const trendDrift = v._scoreDriftBias;

    // Raw score this tick
    const rawScore = ds.score - penalty + reward + trendDrift;

    // Exponential smoothing
    ds.score = Number(
        clamp(ds.score * 0.90 + rawScore * 0.10, 0, 100).toFixed(1),
    );
    ds.category = driverCategory(ds.score);
    ds.trend = v._scoreTrend;
}

// ═══════════════════ Snapshot Export ═════════════════════════

const PIPELINE_META = {
    source: 'BMS' as const,
    edge: 'ESP32' as const,
    transport: 'MQTT/TLS' as const,
    cloud: 'VSD Squadron' as const,
    sink: 'Fleet Dashboard' as const,
};

export function getFleetSnapshot(fleet: VehicleState[]): TelemetrySnapshot[] {
    const timestamp = new Date().toISOString();
    return fleet.map((v) => ({
        vehicleId: v.vehicleId,
        timestamp,
        pipeline: { ...PIPELINE_META },
        battery: { ...v.battery },
        edge: { ...v.edge },
        gps: { ...v.gps },
        cloud: { ...v.cloud, anomalyFlags: [...v.cloud.anomalyFlags] },
        driverScorecard: { ...v.driverScorecard },
    }));
}

// ═══════════════════ Streaming Loop ═════════════════════════
// Variable interval: randomly 3000–5000 ms per tick (simulates
// real-world jitter from edge → cloud pipeline)

export function startTelemetryStream(
    callback: (snapshot: TelemetrySnapshot[]) => void,
    options: { minIntervalMs?: number; maxIntervalMs?: number } = {},
): { stop: () => void; fleet: VehicleState[] } {
    const minMs = options.minIntervalMs ?? 3000;
    const maxMs = options.maxIntervalMs ?? 5000;
    const fleet = initializeFleet();

    // Emit initial snapshot
    tickFleet(fleet);
    callback(getFleetSnapshot(fleet));

    let timeout: ReturnType<typeof setTimeout>;
    let stopped = false;

    function scheduleNext() {
        if (stopped) return;
        const jitter = Math.floor(rand(minMs, maxMs));
        timeout = setTimeout(() => {
            tickFleet(fleet);
            callback(getFleetSnapshot(fleet));
            scheduleNext();
        }, jitter);
    }

    scheduleNext();

    return {
        stop: () => {
            stopped = true;
            clearTimeout(timeout);
        },
        fleet,
    };
}

// ── Legacy compat: fixed-interval version ──

export function startTelemetryLoop(
    callback: (snapshot: TelemetrySnapshot[]) => void,
    intervalMs = 5000,
): { stop: () => void; fleet: VehicleState[] } {
    const fleet = initializeFleet();
    tickFleet(fleet);
    callback(getFleetSnapshot(fleet));

    const handle = window.setInterval(() => {
        tickFleet(fleet);
        callback(getFleetSnapshot(fleet));
    }, intervalMs);

    return {
        stop: () => window.clearInterval(handle),
        fleet,
    };
}
