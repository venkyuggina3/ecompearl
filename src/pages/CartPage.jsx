import { ArrowRight, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function CartPage() {
    const navigate = useNavigate();
    const { items, updateQuantity, removeFromCart, subtotal, tax, deliveryFee, total } = useCart();

    if (items.length === 0) {
        return (
            <div className="cart-page fade-in">
                <h1 className="page-title">Shopping Bag</h1>
                <div className="empty-state-lg">
                    <ShoppingBag size={64} strokeWidth={1} />
                    <h3>Your bag is empty</h3>
                    <p>Explore our beautiful collections and find something you love.</p>
                    <button className="btn-primary-md" onClick={() => navigate('/categories')}>
                        Start Shopping
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="cart-page fade-in">
            <h1 className="page-title">Shopping Bag ({items.length})</h1>

            <div className="cart-layout">
                <div className="cart-items-list">
                    {items.map(item => (
                        <div key={item.id} className="cart-item-card">
                            <img src={item.image} alt={item.name} className="cart-item-thumb"
                                onClick={() => navigate(`/product/${item.id}`)} />
                            <div className="cart-item-info">
                                <h4 onClick={() => navigate(`/product/${item.id}`)}>{item.name}</h4>
                                <span className="cart-item-cat">{item.category}</span>
                                <div className="cart-item-bottom">
                                    <div className="qty-control">
                                        <button onClick={() => updateQuantity(item.id, -1)}><Minus size={14} /></button>
                                        <span>{item.quantity}</span>
                                        <button onClick={() => updateQuantity(item.id, 1)}><Plus size={14} /></button>
                                    </div>
                                    <span className="cart-item-total">₹{(item.price * item.quantity).toLocaleString()}</span>
                                </div>
                            </div>
                            <button className="cart-remove-btn" onClick={() => removeFromCart(item.id)}>
                                <X size={16} />
                            </button>
                        </div>
                    ))}
                </div>

                <div className="cart-summary">
                    <h3>Order Summary</h3>
                    <div className="summary-row"><span>Subtotal</span><span>₹{subtotal.toLocaleString()}</span></div>
                    <div className="summary-row"><span>GST (3%)</span><span>₹{tax.toLocaleString()}</span></div>
                    <div className="summary-row">
                        <span>Delivery</span>
                        <span>{deliveryFee === 0 ? <b style={{ color: '#27ae60' }}>FREE</b> : `₹${deliveryFee}`}</span>
                    </div>
                    <div className="summary-divider" />
                    <div className="summary-row total-row"><span>Total</span><span>₹{total.toLocaleString()}</span></div>
                    {deliveryFee > 0 && (
                        <p className="free-delivery-hint">Add ₹{(5000 - subtotal).toLocaleString()} more for free delivery</p>
                    )}
                    <button className="btn-checkout" onClick={() => navigate('/checkout')}>
                        Proceed to Checkout <ArrowRight size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
}
