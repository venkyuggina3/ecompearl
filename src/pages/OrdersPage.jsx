import { Package, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import StatusTimeline from '../components/StatusTimeline';
import { db } from '../data/mockDb';

export default function OrdersPage() {
    const [orders, setOrders] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState(null);
    const [expandedId, setExpandedId] = useState(null);

    useEffect(() => {
        db.getOrders().then(setOrders);
    }, []);

    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        const results = await db.getOrderByIdOrPhone(searchQuery);
        setSearchResults(results);
    };

    const displayOrders = searchResults !== null ? searchResults : orders;

    return (
        <div className="orders-page fade-in">
            <h1 className="page-title">My Orders</h1>

            {/* Search by Order ID or Phone */}
            <div className="order-search-wrap">
                <Search size={18} className="search-icon" />
                <input
                    type="text"
                    className="search-input"
                    placeholder="Track by Order ID or Mobile Number..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSearch()}
                />
                <button className="search-go-btn" onClick={handleSearch}>Track</button>
            </div>

            {searchResults !== null && (
                <button className="clear-search-btn" onClick={() => { setSearchResults(null); setSearchQuery(''); }}>
                    ← Show all orders
                </button>
            )}

            {displayOrders.length === 0 ? (
                <div className="empty-state-lg">
                    <Package size={64} strokeWidth={1} />
                    <h3>{searchResults !== null ? 'No orders found' : 'No orders yet'}</h3>
                    <p>{searchResults !== null ? 'Try a different Order ID or phone number.' : 'Your order history will appear here.'}</p>
                </div>
            ) : (
                <div className="orders-list">
                    {displayOrders.map(order => (
                        <div key={order.id} className="order-card-v2">
                            <div className="order-card-header" onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}>
                                <div>
                                    <h3 className="order-card-id">{order.id}</h3>
                                    <span className="order-card-date">{new Date(order.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                </div>
                                <div className="order-card-right">
                                    <span className={`status-badge status-${order.status.replace(/\s/g, '-').toLowerCase()}`}>
                                        {order.status}
                                    </span>
                                    <span className="order-card-total">₹{order.total.toLocaleString()}</span>
                                </div>
                            </div>

                            {expandedId === order.id && (
                                <div className="order-card-expanded slide-down">
                                    <div className="order-items-list">
                                        {order.items.map(item => (
                                            <div key={item.id} className="order-item-row">
                                                <img src={item.image} alt={item.name} className="order-item-thumb" />
                                                <div>
                                                    <span>{item.name}</span>
                                                    <small>{item.quantity} × ₹{item.price.toLocaleString()}</small>
                                                </div>
                                                <span>₹{(item.price * item.quantity).toLocaleString()}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="order-timeline-section">
                                        <h4>Tracking Status</h4>
                                        <StatusTimeline currentStatus={order.status} />
                                    </div>
                                    {order.estimatedDelivery && (
                                        <p className="est-delivery">Estimated Delivery: {new Date(order.estimatedDelivery).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                                    )}
                                    <p className="order-payment-info">Payment: {order.paymentMethod}</p>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
