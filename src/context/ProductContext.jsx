import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { db } from '../data/mockDb';

const ProductContext = createContext();

export function ProductProvider({ children }) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const loadProducts = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            console.log('[ProductContext] Loading products...');
            const data = await db.getProducts();
            setProducts(data);
            console.log('[ProductContext] ✅ Loaded', data.length, 'products');
        } catch (err) {
            console.error('[ProductContext] ❌ Failed:', err.message);
            setError(err.message || 'Failed to load products');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadProducts();
    }, [loadProducts]);

    const value = {
        products,
        loading,
        error,
        refreshProducts: loadProducts,
        // Helper methods for accessing products
        getProductById: (id) => products.find(p => p.id === id),
        getProductsByCategory: (category) => products.filter(p => p.category === category),
        featuredProducts: products.filter(p => p.isNew || p.popularity > 60).slice(0, 6),
        popularProducts: [...products].sort((a, b) => b.popularity - a.popularity).slice(0, 6),
    };

    return (
        <ProductContext.Provider value={value}>
            {children}
        </ProductContext.Provider>
    );
}

export function useProducts() {
    const context = useContext(ProductContext);
    if (!context) {
        throw new Error('useProducts must be used within a ProductProvider');
    }
    return context;
}
