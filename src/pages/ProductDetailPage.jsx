import { ChevronLeft, Heart, RotateCcw, Shield, ShoppingBag, Star, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { db } from '../data/mockDb';

export default function ProductDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const { toggle, isWishlisted } = useWishlist();
    const [product, setProduct] = useState(null);
    const [related, setRelated] = useState([]);
    const [qty, setQty] = useState(1);
    const [added, setAdded] = useState(false);

    useEffect(() => {
        db.getProductById(id).then(p => {
            setProduct(p);
            if (p) {
                db.getProducts().then(all => {
                    setRelated(all.filter(a => a.category === p.category && a.id !== p.id).slice(0, 4));
                });
            }
        });
        window.scrollTo(0, 0);
    }, [id]);

    if (!product) return <div className="page-loader"><div className="spinner" /></div>;

    const wishlisted = isWishlisted(product.id);
    const discount = product.originalPrice
        ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
        : 0;

    const handleAddToCart = () => {
        for (let i = 0; i < qty; i++) addToCart(product);
        setAdded(true);
        setTimeout(() => setAdded(false), 2000);
    };

    return (
        <div className="product-detail-page fade-in">
            <button className="back-btn" onClick={() => navigate(-1)}>
                <ChevronLeft size={20} /> Back
            </button>

            <div className="pd-layout">
                {/* Image Section */}
                <div className="pd-image-section">
                    <div className="pd-main-image">
                        <img src={product.image} alt={product.name} />
                        {product.isNew && <span className="badge-new">NEW</span>}
                        {discount > 0 && <span className="badge-discount">-{discount}%</span>}
                    </div>
                </div>

                {/* Info Section */}
                <div className="pd-info">
                    <span className="pd-category">{product.category}</span>
                    <h1 className="pd-title">{product.name}</h1>

                    <div className="pd-rating">
                        {[...Array(5)].map((_, i) => (
                            <Star key={i} size={16} fill={i < Math.round(product.rating) ? '#D4AF37' : 'none'} stroke="#D4AF37" />
                        ))}
                        <span>{product.rating}</span>
                    </div>

                    <div className="pd-pricing">
                        <span className="pd-price">₹{product.price.toLocaleString()}</span>
                        {product.originalPrice && (
                            <span className="pd-original">₹{product.originalPrice.toLocaleString()}</span>
                        )}
                        {discount > 0 && <span className="pd-save">Save {discount}%</span>}
                    </div>

                    <p className="pd-description">{product.description}</p>

                    <div className="pd-stock">
                        {product.stock > 5 ? (
                            <span className="stock-in">✓ In Stock</span>
                        ) : product.stock > 0 ? (
                            <span className="stock-low-detail">⚡ Only {product.stock} left – order soon!</span>
                        ) : (
                            <span className="stock-out">✗ Out of Stock</span>
                        )}
                    </div>

                    {/* Quantity */}
                    <div className="pd-qty-row">
                        <label>Quantity:</label>
                        <div className="pd-qty-ctrl">
                            <button onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
                            <span>{qty}</span>
                            <button onClick={() => setQty(Math.min(product.stock, qty + 1))}>+</button>
                        </div>
                    </div>

                    {/* Action buttons */}
                    <div className="pd-actions">
                        <button className={`btn-add-cart-lg ${added ? 'added' : ''}`} onClick={handleAddToCart}
                            disabled={product.stock === 0}>
                            <ShoppingBag size={20} />
                            {added ? 'Added to Cart!' : 'Add to Cart'}
                        </button>
                        <button className={`btn-wishlist-lg ${wishlisted ? 'active' : ''}`} onClick={() => toggle(product.id)}>
                            <Heart size={20} fill={wishlisted ? '#e74c3c' : 'none'} />
                        </button>
                    </div>

                    {/* Trust badges */}
                    <div className="trust-badges">
                        <div className="trust-badge"><Truck size={18} /><span>Free Delivery above ₹5,000</span></div>
                        <div className="trust-badge"><Shield size={18} /><span>Secure Payments</span></div>
                        <div className="trust-badge"><RotateCcw size={18} /><span>7-Day Returns</span></div>
                    </div>
                </div>
            </div>

            {/* Related Products */}
            {related.length > 0 && (
                <section className="section">
                    <div className="section-header"><h2>You May Also Like</h2></div>
                    <div className="product-scroll">
                        {related.map(p => <ProductCard key={p.id} product={p} />)}
                    </div>
                </section>
            )}
        </div>
    );
}
