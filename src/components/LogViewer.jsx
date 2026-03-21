// ═══════════════════════════════════════════════════════════════
// Raja Pearl — Admin Log Viewer Component
// Fetches from Firestore 'logs' collection — client-side filtering
// ═══════════════════════════════════════════════════════════════
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { AlertTriangle, Bug, ChevronDown, ChevronUp, Info, RefreshCw, Search, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { firestore } from '../firebase';

const LEVEL_STYLES = {
    ERROR: { bg: '#fff0f0', border: '#e74c3c', color: '#c0392b', icon: <AlertTriangle size={12} /> },
    WARN: { bg: '#fffbe6', border: '#f39c12', color: '#b7770d', icon: <Zap size={12} /> },
    INFO: { bg: '#f0f8ff', border: '#3498db', color: '#1a6da0', icon: <Info size={12} /> },
    DEBUG: { bg: '#f8f8f8', border: '#95a5a6', color: '#7f8c8d', icon: <Bug size={12} /> },
    TRACE: { bg: '#f8f8f8', border: '#bdc3c7', color: '#95a5a6', icon: <Bug size={12} /> },
};

const ALL_SERVICES = [
    'All Services', 'auth-service', 'cart-service', 'checkout-service',
    'order-service', 'payment-service', 'product-service',
    'admin-service', 'system', 'frontend', 'performance-service',
];
const ALL_LEVELS = ['All Levels', 'ERROR', 'WARN', 'INFO', 'DEBUG', 'TRACE'];
const PAGE_SIZE = 200;

export default function LogViewer() {
    const [allLogs, setAllLogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [expandedId, setExpandedId] = useState(null);
    const [searchText, setSearchText] = useState('');
    const [levelFilter, setLevelFilter] = useState('All Levels');
    const [serviceFilter, setServiceFilter] = useState('All Services');

    const fetchLogs = async () => {
        setLoading(true);
        setError('');
        try {
            // Simple query — just orderBy. No compound where, so no index needed.
            const q = query(
                collection(firestore, 'logs'),
                orderBy('timestamp', 'desc'),
                limit(PAGE_SIZE)
            );
            const snap = await getDocs(q);
            setAllLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        } catch (err) {
            console.error('LogViewer fetch error:', err);
            setError(`Failed to fetch logs: ${err.message}`);
        }
        setLoading(false);
    };

    useEffect(() => { fetchLogs(); }, []);

    // All filtering is client-side — no composite Firestore index needed
    const filtered = allLogs.filter(log => {
        if (levelFilter !== 'All Levels' && log.level !== levelFilter) return false;
        if (serviceFilter !== 'All Services' && log.service !== serviceFilter) return false;
        if (searchText) {
            const q = searchText.toLowerCase();
            return (
                log.message?.toLowerCase().includes(q) ||
                log.orderId?.toLowerCase().includes(q) ||
                log.userId?.toLowerCase().includes(q) ||
                log.service?.toLowerCase().includes(q) ||
                log.errorMessage?.toLowerCase().includes(q)
            );
        }
        return true;
    });

    const errorCount = allLogs.filter(l => l.level === 'ERROR').length;
    const warnCount = allLogs.filter(l => l.level === 'WARN').length;

    return (
        <div className="log-viewer">
            {/* Stats row */}
            <div className="log-stats-row">
                <div className="log-stat error-stat"><AlertTriangle size={14} />{errorCount} Errors</div>
                <div className="log-stat warn-stat"><Zap size={14} />{warnCount} Warnings</div>
                <div className="log-stat info-stat"><Info size={14} />{filtered.length} Shown / {allLogs.length} Total</div>
            </div>

            {/* Filters */}
            <div className="log-filters">
                <div className="log-search-wrap">
                    <Search size={14} />
                    <input
                        className="log-search"
                        placeholder="Search message, orderId, service..."
                        value={searchText}
                        onChange={e => setSearchText(e.target.value)}
                    />
                </div>
                <select className="log-filter-select" value={levelFilter} onChange={e => setLevelFilter(e.target.value)}>
                    {ALL_LEVELS.map(l => <option key={l}>{l}</option>)}
                </select>
                <select className="log-filter-select" value={serviceFilter} onChange={e => setServiceFilter(e.target.value)}>
                    {ALL_SERVICES.map(s => <option key={s}>{s}</option>)}
                </select>
                <button className="log-refresh-btn" onClick={fetchLogs} disabled={loading}>
                    <RefreshCw size={14} className={loading ? 'spinning' : ''} />
                    {loading ? 'Loading...' : 'Refresh'}
                </button>
            </div>

            {/* Error message */}
            {error && (
                <div style={{ background: '#fff0f0', border: '1px solid #e74c3c', borderRadius: 8, padding: '0.75rem 1rem', fontSize: '0.75rem', color: '#c0392b' }}>
                    ⚠️ {error}
                </div>
            )}

            {/* Empty state */}
            {!loading && !error && allLogs.length === 0 && (
                <div className="log-empty">
                    <Info size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                    <p>No logs yet. Use the app to generate some activity!</p>
                    <p style={{ fontSize: '0.65rem', color: 'var(--text-lighter)', marginTop: 4 }}>
                        Logs appear after: login, adding to cart, placing an order, or any admin action.
                    </p>
                </div>
            )}

            {!loading && !error && allLogs.length > 0 && filtered.length === 0 && (
                <div className="log-empty">No logs match your current filters.</div>
            )}

            {/* Log entries */}
            <div className="log-list">
                {filtered.map(log => {
                    const style = LEVEL_STYLES[log.level] || LEVEL_STYLES.DEBUG;
                    const isExpanded = expandedId === log.id;
                    const { id, timestamp, level, service, message, expiresAt, ...extra } = log;
                    const hasExtra = Object.keys(extra).length > 0;

                    return (
                        <div
                            key={id}
                            className="log-entry"
                            style={{ borderLeft: `3px solid ${style.border}`, background: style.bg }}
                            onClick={() => hasExtra && setExpandedId(isExpanded ? null : id)}
                        >
                            <div className="log-entry-header">
                                <span className="log-level-badge" style={{ color: style.color }}>
                                    {style.icon} {level}
                                </span>
                                <span className="log-service">{service}</span>
                                <span className="log-message">{message}</span>
                                <span className="log-timestamp">
                                    {timestamp ? new Date(timestamp).toLocaleTimeString('en-IN', { hour12: true }) : ''}
                                </span>
                                {hasExtra && (
                                    <span className="log-expand-icon">
                                        {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                                    </span>
                                )}
                            </div>
                            {isExpanded && (
                                <pre className="log-extra">{JSON.stringify(extra, null, 2)}</pre>
                            )}
                        </div>
                    );
                })}
            </div>

            {allLogs.length > 0 && (
                <p className="log-footer">
                    Showing {filtered.length} of {allLogs.length} logs (last {PAGE_SIZE} entries). Logs retained 90 days.
                </p>
            )}
        </div>
    );
}
