import { Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useProducts } from '../context/ProductContext';

const CATS = ['All', 'Pearls', 'Designer Sets', '1 Gram Gold', 'Fancy Collections'];
const SORT_OPTIONS = [
    { value: 'popular', label: 'Most Popular' },
    { value: 'price-low', label: 'Price: Low → High' },
    { value: 'price-high', label: 'Price: High → Low' },
    { value: 'newest', label: 'Newest First' },
];

export default function CategoriesPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const { products, loading } = useProducts();
    const [search, setSearch] = useState(searchParams.get('search') || '');
    const [category, setCategory] = useState(searchParams.get('cat') || 'All');
    const [sort, setSort] = useState('popular');
    const [priceRange, setPriceRange] = useState([0, 30000]);
    const [showFilters, setShowFilters] = useState(false);

    useEffect(() => {
        const cat = searchParams.get('cat');
        const s = searchParams.get('search');
        if (cat) setCategory(cat);
        if (s) setSearch(s);
    }, [searchParams]);

    let filtered = products.filter(p =>
        (category === 'All' || p.category === category) &&
        p.name.toLowerCase().includes(search.toLowerCase()) &&
        p.price >= priceRange[0] && p.price <= priceRange[1]
    );

    // Sort
    if (sort === 'popular') filtered.sort((a, b) => b.popularity - a.popularity);
    else if (sort === 'price-low') filtered.sort((a, b) => a.price - b.price);
    else if (sort === 'price-high') filtered.sort((a, b) => b.price - a.price);
    else if (sort === 'newest') filtered.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
    if (loading) return <div className="page-loader"><div className="spinner" /></div>;

    return (
        <div className="categories-page fade-in">
            <h1 className="page-title">Our Collection</h1>

            {/* Search bar */}
            <div className="search-wrap">
                <Search size={18} className="search-icon" />
                <input
                    type="text"
                    className="search-input"
                    placeholder="Search by name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <button className="filter-toggle-btn" onClick={() => setShowFilters(!showFilters)}>
                    <SlidersHorizontal size={18} />
                </button>
            </div>

            {/* Category pills */}
            <div className="cat-pills">
                {CATS.map(c => (
                    <button key={c}
                        className={`cat-pill ${category === c ? 'active' : ''}`}
                        onClick={() => setCategory(c)}>
                        {c}
                    </button>
                ))}
            </div>

            {/* Sort & Filters */}
            {showFilters && (
                <div className="filters-panel slide-down">
                    <div className="filter-row">
                        <label>Sort by:</label>
                        <select value={sort} onChange={e => setSort(e.target.value)}>
                            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                    </div>
                    <div className="filter-row">
                        <label>Price: ₹{priceRange[0].toLocaleString()} – ₹{priceRange[1].toLocaleString()}</label>
                        <input type="range" min="0" max="30000" step="500" value={priceRange[1]}
                            onChange={e => setPriceRange([priceRange[0], +e.target.value])} />
                    </div>
                </div>
            )}

            {/* Product grid */}
            <div className="product-grid">
                {filtered.map(p => <ProductCard key={p.id} product={p} />)}
                {filtered.length === 0 && (
                    <div className="empty-state">
                        <p>No products found matching your criteria.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
