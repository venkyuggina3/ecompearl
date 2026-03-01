import { Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useWishlist } from '../context/WishlistContext';
import { db } from '../data/mockDb';

export default function WishlistPage() {
    const navigate = useNavigate();
    const { wishlistIds } = useWishlist();
    const [products, setProducts] = useState([]);

    useEffect(() => {
        db.getProducts().then(all => {
            setProducts(all.filter(p => wishlistIds.includes(p.id)));
        });
    }, [wishlistIds]);

    return (
        <div className="wishlist-page fade-in">
            <h1 className="page-title">My Wishlist</h1>

            {products.length === 0 ? (
                <div className="empty-state-lg">
                    <Heart size={64} strokeWidth={1} />
                    <h3>Your wishlist is empty</h3>
                    <p>Tap the heart icon on products to save them here.</p>
                    <button className="btn-primary-md" onClick={() => navigate('/categories')}>Explore Products</button>
                </div>
            ) : (
                <div className="product-grid">
                    {products.map(p => <ProductCard key={p.id} product={p} />)}
                </div>
            )}
        </div>
    );
}
