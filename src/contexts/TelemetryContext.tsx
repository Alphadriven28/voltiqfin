// ============================================
// VoltIQ — Live Telemetry React Context
// Provides real-time streaming data to all pages
// ============================================

import {
    createContext,
    useContext,
    useEffect,
    useState,
    useRef,
    ReactNode,
} from 'react';
import {
    startTelemetryStream,
    TelemetrySnapshot,
} from '../data/telemetryEngine';

// ─── Context shape ──────────────────────────

interface TelemetryContextValue {
    /** Latest snapshot for all 10 vehicles */
    snapshots: TelemetrySnapshot[];
    /** Convenience: lookup by vehicle ID */
    getVehicle: (id: string) => TelemetrySnapshot | undefined;
    /** Rolling history (last N snapshots per vehicle) for mini-charts */
    history: Map<string, TelemetrySnapshot[]>;
    /** Seconds since last data update */
    secondsAgo: number;
    /** Whether the engine is running */
    isStreaming: boolean;
}

const TelemetryContext = createContext<TelemetryContextValue>({
    snapshots: [],
    getVehicle: () => undefined,
    history: new Map(),
    secondsAgo: 0,
    isStreaming: false,
});

// ─── Hook ───────────────────────────────────

export function useTelemetry() {
    return useContext(TelemetryContext);
}

// ─── Provider ───────────────────────────────

const MAX_HISTORY = 30; // keep last 30 snapshots per vehicle (~2 min at 4s avg)

export function TelemetryProvider({ children }: { children: ReactNode }) {
    const [snapshots, setSnapshots] = useState<TelemetrySnapshot[]>([]);
    const [secondsAgo, setSecondsAgo] = useState(0);
    const historyRef = useRef<Map<string, TelemetrySnapshot[]>>(new Map());
    const [historyState, setHistoryState] = useState<Map<string, TelemetrySnapshot[]>>(new Map());
    const lastUpdateRef = useRef<number>(Date.now());

    useEffect(() => {
        const { stop } = startTelemetryStream((snap) => {
            setSnapshots(snap);
            lastUpdateRef.current = Date.now();
            setSecondsAgo(0);

            // Append to history
            for (const s of snap) {
                const arr = historyRef.current.get(s.vehicleId) || [];
                arr.push(s);
                if (arr.length > MAX_HISTORY) arr.shift();
                historyRef.current.set(s.vehicleId, arr);
            }
            setHistoryState(new Map(historyRef.current));
        }, { minIntervalMs: 3000, maxIntervalMs: 5000 });

        // "seconds ago" ticker
        const ticker = setInterval(() => {
            setSecondsAgo(Math.floor((Date.now() - lastUpdateRef.current) / 1000));
        }, 1000);

        return () => {
            stop();
            clearInterval(ticker);
        };
    }, []);

    const getVehicle = (id: string) =>
        snapshots.find((s) => s.vehicleId === id);

    return (
        <TelemetryContext.Provider
            value={{
                snapshots,
                getVehicle,
                history: historyState,
                secondsAgo,
                isStreaming: snapshots.length > 0,
            }}
        >
            {children}
        </TelemetryContext.Provider>
    );
}
