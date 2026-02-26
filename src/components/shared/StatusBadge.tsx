interface StatusBadgeProps {
    status: 'Normal' | 'Monitor' | 'Critical' | 'Active' | 'Charging' | 'Idle' | 'Maintenance' | 'Offline' |
    'Open' | 'Acknowledged' | 'Resolved' | 'High' | 'Medium' | 'Low' |
    'Pending' | 'Scheduled' | 'Warning' | 'Info' | 'City' | 'Highway';
}

const statusConfig: Record<string, { bg: string; color: string; dot?: string }> = {
    Normal: { bg: 'var(--color-success-light)', color: 'var(--color-success-dark)', dot: 'var(--color-success)' },
    Active: { bg: 'var(--color-success-light)', color: 'var(--color-success-dark)', dot: 'var(--color-success)' },
    Charging: { bg: '#DBEAFE', color: '#1D4ED8', dot: '#2563EB' },
    Monitor: { bg: 'var(--color-warning-light)', color: 'var(--color-warning-dark)', dot: 'var(--color-warning)' },
    Warning: { bg: 'var(--color-warning-light)', color: 'var(--color-warning-dark)', dot: 'var(--color-warning)' },
    Medium: { bg: 'var(--color-warning-light)', color: 'var(--color-warning-dark)', dot: 'var(--color-warning)' },
    Critical: { bg: 'var(--color-critical-light)', color: 'var(--color-critical-dark)', dot: 'var(--color-critical)' },
    High: { bg: 'var(--color-critical-light)', color: 'var(--color-critical-dark)', dot: 'var(--color-critical)' },
    Idle: { bg: 'var(--color-bg-alt)', color: 'var(--color-text-secondary)' },
    City: { bg: '#D1FAE5', color: '#065F46', dot: '#10B981' },
    Highway: { bg: '#DBEAFE', color: '#1E40AF', dot: '#3B82F6' },
    Maintenance: { bg: '#FEF3C7', color: '#92400E', dot: '#D97706' },
    Offline: { bg: 'var(--color-bg-alt)', color: 'var(--color-text-tertiary)' },
    Open: { bg: 'var(--color-critical-light)', color: 'var(--color-critical-dark)', dot: 'var(--color-critical)' },
    Acknowledged: { bg: 'var(--color-warning-light)', color: 'var(--color-warning-dark)', dot: 'var(--color-warning)' },
    Resolved: { bg: 'var(--color-success-light)', color: 'var(--color-success-dark)', dot: 'var(--color-success)' },
    Pending: { bg: 'var(--color-warning-light)', color: 'var(--color-warning-dark)', dot: 'var(--color-warning)' },
    Scheduled: { bg: '#DBEAFE', color: '#1D4ED8', dot: '#2563EB' },
    Low: { bg: 'var(--color-success-light)', color: 'var(--color-success-dark)', dot: 'var(--color-success)' },
    Info: { bg: 'var(--color-info-light)', color: 'var(--color-info)', dot: 'var(--color-info)' },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
    const config = statusConfig[status] || statusConfig.Normal;

    return (
        <span
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3px 10px',
                borderRadius: '9999px',
                fontSize: '11px',
                fontWeight: 600,
                background: config.bg,
                color: config.color,
                letterSpacing: '0.02em',
                whiteSpace: 'nowrap',
            }}
        >
            {config.dot && (
                <span
                    style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: config.dot,
                        flexShrink: 0,
                    }}
                />
            )}
            {status}
        </span>
    );
}
