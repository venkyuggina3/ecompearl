import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { db } from '../data/mockDb';

const HERO_SLIDES = [
    {
        tag: '✦ Premium',
        title: '1 Gram Gold\nCollection',
        subtitle: 'Luxury without compromise',
        image: 'https://images.pexels.com/photos/10976649/pexels-photo-10976649.jpeg?auto=compress&cs=tinysrgb&w=600',
        category: '1 Gram Gold',
    },
    {
        tag: '✦ Exclusive',
        title: 'Pearl Designer\nSets',
        subtitle: 'Elegance redefined',
        image: 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg?auto=compress&cs=tinysrgb&w=600',
        category: 'Pearls',
    },
    {
        tag: '✦ New Arrival',
        title: 'Fancy Bridal\nCollection',
        subtitle: 'For your special day',
        image: 'https://images.pexels.com/photos/8396667/pexels-photo-8396667.jpeg?auto=compress&cs=tinysrgb&w=600',
        category: 'Fancy Collections',
    },
];

const CATEGORIES = [
    { name: 'Pearls', image: 'https://images.pexels.com/photos/2735970/pexels-photo-2735970.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Designer Sets', image: 'https://images.pexels.com/photos/10151418/pexels-photo-10151418.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: '1 Gram Gold', image: 'https://images.pexels.com/photos/8891667/pexels-photo-8891667.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Fancy Collection', image: 'https://images.pexels.com/photos/1232931/pexels-photo-1232931.jpeg?auto=compress&cs=tinysrgb&w=200' },
];

export default function HomePage() {
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const [currentSlide, setCurrentSlide] = useState(0);

    useEffect(() => {
        db.getProducts().then(p => { setProducts(p); setLoaded(true); });
    }, []);

    // Auto-slide hero carousel
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide(prev => (prev + 1) % HERO_SLIDES.length);
        }, 4000);
        return () => clearInterval(timer);
    }, []);

    const featured = products.filter(p => p.isNew || p.popularity > 60).slice(0, 6);
    const popular = [...products].sort((a, b) => b.popularity - a.popularity).slice(0, 6);

    if (!loaded) return <div className="page-loader"><div className="spinner" /></div>;

    const slide = HERO_SLIDES[currentSlide];

    return (
        <div className="home-page fade-in">
            {/* Hero Carousel */}
            <section className="hero-carousel">
                <div className="hero-slide" key={currentSlide}>
                    <div className="hero-slide-text">
                        <span className="hero-slide-tag">{slide.tag}</span>
                        <h2 className="hero-slide-title">{slide.title}</h2>
                        <p className="hero-slide-subtitle">{slide.subtitle}</p>
                        <button className="hero-slide-btn" onClick={() => navigate(`/categories?cat=${encodeURIComponent(slide.category)}`)}>
                            View Collection ›
                        </button>
                    </div>
                    <div className="hero-slide-image">
                        <img src={slide.image} alt={slide.title} />
                    </div>
                </div>
                <div className="hero-dots">
                    {HERO_SLIDES.map((_, i) => (
                        <button key={i} className={`hero-dot ${i === currentSlide ? 'active' : ''}`}
                            onClick={() => setCurrentSlide(i)} />
                    ))}
                </div>
            </section>

            {/* Browse by Category */}
            <section className="section">
                <div className="section-header">
                    <h2>Browse by Category</h2>
                    <button className="see-all-btn" onClick={() => navigate('/categories')}>See All ›</button>
                </div>
                <div className="category-row">
                    {CATEGORIES.map(cat => (
                        <div key={cat.name} className="category-thumb"
                            onClick={() => navigate(`/categories?cat=${encodeURIComponent(cat.name)}`)}>
                            <div className="category-thumb-img">
                                <img src={cat.image} alt={cat.name} />
                            </div>
                            <span className="category-thumb-name">{cat.name}</span>
                        </div>
                    ))}
                </div>
            </section>

            {/* Promo Banner */}
            <section className="promo-banner-v2">
                <div className="promo-v2-content">
                    <span className="promo-v2-tag">LIMITED TIME OFFER</span>
                    <h3>Up to 40% Off</h3>
                    <p>On all Bridal Sets</p>
                </div>
                <button className="promo-v2-btn" onClick={() => navigate('/categories?cat=Designer+Sets')}>
                    Shop Now
                </button>
            </section>

            {/* Featured */}
            <section className="section">
                <div className="section-header">
                    <h2>✧ Featured</h2>
                    <button className="see-all-btn" onClick={() => navigate('/categories')}>View All ›</button>
                </div>
                <div className="product-grid-2col">
                    {featured.map(p => <ProductCard key={p.id} product={p} />)}
                </div>
            </section>

            {/* Popular */}
            {popular.length > 0 && (
                <section className="section">
                    <div className="section-header">
                        <h2>🔥 Trending Now</h2>
                        <button className="see-all-btn" onClick={() => navigate('/categories')}>View All ›</button>
                    </div>
                    <div className="product-grid-2col">
                        {popular.map(p => <ProductCard key={p.id} product={p} />)}
                    </div>
                </section>
            )}
        </div>
    );
}
