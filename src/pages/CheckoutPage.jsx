import { ChevronLeft, CreditCard, Lock, Smartphone } from 'lucide-react';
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
        phone: user?.phone?.replace(/^\+91/, '') || '',
        address: '',
    });

    // Payment detail states
    const [upiId, setUpiId] = useState('');
    const [card, setCard] = useState({ number: '', name: '', expiry: '', cvv: '' });

    const updateField = (field, value) => {
        if (field === 'phone') {
            // Only allow digits, max 10
            value = value.replace(/\D/g, '').slice(0, 10);
        }
        setForm(prev => ({ ...prev, [field]: value }));
    };
    const updateCard = (field, value) => setCard(prev => ({ ...prev, [field]: value }));

    // Format card number with spaces every 4 digits
    const formatCardNumber = (value) => {
        const cleaned = value.replace(/\D/g, '').slice(0, 16);
        return cleaned.replace(/(.{4})/g, '$1 ').trim();
    };

    // Format expiry as MM/YY
    const formatExpiry = (value) => {
        const cleaned = value.replace(/\D/g, '').slice(0, 4);
        if (cleaned.length > 2) return cleaned.slice(0, 2) + '/' + cleaned.slice(2);
        return cleaned;
    };

    // Luhn algorithm to validate card number
    const isValidLuhn = (num) => {
        const digits = num.replace(/\s/g, '');
        if (digits.length < 13 || digits.length > 19 || !/^\d+$/.test(digits)) return false;
        let sum = 0;
        let alternate = false;
        for (let i = digits.length - 1; i >= 0; i--) {
            let n = parseInt(digits[i], 10);
            if (alternate) {
                n *= 2;
                if (n > 9) n -= 9;
            }
            sum += n;
            alternate = !alternate;
        }
        return sum % 10 === 0;
    };

    // Validate expiry is a real future date
    const isValidExpiry = (expiry) => {
        if (!expiry || expiry.length < 5) return false;
        const [mm, yy] = expiry.split('/');
        const month = parseInt(mm, 10);
        const year = parseInt('20' + yy, 10);
        if (month < 1 || month > 12) return false;
        const now = new Date();
        const expDate = new Date(year, month);
        return expDate > now;
    };

    const validatePaymentDetails = () => {
        if (paymentMethod === 'UPI') {
            if (!upiId || !upiId.includes('@')) {
                alert('Please enter a valid UPI ID (e.g. name@upi)');
                return false;
            }
        }
        if (paymentMethod === 'Card') {
            const num = card.number.replace(/\s/g, '');
            if (num.length < 13 || num.length > 16) {
                alert('Please enter a valid 13-16 digit card number');
                return false;
            }
            if (!isValidLuhn(num)) {
                alert('Invalid card number. Please check and re-enter.');
                return false;
            }
            const nameClean = card.name.trim();
            if (!nameClean || nameClean.length < 2) {
                alert('Please enter the cardholder name');
                return false;
            }
            if (!/^[a-zA-Z\s]+$/.test(nameClean)) {
                alert('Cardholder name should only contain letters');
                return false;
            }
            if (!isValidExpiry(card.expiry)) {
                alert('Please enter a valid future expiry date (MM/YY)');
                return false;
            }
            if (!card.cvv || card.cvv.length < 3 || !/^\d{3,4}$/.test(card.cvv)) {
                alert('Please enter a valid 3 or 4 digit CVV');
                return false;
            }
        }
        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!paymentMethod) return alert('Please select a payment method');
        if (items.length === 0) return alert('Your cart is empty');
        if (form.phone.length !== 10) return alert('Please enter a valid 10-digit mobile number');
        if (!validatePaymentDetails()) return;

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
                paymentDetails: paymentMethod === 'UPI'
                    ? { upiId }
                    : paymentMethod === 'Card'
                        ? { last4: card.number.replace(/\s/g, '').slice(-4), cardName: card.name }
                        : {},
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
                            <input required type="tel" value={form.phone} onChange={e => updateField('phone', e.target.value)} placeholder="10-digit mobile number" maxLength="10" pattern="[0-9]{10}" />
                            {form.phone && form.phone.length < 10 && (
                                <span style={{ color: '#e74c3c', fontSize: '0.7rem', marginTop: '0.2rem' }}>
                                    {form.phone.length}/10 digits
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="form-group">
                        <label>Delivery Address</label>
                        <textarea required value={form.address} onChange={e => updateField('address', e.target.value)} placeholder="House no, Street, City, State" rows="3" />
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
                    </div>

                    {/* ─── UPI Details ─────────────────────────── */}
                    {paymentMethod === 'UPI' && (
                        <div className="payment-detail-form fade-in">
                            <h3 className="payment-detail-title">
                                <Smartphone size={18} /> Enter UPI Details
                            </h3>
                            <div className="form-group">
                                <label>UPI ID</label>
                                <input
                                    type="text"
                                    value={upiId}
                                    onChange={e => setUpiId(e.target.value)}
                                    placeholder="yourname@upi"
                                    autoComplete="off"
                                />
                                <small className="form-hint">Examples: name@ybl, name@paytm, name@okicici</small>
                            </div>
                        </div>
                    )}

                    {/* ─── Card Details ────────────────────────── */}
                    {paymentMethod === 'Card' && (
                        <div className="payment-detail-form fade-in">
                            <h3 className="payment-detail-title">
                                <CreditCard size={18} /> Enter Card Details
                            </h3>
                            <div className="form-group">
                                <label>Card Number</label>
                                <input
                                    type="text"
                                    value={card.number}
                                    onChange={e => updateCard('number', formatCardNumber(e.target.value))}
                                    placeholder="1234 5678 9012 3456"
                                    maxLength="19"
                                    autoComplete="cc-number"
                                    inputMode="numeric"
                                />
                                {card.number && card.number.replace(/\s/g, '').length >= 13 && !isValidLuhn(card.number) && (
                                    <span style={{ color: '#e74c3c', fontSize: '0.7rem', marginTop: '0.2rem' }}>Invalid card number</span>
                                )}
                                {card.number && card.number.replace(/\s/g, '').length >= 13 && isValidLuhn(card.number) && (
                                    <span style={{ color: '#27ae60', fontSize: '0.7rem', marginTop: '0.2rem' }}>✓ Valid card number</span>
                                )}
                            </div>
                            <div className="form-group">
                                <label>Name on Card</label>
                                <input
                                    type="text"
                                    value={card.name}
                                    onChange={e => updateCard('name', e.target.value.replace(/[^a-zA-Z\s]/g, ''))}
                                    placeholder="Full name as on card"
                                    autoComplete="cc-name"
                                />
                                {card.name && !/^[a-zA-Z\s]{2,}$/.test(card.name.trim()) && (
                                    <span style={{ color: '#e74c3c', fontSize: '0.7rem', marginTop: '0.2rem' }}>Letters only, min 2 characters</span>
                                )}
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Expiry Date</label>
                                    <input
                                        type="text"
                                        value={card.expiry}
                                        onChange={e => updateCard('expiry', formatExpiry(e.target.value))}
                                        placeholder="MM/YY"
                                        maxLength="5"
                                        inputMode="numeric"
                                        autoComplete="cc-exp"
                                    />
                                    {card.expiry && card.expiry.length === 5 && !isValidExpiry(card.expiry) && (
                                        <span style={{ color: '#e74c3c', fontSize: '0.7rem', marginTop: '0.2rem' }}>Invalid or expired</span>
                                    )}
                                </div>
                                <div className="form-group">
                                    <label>CVV</label>
                                    <input
                                        type="password"
                                        value={card.cvv}
                                        onChange={e => updateCard('cvv', e.target.value.replace(/\D/g, '').slice(0, 4))}
                                        placeholder="•••"
                                        maxLength="4"
                                        inputMode="numeric"
                                        autoComplete="cc-csc"
                                    />
                                    {card.cvv && (card.cvv.length < 3 || !/^\d+$/.test(card.cvv)) && (
                                        <span style={{ color: '#e74c3c', fontSize: '0.7rem', marginTop: '0.2rem' }}>3-4 digits required</span>
                                    )}
                                </div>
                            </div>
                            <div className="payment-secure-note">
                                <Lock size={14} /> <span>Your card details are secure and encrypted</span>
                            </div>
                        </div>
                    )}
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

                <button type="submit" className="btn-place-order" disabled={isProcessing || !paymentMethod}>
                    <Lock size={18} />
                    {isProcessing ? 'Processing...' : `Pay ₹${total.toLocaleString()}`}
                </button>
            </form>
        </div>
    );
}
