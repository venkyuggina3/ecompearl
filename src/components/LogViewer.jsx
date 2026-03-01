// ═══════════════════════════════════════════════════════════════
// Raja Pearl — Admin Log Viewer Component
// Queries the 'logs' Firestore collection with filters
// Only accessible to admin users
// ═══════════════════════════════════════════════════════════════
import {
    collection,
    getDocs,
    limit,
    orderBy,
    query,
    where,
} from 'firebase/firestore';
import { AlertTriangle, Bug, ChevronDown, ChevronUp, Info, RefreshCw, Search, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { firestore } from '../firebase';

const LEVEL_STYLES = {
    ERROR: { bg: '#fff0f0', border: '#e74c3c', text: '#c0392b', icon: <AlertTriangle size={13} /> },
    WARN: { bg: '#fffbe6', border: '#f39c12', text: '#d68910', icon: <Zap size={13} /> },
    INFO: { bg: '#f0f8ff', border: '#3498db', text: '#1a6da0', icon: <Info size={13} /> },
    DEBUG: { bg: '#f8f8f8', border: '#95a5a6', text: '#7f8c8d', icon: <Bug size={13} /> },
    TRACE: { bg: '#f8f8f8', border: '#bdc3c7', text: '#95a5a6', icon: <Bug size={13} /> },
};

const SERVICES = [
    'All Services',
    'auth-service',
    'cart-service',
    'checkout-service',
    'order-service',
    'payment-service',
    'product-service',
    'admin-service',
    'system',
    'frontend',
    'performance-service',
];

const LEVELS = ['All Levels', 'ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE'];
const PAGE_SIZE = 50;

export default function LogViewer() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [expandedId, setExpandedId] = useState(null);

    // Filters
    const [searchText, setSearchText] = useState('');
    const [levelFilter, setLevelFilter] = useState('All Levels');
    const [serviceFilter, setServiceFilter] = useState('All Services');

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const constraints = [orderBy('timestamp', 'desc'), limit(PAGE_SIZE)];
            if (levelFilter !== 'All Levels') constraints.push(where('level', '==', levelFilter));
            if (serviceFilter !== 'All Services') constraints.push(where('service', '==', serviceFilter));

            const q = query(collection(firestore, 'logs'), ...constraints);
            const snap = await getDocs(q);
            const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            setLogs(data);
        } catch (err) {
            console.error('Failed to fetch logs:', err);
        }
        setLoading(false);
    };

    useEffect(() => { fetchLogs(); }, [levelFilter, serviceFilter]);

    const filtered = logs.filter(log =>
        !searchText ||
        log.message?.toLowerCase().includes(searchText.toLowerCase()) ||
        log.orderId?.toLowerCase().includes(searchText.toLowerCase()) ||
        log.userId?.toLowerCase().includes(searchText.toLowerCase()) ||
        log.service?.toLowerCase().includes(searchText.toLowerCase())
    );

    const errorCount = logs.filter(l => l.level === 'ERROR').length;
    const warnCount = logs.filter(l => l.level === 'WARN').length;

    return (
        <div className="log-viewer">
            {/* Header stats */}
            <div className="log-stats-row">
                <div className="log-stat error-stat">
                    <AlertTriangle size={16} />
                    <span>{errorCount} Errors</span>
                </div>
                <div className="log-stat warn-stat">
                    <Zap size={16} />
                    <span>{warnCount} Warnings</span>
                </div>
                <div className="log-stat info-stat">
                    <Info size={16} />
                    <span>{filtered.length} Total</span>
                </div>
            </div>

            {/* Filters */}
            <div className="log-filters">
                <div className="log-search-wrap">
                    <Search size={15} />
                    <input
                        className="log-search"
                        placeholder="Search message, orderId, userId..."
                        value={searchText}
                        onChange={e => setSearchText(e.target.value)}
                    />
                </div>
                <select
                    className="log-filter-select"
                    value={levelFilter}
                    onChange={e => setLevelFilter(e.target.value)}
                >
                    {LEVELS.map(l => <option key={l}>{l}</option>)}
                </select>
                <select
                    className="log-filter-select"
                    value={serviceFilter}
                    onChange={e => setServiceFilter(e.target.value)}
                >
                    {SERVICES.map(s => <option key={s}>{s}</option>)}
                </select>
                <button className="log-refresh-btn" onClick={fetchLogs} disabled={loading}>
                    <RefreshCw size={15} className={loading ? 'spinning' : ''} />
                    Refresh
                </button>
            </div>

            {/* Log Entries */}
            <div className="log-list">
                {loading && <div className="log-loading">Loading logs...</div>}
                {!loading && filtered.length === 0 && <div className="log-empty">No logs found.</div>}
                {filtered.map(log => {
                    const style = LEVEL_STYLES[log.level] || LEVEL_STYLES.DEBUG;
                    const isExpanded = expandedId === log.id;
                    const { timestamp, level, service, message, expiresAt, ...extra } = log;
                    const hasExtra = Object.keys(extra).length > 1; // more than just `id`

                    return (
                        <div
                            key={log.id}
                            className="log-entry"
                            style={{ borderLeft: `3px solid ${style.border}`, background: style.bg }}
                            onClick={() => hasExtra && setExpandedId(isExpanded ? null : log.id)}
                        >
                            <div className="log-entry-header">
                                <span className="log-level-badge" style={{ color: style.text }}>
                                    {style.icon} {level}
                                </span>
                                <span className="log-service">{service}</span>
                                <span className="log-message">{message}</span>
                                <span className="log-timestamp">
                                    {new Date(timestamp).toLocaleString('en-IN', { hour12: true })}
                                </span>
                                {hasExtra && (
                                    <span className="log-expand-icon">
                                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                    </span>
                                )}
                            </div>
                            {isExpanded && (
                                <pre className="log-extra">
                                    {JSON.stringify(extra, null, 2)}
                                </pre>
                            )}
                        </div>
                    );
                })}
            </div>
            <p className="log-footer">Showing last {PAGE_SIZE} logs. Logs are retained for 90 days.</p>
        </div>
    );
}
