import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useProducts } from '../context/ProductContext';
import { useWishlist } from '../context/WishlistContext';

export default function WishlistPage() {
    const navigate = useNavigate();
    const { wishlistIds } = useWishlist();
    const { products, loading } = useProducts();

    // Filter wishlist items from global context
    const wishlistProducts = products.filter(p => wishlistIds.includes(p.id));

    if (loading) return <div className="page-loader"><div className="spinner" /></div>;

    return (
        <div className="wishlist-page fade-in">
            <h1 className="page-title">My Wishlist</h1>

            {wishlistProducts.length === 0 ? (
                <div className="empty-state-lg">
                    <Heart size={64} strokeWidth={1} />
                    <h3>Your wishlist is empty</h3>
                    <p>Tap the heart icon on products to save them here.</p>
                    <button className="btn-primary-md" onClick={() => navigate('/categories')}>Explore Products</button>
                </div>
            ) : (
                <div className="product-grid">
                    {wishlistProducts.map(p => <ProductCard key={p.id} product={p} />)}
                </div>
            )}
        </div>
    );
}
