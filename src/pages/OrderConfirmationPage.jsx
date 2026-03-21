import { ArrowRight, Calendar, CheckCircle, Package } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../data/mockDb';

export default function OrderConfirmationPage() {
    const { orderId } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);

    useEffect(() => {
        db.getOrders().then(orders => {
            const found = orders.find(o => o.id === orderId || o.orderId === orderId);
            setOrder(found);
        });
    }, [orderId]);

    if (!order) return <div className="page-loader"><div className="spinner" /></div>;

    const deliveryDate = order.estimatedDelivery
        ? new Date(order.estimatedDelivery).toLocaleDateString('en-IN', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
        })
        : null;

    return (
        <div className="confirmation-page fade-in">
            <div className="confirmation-card">
                <div className="confirmation-icon">
                    <CheckCircle size={64} />
                </div>
                <h1>Order Confirmed!</h1>
                <p className="confirmation-subtitle">Thank you for shopping with Raja Pearl ✨</p>

                <div className="order-id-display">
                    <Package size={20} />
                    <span>{order.orderId || order.id}</span>
                </div>

                <div className="confirmation-details">
                    <div className="conf-detail">
                        <Calendar size={18} />
                        <div>
                            <strong>Estimated Delivery</strong>
                            {deliveryDate ? (
                                <p>{deliveryDate}</p>
                            ) : (
                                <p style={{ color: 'var(--text-lighter)', fontStyle: 'italic' }}>Will be updated by admin</p>
                            )}
                        </div>
                    </div>
                    <div className="conf-detail">
                        <Package size={18} />
                        <div>
                            <strong>Items Ordered</strong>
                            <p>{order.items.length} item{order.items.length > 1 ? 's' : ''}</p>
                        </div>
                    </div>
                </div>

                <div className="conf-total">
                    Total Paid: <strong>₹{order.total.toLocaleString()}</strong>
                    <span className="conf-payment">via {order.paymentMethod}</span>
                </div>

                <div className="conf-actions">
                    <button className="btn-primary-md" onClick={() => navigate('/orders')}>
                        Track Order <ArrowRight size={16} />
                    </button>
                    <button className="btn-secondary-md" onClick={() => navigate('/categories')}>
                        Continue Shopping
                    </button>
                </div>
            </div>
        </div>
    );
}
