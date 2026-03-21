import { ArrowLeft, Bell, ChevronRight, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

// ─── Menu Categories & Subcategories ────────────────────────
const MENU_DATA = [
    { label: 'HOME', path: '/' },
    {
        label: "MEN'S COLLECTIONS", expandable: true,
        children: [
            { label: 'Chains', category: 'Chains' },
            { label: 'Rings', category: 'Rings' },
            { label: 'Bracelets', category: 'Bracelets' },
            { label: 'Lockets', category: 'Lockets' },
            { label: '1 Gram Gold', category: '1 Gram Gold' },
        ],
    },
    {
        label: "WOMEN'S COLLECTIONS", expandable: true,
        children: [
            { label: 'Chains', category: 'Chains' },
            { label: 'Rings', category: 'Rings' },
            { label: 'Earrings', category: 'Earrings' },
            { label: 'Bracelets', category: 'Bracelets' },
            { label: 'Bangles', category: 'Bangles' },
            { label: 'Harams', category: 'Harams' },
            { label: 'Necklaces', category: 'Necklaces' },
            { label: 'Lockets', category: 'Lockets' },
        ],
    },
    { label: 'DESIGNER SETS', path: '/categories?cat=Designer Sets' },
    { label: 'PEARLS', path: '/categories?cat=Pearls' },
    { label: '92.5 SILVER JEWELLERY', path: '/categories?cat=Silver' },
    { label: 'FANCY COLLECTIONS', path: '/categories?cat=Fancy Collections' },
    { label: 'CONTACT US', path: '/contact' },
];

export default function Header() {
    const navigate = useNavigate();
    const { itemCount } = useCart();
    const { isAdmin } = useAuth();
    const [search, setSearch] = useState('');
    const [menuOpen, setMenuOpen] = useState(false);
    const [expandedCategory, setExpandedCategory] = useState(null);

    const handleSearch = (e) => {
        e.preventDefault();
        if (search.trim()) {
            navigate(`/categories?search=${encodeURIComponent(search)}`);
            setSearch('');
        }
    };

    const handleMenuItemClick = (item) => {
        if (item.expandable) {
            setExpandedCategory(item.label);
        } else if (item.path) {
            navigate(item.path);
            closeMenu();
        }
    };

    const handleSubcategoryClick = (child) => {
        navigate(`/categories?cat=${encodeURIComponent(child.category)}`);
        closeMenu();
    };

    const closeMenu = () => {
        setMenuOpen(false);
        setExpandedCategory(null);
    };

    return (
        <>
            <header className="app-header">
                <div className="header-top-row">
                    {/* Hamburger Menu Button */}
                    <button className="header-hamburger-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">
                        <Menu size={28} strokeWidth={2.5} />
                    </button>

                    <div className="header-brand" onClick={() => navigate('/')}>
                        <img src="/logo.png" alt="Raja Pearls" className="header-logo-img" />
                        <h1 className="logo"><span className="logo-raja">Raja</span> <span className="logo-pearl">Pearls</span></h1>
                    </div>

                    <div className="header-right-icons">
                        <button className="header-icon-btn" onClick={() => navigate('/categories')} aria-label="Search">
                            <Search size={20} />
                        </button>
                        <button className="header-icon-btn" onClick={() => navigate('/cart')} aria-label="Cart">
                            <ShoppingBag size={20} />
                            {itemCount > 0 && <span className="header-icon-badge">{itemCount}</span>}
                        </button>
                        <button className="header-icon-btn" onClick={() => navigate('/orders')} aria-label="Orders">
                            <Bell size={20} />
                        </button>
                    </div>
                </div>

            </header>

            {/* ═══ Slide-Out Menu Drawer ═══ */}
            <div className={`menu-overlay ${menuOpen ? 'menu-overlay--open' : ''}`} onClick={closeMenu} />
            <nav className={`menu-drawer ${menuOpen ? 'menu-drawer--open' : ''}`}>
                {/* Drawer Header */}
                <div className="menu-drawer-header">
                    <button className="menu-close-btn" onClick={closeMenu} aria-label="Close menu">
                        <X size={22} />
                    </button>
                    <div className="menu-brand" onClick={() => { navigate('/'); closeMenu(); }}>
                        <img src="/logo.png" alt="Raja Pearls" className="drawer-logo-img" />
                        <h2 className="logo"><span className="logo-raja">Raja</span> <span className="logo-pearl">Pearls</span></h2>
                    </div>
                    <div className="menu-header-icons">
                        <button className="header-icon-btn" onClick={() => { navigate('/categories'); closeMenu(); }} aria-label="Search">
                            <Search size={20} />
                        </button>
                        <button className="header-icon-btn" onClick={() => { navigate('/cart'); closeMenu(); }} aria-label="Cart">
                            <ShoppingBag size={20} />
                            {itemCount > 0 && <span className="header-icon-badge">{itemCount}</span>}
                        </button>
                    </div>
                </div>

                {/* Main menu items (or subcategory view) */}
                <div className="menu-drawer-body">
                    {expandedCategory ? (
                        /* ─── Subcategory View ─── */
                        <>
                            <button className="menu-back-btn" onClick={() => setExpandedCategory(null)}>
                                <ArrowLeft size={16} />
                                <span>{expandedCategory}</span>
                            </button>
                            <ul className="menu-list">
                                {MENU_DATA.find(m => m.label === expandedCategory)?.children.map((child, idx) => (
                                    <li key={idx} className="menu-item" onClick={() => handleSubcategoryClick(child)}>
                                        <span className="menu-item-label">{child.label.toUpperCase()}</span>
                                    </li>
                                ))}
                            </ul>
                        </>
                    ) : (
                        /* ─── Main Category View ─── */
                        <ul className="menu-list">
                            {MENU_DATA.map((item, idx) => (
                                <li key={idx} className="menu-item" onClick={() => handleMenuItemClick(item)}>
                                    <span className="menu-item-label">{item.label}</span>
                                    {item.expandable && <ChevronRight size={18} className="menu-arrow" />}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </nav>
        </>
    );
}
