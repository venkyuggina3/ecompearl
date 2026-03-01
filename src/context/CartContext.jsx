import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext();

export function CartProvider({ children }) {
    const [items, setItems] = useState(() => {
        try { return JSON.parse(localStorage.getItem('ap_cart') || '[]'); }
        catch { return []; }
    });

    useEffect(() => {
        localStorage.setItem('ap_cart', JSON.stringify(items));
    }, [items]);

    const addToCart = (product) => {
        setItems(prev => {
            const existing = prev.find(c => c.id === product.id);
            if (existing) return prev.map(c => c.id === product.id ? { ...c, quantity: c.quantity + 1 } : c);
            return [...prev, { ...product, quantity: 1 }];
        });
    };

    const removeFromCart = (id) => setItems(prev => prev.filter(c => c.id !== id));

    const updateQuantity = (id, delta) => {
        setItems(prev => prev.map(c => {
            if (c.id === id) {
                const q = c.quantity + delta;
                return q > 0 ? { ...c, quantity: q } : c;
            }
            return c;
        }));
    };

    const clearCart = () => setItems([]);

    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const tax = Math.round(subtotal * 0.03);
    const deliveryFee = subtotal > 5000 ? 0 : 99;
    const total = subtotal + tax + deliveryFee;
    const count = items.reduce((s, i) => s + i.quantity, 0);

    return (
        <CartContext.Provider value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, subtotal, tax, deliveryFee, total, count }}>
            {children}
        </CartContext.Provider>
    );
}

export const useCart = () => useContext(CartContext);
