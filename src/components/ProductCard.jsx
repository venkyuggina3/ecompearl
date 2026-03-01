import { Heart } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';

const FALLBACK_IMG = 'data:image/svg+xml;base64,' + btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect fill="#f0ebe3" width="300" height="300"/><text fill="#bbb" font-family="sans-serif" font-size="14" text-anchor="middle" x="150" y="155">No Image</text></svg>`);

export default function ProductCard({ product }) {
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const { toggle, isWishlisted } = useWishlist();
    const [imgError, setImgError] = useState(false);

    const wishlisted = isWishlisted(product.id);
    const discount = product.originalPrice && product.originalPrice > product.price
        ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
        : 0;
    const isOutOfStock = product.stock === 0;

    return (
        <div className={`product-card ${isOutOfStock ? 'out-of-stock-card' : ''}`}
            onClick={() => navigate(`/product/${product.id}`)}>
            <div className="product-card-img-wrap">
                <img
                    src={imgError ? FALLBACK_IMG : product.image}
                    alt={product.name}
                    className="product-card-img"
                    loading="lazy"
                    onError={() => setImgError(true)}
                />
                <div className="product-badges">
                    {product.isNew && <span className="badge-new">NEW</span>}
                    {discount > 0 && <span className="badge-discount">-{discount}%</span>}
                </div>
                <button className={`wishlist-btn ${wishlisted ? 'active' : ''}`}
                    onClick={e => { e.stopPropagation(); toggle(product.id); }}>
                    <Heart size={16} fill={wishlisted ? '#e74c3c' : 'none'} stroke={wishlisted ? '#e74c3c' : '#999'} />
                </button>
                {isOutOfStock && <div className="out-of-stock-overlay"><span>Out of Stock</span></div>}
            </div>
            <div className="product-card-body">
                <span className="product-card-category">{product.category}</span>
                <h3 className="product-card-title">{product.name}</h3>
                <div className="product-card-pricing">
                    <span className="product-card-price">₹{product.price.toLocaleString()}</span>
                    {product.originalPrice && product.originalPrice > product.price && (
                        <span className="product-card-original">₹{product.originalPrice.toLocaleString()}</span>
                    )}
                </div>
                {product.stock <= 5 && product.stock > 0 && (
                    <span className="stock-low-card">Only {product.stock} left</span>
                )}
                <button className="btn-add-cart" disabled={isOutOfStock}
                    onClick={e => { e.stopPropagation(); if (!isOutOfStock) addToCart(product); }}>
                    {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
                </button>
            </div>
        </div>
    );
}
