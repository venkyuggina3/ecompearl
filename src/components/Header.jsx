import { Bell, Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Header() {
    const navigate = useNavigate();
    const { itemCount } = useCart();
    const { isAdmin } = useAuth();
    const [search, setSearch] = useState('');

    const handleSearch = (e) => {
        e.preventDefault();
        if (search.trim()) {
            navigate(`/categories?search=${encodeURIComponent(search)}`);
            setSearch('');
        }
    };

    return (
        <header className="app-header">
            <div className="header-top-row">
                <div className="header-brand" onClick={() => navigate('/')}>
                    <span className="brand-tag">✦ PREMIUM JEWELS</span>
                    <h1 className="logo"><span className="logo-raja">Raja</span> <span className="logo-pearl">Pearl</span></h1>
                </div>
                <button className="header-bell-btn" onClick={() => navigate('/orders')}>
                    <Bell size={20} />
                    {itemCount > 0 && <span className="header-bell-badge">{itemCount}</span>}
                </button>
            </div>
            <form className="header-search-form" onSubmit={handleSearch}>
                <Search size={16} className="header-search-icon" />
                <input
                    type="text"
                    placeholder="Search pearls, gold sets, rings..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="header-search-input"
                />
            </form>
        </header>
    );
}
