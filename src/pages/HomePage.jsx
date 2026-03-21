import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { useProducts } from '../context/ProductContext';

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
    {
        tag: '🎉 Limited Time Offer',
        title: 'Up to 40% Off\nBridal Sets',
        subtitle: 'Exclusive deals on Designer Sets',
        image: 'https://images.pexels.com/photos/8396667/pexels-photo-8396667.jpeg?auto=compress&cs=tinysrgb&w=600',
        category: 'Designer Sets',
        offerSlide: true,
    },
];


const CATEGORIES = [
    { name: 'Pearl Sets', image: 'https://images.pexels.com/photos/2735970/pexels-photo-2735970.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Coral Sets', image: 'https://images.pexels.com/photos/10983783/pexels-photo-10983783.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Bangles', image: 'https://images.pexels.com/photos/8891667/pexels-photo-8891667.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Necklace', image: 'https://images.pexels.com/photos/10976649/pexels-photo-10976649.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Haram', image: 'https://images.pexels.com/photos/10151418/pexels-photo-10151418.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: '1Gram Gold Plating Beed Sets', image: 'https://images.pexels.com/photos/10976653/pexels-photo-10976653.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Beads Jewellery', image: 'https://images.pexels.com/photos/3266700/pexels-photo-3266700.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Lockets', image: 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Ear Tops', image: 'https://images.pexels.com/photos/12456854/pexels-photo-12456854.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Side Lockets', image: 'https://images.pexels.com/photos/8396667/pexels-photo-8396667.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Finger Rings', image: 'https://images.pexels.com/photos/1232931/pexels-photo-1232931.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Chains', image: 'https://images.pexels.com/photos/1395306/pexels-photo-1395306.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Nallapusalu', image: 'https://images.pexels.com/photos/9428808/pexels-photo-9428808.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Chokkers', image: 'https://images.pexels.com/photos/8891669/pexels-photo-8891669.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Vaddiyanam', image: 'https://images.pexels.com/photos/2849742/pexels-photo-2849742.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Vankiilu', image: 'https://images.pexels.com/photos/1457801/pexels-photo-1457801.jpeg?auto=compress&cs=tinysrgb&w=200' },
    { name: 'Pattilu', image: 'https://images.pexels.com/photos/2697598/pexels-photo-2697598.jpeg?auto=compress&cs=tinysrgb&w=200' },
];

export default function HomePage() {
    const navigate = useNavigate();
    const { products, loading, error, refreshProducts, featuredProducts, popularProducts } = useProducts();
    const [currentSlide, setCurrentSlide] = useState(0);
    const catRowRef = useRef(null);
    const [activeCatPage, setActiveCatPage] = useState(0);
    const ITEMS_PER_PAGE = 4;
    const totalCatPages = Math.ceil(CATEGORIES.length / ITEMS_PER_PAGE);

    // Auto-slide hero carousel
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide(prev => (prev + 1) % HERO_SLIDES.length);
        }, 4000);
        return () => clearInterval(timer);
    }, []);

    // Track category scroll position for pagination dots
    const handleCatScroll = useCallback(() => {
        const el = catRowRef.current;
        if (!el) return;
        const scrollRatio = el.scrollLeft / (el.scrollWidth - el.clientWidth || 1);
        const page = Math.round(scrollRatio * (totalCatPages - 1));
        setActiveCatPage(Math.min(page, totalCatPages - 1));
    }, [totalCatPages]);

    useEffect(() => {
        const el = catRowRef.current;
        if (!el) return;
        el.addEventListener('scroll', handleCatScroll, { passive: true });
        return () => el.removeEventListener('scroll', handleCatScroll);
    }, [handleCatScroll]);

    const scrollCatToPage = (page) => {
        const el = catRowRef.current;
        if (!el) return;
        const scrollTarget = (el.scrollWidth - el.clientWidth) * (page / (totalCatPages - 1));
        el.scrollTo({ left: scrollTarget, behavior: 'smooth' });
    };

    // Error state — Firestore connection failed
    if (error || (!loading && products.length === 0)) {
        return (
            <div className="home-page fade-in">
                <div className="empty-state-lg" style={{ padding: '2rem', textAlign: 'center' }}>
                    <h2 style={{ marginBottom: '0.5rem' }}>⚠️ Unable to Load Products</h2>
                    <p style={{ color: 'var(--text-light)', marginBottom: '1rem', fontSize: '0.9rem' }}>
                        {error || 'No products found in the database.'}
                    </p>
                    <p style={{ color: 'var(--text-lighter)', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
                        If this is your first launch, go to Admin → Dashboard → Seed Database to populate demo products.
                    </p>
                    <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button className="btn-primary-md" onClick={refreshProducts}>🔄 Retry</button>
                    </div>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="home-page fade-in">
                {/* Skeleton Loader Header & Carousel */}
                <section className="hero-carousel skeleton-pulse" style={{ background: '#f0ebe3' }}>
                    <div className="hero-slide" style={{ minHeight: '180px' }} />
                </section>

                {/* Skeleton Browse by Category */}
                <section className="section">
                    <div className="section-header">
                        <div className="skeleton-pulse" style={{ width: '150px', height: '24px', borderRadius: '4px', background: '#f0ebe3' }} />
                        <div className="skeleton-pulse" style={{ width: '60px', height: '20px', borderRadius: '4px', background: '#f0ebe3' }} />
                    </div>
                    <div className="category-row">
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="category-thumb">
                                <div className="category-thumb-img skeleton-pulse" style={{ background: '#f0ebe3' }} />
                                <div className="skeleton-pulse" style={{ width: '50px', height: '10px', marginTop: '0.4rem', borderRadius: '4px', background: '#f0ebe3' }} />
                            </div>
                        ))}
                    </div>
                </section>

                {/* Skeleton Featured Grid */}
                <section className="section">
                    <div className="section-header">
                        <div className="skeleton-pulse" style={{ width: '100px', height: '24px', borderRadius: '4px', background: '#f0ebe3' }} />
                    </div>
                    <div className="product-grid-2col">
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="product-card">
                                <div className="product-card-img-wrap skeleton-pulse" style={{ background: '#f0ebe3' }} />
                                <div className="product-card-body">
                                    <div className="skeleton-pulse" style={{ width: '80%', height: '12px', marginBottom: '0.25rem', borderRadius: '4px', background: '#f0ebe3' }} />
                                    <div className="skeleton-pulse" style={{ width: '60%', height: '12px', marginBottom: '0.5rem', borderRadius: '4px', background: '#f0ebe3' }} />
                                    <div className="skeleton-pulse" style={{ width: '100%', height: '28px', marginTop: 'auto', borderRadius: '4px', background: '#f0ebe3' }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        );
    }

    const slide = HERO_SLIDES[currentSlide];

    return (
        <div className="home-page fade-in">
            {/* Hero Carousel */}
            <section className="hero-carousel">
                <div className={`hero-slide${slide.offerSlide ? ' hero-slide--offer' : ''}`} key={currentSlide}>
                    <div className="hero-slide-text">
                        <span className="hero-slide-tag">{slide.tag}</span>
                        <h2 className="hero-slide-title">{slide.title}</h2>
                        <p className="hero-slide-subtitle">{slide.subtitle}</p>
                        <button className="hero-slide-btn" onClick={() => navigate(`/categories?cat=${encodeURIComponent(slide.category)}`)}>
                            {slide.offerSlide ? 'Shop Now ›' : 'View Collection ›'}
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

            {/* Collections */}
            <section className="section collections-section">
                <div className="section-header">
                    <h2>Collections</h2>
                    <button className="see-all-btn" onClick={() => navigate('/categories')}>See All ›</button>
                </div>
                <div className="category-row" ref={catRowRef}>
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
                <div className="cat-dots">
                    {Array.from({ length: totalCatPages }).map((_, i) => (
                        <button key={i} className={`cat-dot ${i === activeCatPage ? 'active' : ''}`}
                            onClick={() => scrollCatToPage(i)} />
                    ))}
                </div>
            </section>

            {/* Trending Now — moved up, right after Collections */}
            {popularProducts.length > 0 && (
                <section className="section">
                    <div className="section-header">
                        <h2>🔥 Trending Now</h2>
                        <button className="see-all-btn" onClick={() => navigate('/categories')}>View All ›</button>
                    </div>
                    <div className="product-grid-2col">
                        {popularProducts.map(p => <ProductCard key={p.id} product={p} />)}
                    </div>
                </section>
            )}
        </div>
    );
}
