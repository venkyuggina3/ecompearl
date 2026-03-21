import { Gem, Home, LayoutGrid, ShoppingBag, User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

const TABS = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/categories', icon: LayoutGrid, label: 'Shop' },
    { path: '/cart', icon: ShoppingBag, label: 'Cart' },
    { path: '/orders', icon: Gem, label: 'Orders' },
    { path: '/profile', icon: User, label: 'Profile' },
];

export default function BottomNav() {
    const navigate = useNavigate();
    const location = useLocation();
    const { count } = useCart();

    return (
        <nav className="bottom-nav">
            {TABS.map(tab => {
                const isActive = location.pathname === tab.path ||
                    (tab.path === '/categories' && location.pathname.startsWith('/categories'));
                return (
                    <button
                        key={tab.path}
                        className={`bottom-nav-item ${isActive ? 'active' : ''}`}
                        onClick={() => navigate(tab.path)}
                    >
                        <div className="bottom-nav-icon-wrap">
                            <tab.icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                            {tab.path === '/cart' && count > 0 && (
                                <span className="bottom-nav-badge">{count}</span>
                            )}
                        </div>
                        <span className="bottom-nav-label">{tab.label}</span>
                    </button>
                );
            })}
        </nav>
    );
}
