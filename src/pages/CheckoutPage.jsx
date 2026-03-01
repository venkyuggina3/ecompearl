import { Banknote, ChevronLeft, CreditCard, Lock, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { db } from '../data/mockDb';

export default function CheckoutPage() {
    const navigate = useNavigate();
    const { items, subtotal, tax, deliveryFee, total, clearCart } = useCart();
    const { user } = useAuth();
    const [paymentMethod, setPaymentMethod] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [form, setForm] = useState({
        name: user?.name || '',
        phone: user?.phone || '',
        address: '',
        pincode: '',
    });

    const updateField = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!paymentMethod) return alert('Please select a payment method');
        if (items.length === 0) return alert('Your cart is empty');

        setIsProcessing(true);
        try {
            const order = await db.saveOrder({
                customer: form,
                items,
                subtotal,
                tax,
                deliveryFee,
                total,
                paymentMethod,
            });
            clearCart();
            navigate(`/order-confirmation/${order.id}`);
        } catch {
            alert('Something went wrong. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    if (items.length === 0) {
        return (
            <div className="checkout-page fade-in">
                <h1 className="page-title">Checkout</h1>
                <div className="empty-state-lg">
                    <p>Your cart is empty. Add items first.</p>
                    <button className="btn-primary-md" onClick={() => navigate('/categories')}>Browse Products</button>
                </div>
            </div>
        );
    }

    return (
        <div className="checkout-page fade-in">
            <button className="back-btn" onClick={() => navigate('/cart')}>
                <ChevronLeft size={20} /> Back to Cart
            </button>
            <h1 className="page-title">Checkout</h1>

            <form onSubmit={handleSubmit} className="checkout-layout">
                {/* Delivery Details */}
                <div className="checkout-section">
                    <h2 className="checkout-section-title">📦 Delivery Details</h2>
                    <div className="form-row">
                        <div className="form-group">
                            <label>Full Name</label>
                            <input required type="text" value={form.name} onChange={e => updateField('name', e.target.value)} placeholder="Enter your full name" />
                        </div>
                        <div className="form-group">
                            <label>Mobile Number</label>
                            <input required type="tel" value={form.phone} onChange={e => updateField('phone', e.target.value)} placeholder="+91 9999999999" />
                        </div>
                    </div>
                    <div className="form-group">
                        <label>Delivery Address</label>
                        <textarea required value={form.address} onChange={e => updateField('address', e.target.value)} placeholder="House no, Street, City, State" rows="3" />
                    </div>
                    <div className="form-group">
                        <label>PIN Code</label>
                        <input required type="text" value={form.pincode} onChange={e => updateField('pincode', e.target.value)} placeholder="6-digit PIN code" maxLength="6" />
                    </div>
                </div>

                {/* Payment Method */}
                <div className="checkout-section">
                    <h2 className="checkout-section-title">💳 Payment Method</h2>
                    <div className="payment-options">
                        <div className={`payment-option ${paymentMethod === 'UPI' ? 'selected' : ''}`} onClick={() => setPaymentMethod('UPI')}>
                            <Smartphone size={24} />
                            <div>
                                <strong>UPI</strong>
                                <small>Google Pay, PhonePe, Paytm</small>
                            </div>
                        </div>
                        <div className={`payment-option ${paymentMethod === 'Card' ? 'selected' : ''}`} onClick={() => setPaymentMethod('Card')}>
                            <CreditCard size={24} />
                            <div>
                                <strong>Credit / Debit Card</strong>
                                <small>Visa, Mastercard, RuPay</small>
                            </div>
                        </div>
                        <div className={`payment-option ${paymentMethod === 'COD' ? 'selected' : ''}`} onClick={() => setPaymentMethod('COD')}>
                            <Banknote size={24} />
                            <div>
                                <strong>Cash on Delivery</strong>
                                <small>Pay when you receive</small>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Order Summary */}
                <div className="checkout-section checkout-summary">
                    <h2 className="checkout-section-title">🧾 Order Summary</h2>
                    {items.map(item => (
                        <div key={item.id} className="checkout-item">
                            <span>{item.quantity}× {item.name}</span>
                            <span>₹{(item.price * item.quantity).toLocaleString()}</span>
                        </div>
                    ))}
                    <div className="summary-divider" />
                    <div className="summary-row"><span>Subtotal</span><span>₹{subtotal.toLocaleString()}</span></div>
                    <div className="summary-row"><span>GST (3%)</span><span>₹{tax.toLocaleString()}</span></div>
                    <div className="summary-row"><span>Delivery</span><span>{deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}</span></div>
                    <div className="summary-divider" />
                    <div className="summary-row total-row"><span>Total</span><span>₹{total.toLocaleString()}</span></div>
                </div>

                <button type="submit" className="btn-place-order" disabled={isProcessing}>
                    <Lock size={18} />
                    {isProcessing ? 'Processing...' : `Pay ₹${total.toLocaleString()}`}
                </button>
            </form>
        </div>
    );
}
