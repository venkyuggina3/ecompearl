import { createContext, useContext, useEffect, useState } from 'react';
import { LOG_SERVICE, logger } from '../utils/logger';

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
            if (existing) {
                logger.info(LOG_SERVICE.CART, 'Cart quantity increased', { productId: product.id, productName: product.name, newQty: existing.quantity + 1 });
                return prev.map(c => c.id === product.id ? { ...c, quantity: c.quantity + 1 } : c);
            }
            logger.info(LOG_SERVICE.CART, 'Item added to cart', { productId: product.id, productName: product.name, price: product.price, category: product.category });
            return [...prev, { ...product, quantity: 1 }];
        });
    };

    const removeFromCart = (id) => {
        const item = items.find(c => c.id === id);
        if (item) logger.info(LOG_SERVICE.CART, 'Item removed from cart', { productId: id, productName: item.name });
        setItems(prev => prev.filter(c => c.id !== id));
    };

    const updateQuantity = (id, delta) => {
        setItems(prev => prev.map(c => {
            if (c.id === id) {
                const q = c.quantity + delta;
                if (q > 0) {
                    logger.debug(LOG_SERVICE.CART, 'Cart item quantity updated', { productId: id, productName: c.name, newQty: q });
                    return { ...c, quantity: q };
                }
                return c;
            }
            return c;
        }));
    };

    const clearCart = () => {
        logger.info(LOG_SERVICE.CART, 'Cart cleared', { itemCount: items.length });
        setItems([]);
    };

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
