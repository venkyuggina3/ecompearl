// ═══════════════════════════════════════════════════════════════
// Raja Pearl — Firebase Firestore Data Layer
// Replaces localStorage mockDb with realtime Firestore
// ═══════════════════════════════════════════════════════════════
import {
    addDoc, collection, deleteDoc, doc, getDoc, getDocs,
    onSnapshot,
    setDoc, updateDoc
} from 'firebase/firestore';
import { firestore } from '../firebase';
import { LOG_SERVICE, logger, startTimer } from '../utils/logger';

const COLLECTIONS = {
    products: 'products',
    orders: 'orders',
    users: 'users',
    meta: 'meta',
};

const SEED_VERSION = 3; // Bump this to force re-seed with new images
const CATEGORIES = ['Pearls', 'Designer Sets', '1 Gram Gold', 'Fancy Collections'];
const ORDER_STATUSES = ['Order Placed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
const ADMIN_EMAILS = ['admin@rajapearl.com', 'manager@rajapearl.com'];

// Reliable product image URLs (Pexels free stock — no auth required)
const IMG = {
    pearl1: 'https://images.pexels.com/photos/1191531/pexels-photo-1191531.jpeg?auto=compress&cs=tinysrgb&w=600',
    pearl2: 'https://images.pexels.com/photos/2735970/pexels-photo-2735970.jpeg?auto=compress&cs=tinysrgb&w=600',
    pearl3: 'https://images.pexels.com/photos/3266700/pexels-photo-3266700.jpeg?auto=compress&cs=tinysrgb&w=600',
    pearl4: 'https://images.pexels.com/photos/10976653/pexels-photo-10976653.jpeg?auto=compress&cs=tinysrgb&w=600',
    pearl5: 'https://images.pexels.com/photos/1395306/pexels-photo-1395306.jpeg?auto=compress&cs=tinysrgb&w=600',
    designer1: 'https://images.pexels.com/photos/8396667/pexels-photo-8396667.jpeg?auto=compress&cs=tinysrgb&w=600',
    designer2: 'https://images.pexels.com/photos/10151418/pexels-photo-10151418.jpeg?auto=compress&cs=tinysrgb&w=600',
    designer3: 'https://images.pexels.com/photos/12456854/pexels-photo-12456854.jpeg?auto=compress&cs=tinysrgb&w=600',
    designer4: 'https://images.pexels.com/photos/9428808/pexels-photo-9428808.jpeg?auto=compress&cs=tinysrgb&w=600',
    designer5: 'https://images.pexels.com/photos/10983783/pexels-photo-10983783.jpeg?auto=compress&cs=tinysrgb&w=600',
    gold1: 'https://images.pexels.com/photos/10976649/pexels-photo-10976649.jpeg?auto=compress&cs=tinysrgb&w=600',
    gold2: 'https://images.pexels.com/photos/8891667/pexels-photo-8891667.jpeg?auto=compress&cs=tinysrgb&w=600',
    gold3: 'https://images.pexels.com/photos/12191837/pexels-photo-12191837.jpeg?auto=compress&cs=tinysrgb&w=600',
    gold4: 'https://images.pexels.com/photos/8891669/pexels-photo-8891669.jpeg?auto=compress&cs=tinysrgb&w=600',
    gold5: 'https://images.pexels.com/photos/10983780/pexels-photo-10983780.jpeg?auto=compress&cs=tinysrgb&w=600',
    fancy1: 'https://images.pexels.com/photos/1232931/pexels-photo-1232931.jpeg?auto=compress&cs=tinysrgb&w=600',
    fancy2: 'https://images.pexels.com/photos/2849742/pexels-photo-2849742.jpeg?auto=compress&cs=tinysrgb&w=600',
    fancy3: 'https://images.pexels.com/photos/3641056/pexels-photo-3641056.jpeg?auto=compress&cs=tinysrgb&w=600',
    fancy4: 'https://images.pexels.com/photos/1457801/pexels-photo-1457801.jpeg?auto=compress&cs=tinysrgb&w=600',
    fancy5: 'https://images.pexels.com/photos/2697598/pexels-photo-2697598.jpeg?auto=compress&cs=tinysrgb&w=600',
};

export const db = {
    CATEGORIES,
    ORDER_STATUSES,

    // ─── Initialize (versioned seed) ────────────────────────
    init: async () => {
        try {
            const timer = startTimer('DB Init');
            const metaRef = doc(firestore, COLLECTIONS.meta, 'seedVersion');
            const metaSnap = await getDoc(metaRef);
            const currentVersion = metaSnap.exists() ? metaSnap.data().version : 0;

            if (currentVersion < SEED_VERSION) {
                logger.info(LOG_SERVICE.SYSTEM, `Seeding products v${SEED_VERSION}`);
                const oldSnap = await getDocs(collection(firestore, COLLECTIONS.products));
                const deletePromises = oldSnap.docs.map(d => deleteDoc(d.ref));
                await Promise.all(deletePromises);
                await db.seedProducts();
                await setDoc(metaRef, { version: SEED_VERSION, updatedAt: Date.now() });
                logger.info(LOG_SERVICE.SYSTEM, 'DB seed complete', { version: SEED_VERSION });
            }
            timer.end(LOG_SERVICE.SYSTEM, { seedVersion: SEED_VERSION });
        } catch (err) {
            logger.error(LOG_SERVICE.SYSTEM, 'Firestore init error', { errorMessage: err.message });
        }
    },

    // ─── Products ───────────────────────────────────────────
    getProducts: async (includeHidden = false) => {
        try {
            const timer = startTimer('getProducts');
            const snap = await getDocs(collection(firestore, COLLECTIONS.products));
            const products = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            timer.end(LOG_SERVICE.PRODUCT, { count: products.length });
            return includeHidden ? products : products.filter(p => !p.hidden);
        } catch (err) {
            logger.error(LOG_SERVICE.PRODUCT, 'getProducts failed', { errorMessage: err.message });
            return [];
        }
    },

    getAllProducts: async () => {
        try {
            const snap = await getDocs(collection(firestore, COLLECTIONS.products));
            return snap.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (err) {
            logger.error(LOG_SERVICE.PRODUCT, 'getAllProducts failed', { errorMessage: err.message });
            return [];
        }
    },

    getProductById: async (id) => {
        try {
            const ref = doc(firestore, COLLECTIONS.products, id);
            const snap = await getDoc(ref);
            if (!snap.exists()) return null;
            const p = { id: snap.id, ...snap.data() };
            return p.hidden ? null : p;
        } catch (err) {
            logger.error(LOG_SERVICE.PRODUCT, 'getProductById failed', { productId: id, errorMessage: err.message });
            return null;
        }
    },

    addProduct: async (product, adminUid) => {
        try {
            const data = {
                ...product,
                hidden: product.hidden || false,
                images: product.images || [],
                discount: product.discount || 0,
                rating: product.rating || 4.5,
                popularity: product.popularity || 50,
                createdAt: Date.now(),
            };
            const ref = await addDoc(collection(firestore, COLLECTIONS.products), data);
            logger.info(LOG_SERVICE.PRODUCT, 'Product added', { productId: ref.id, productName: product.name, category: product.category, price: product.price, adminUid });
            return { id: ref.id, ...data };
        } catch (err) {
            logger.error(LOG_SERVICE.PRODUCT, 'addProduct failed', { productName: product.name, errorMessage: err.message, adminUid });
            throw err;
        }
    },

    updateProduct: async (id, updates, adminUid) => {
        try {
            const ref = doc(firestore, COLLECTIONS.products, id);
            await updateDoc(ref, updates);
            const snap = await getDoc(ref);
            const fieldsChanged = Object.keys(updates);
            logger.info(LOG_SERVICE.PRODUCT, 'Product updated', { productId: id, fieldsChanged, adminUid });
            if (updates.price !== undefined) {
                logger.warn(LOG_SERVICE.PRODUCT, 'Product price changed', { productId: id, newPrice: updates.price, adminUid });
            }
            if (updates.stock !== undefined) {
                logger.info(LOG_SERVICE.PRODUCT, 'Product stock updated', { productId: id, newStock: updates.stock, adminUid });
            }
            return { id: snap.id, ...snap.data() };
        } catch (err) {
            logger.error(LOG_SERVICE.PRODUCT, 'updateProduct failed', { productId: id, errorMessage: err.message, adminUid });
            throw err;
        }
    },

    toggleProductVisibility: async (id, adminUid) => {
        try {
            const ref = doc(firestore, COLLECTIONS.products, id);
            const snap = await getDoc(ref);
            if (snap.exists()) {
                const hidden = !snap.data().hidden;
                await updateDoc(ref, { hidden });
                logger.info(LOG_SERVICE.PRODUCT, `Product ${hidden ? 'hidden' : 'published'}`, { productId: id, productName: snap.data().name, hidden, adminUid });
                return { id: snap.id, ...snap.data(), hidden };
            }
        } catch (err) {
            logger.error(LOG_SERVICE.PRODUCT, 'toggleProductVisibility failed', { productId: id, errorMessage: err.message });
            throw err;
        }
    },

    deleteProduct: async (id, adminUid) => {
        try {
            const ref = doc(firestore, COLLECTIONS.products, id);
            const snap = await getDoc(ref);
            const name = snap.exists() ? snap.data().name : 'unknown';
            await deleteDoc(ref);
            logger.warn(LOG_SERVICE.PRODUCT, 'Product deleted', { productId: id, productName: name, adminUid });
        } catch (err) {
            logger.error(LOG_SERVICE.PRODUCT, 'deleteProduct failed', { productId: id, errorMessage: err.message, adminUid });
            throw err;
        }
    },

    // ─── Realtime Listener ──────────────────────────────────
    onProductsChange: (callback, includeHidden = false) => {
        return onSnapshot(collection(firestore, COLLECTIONS.products), (snap) => {
            const products = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            callback(includeHidden ? products : products.filter(p => !p.hidden));
        });
    },

    // ─── Orders ─────────────────────────────────────────────
    saveOrder: async (orderData) => {
        try {
            const timer = startTimer('saveOrder');
            const estimatedDays = 5 + Math.floor(Math.random() * 3);
            const deliveryDate = new Date();
            deliveryDate.setDate(deliveryDate.getDate() + estimatedDays);
            const orderId = 'ORD-' + Math.random().toString(36).substr(2, 9).toUpperCase();
            const data = {
                ...orderData,
                orderId,
                date: new Date().toISOString(),
                status: 'Order Placed',
                estimatedDelivery: deliveryDate.toISOString(),
                statusHistory: [{ status: 'Order Placed', date: new Date().toISOString() }],
            };
            const ref = await addDoc(collection(firestore, COLLECTIONS.orders), data);
            logger.info(LOG_SERVICE.ORDER, 'Order created', {
                orderId,
                userId: orderData.customer?.uid,
                total: orderData.total,
                itemCount: orderData.items?.length,
                paymentMethod: orderData.paymentMethod,
            });
            // Log payment event
            logger.info(LOG_SERVICE.PAYMENT, `Payment via ${orderData.paymentMethod}`, {
                orderId,
                amount: orderData.total,
                method: orderData.paymentMethod,
                status: 'success',
            });
            timer.end(LOG_SERVICE.ORDER, { orderId });
            return { id: ref.id, ...data };
        } catch (err) {
            logger.error(LOG_SERVICE.ORDER, 'Order creation failed', { errorMessage: err.message, userId: orderData.customer?.uid });
            logger.error(LOG_SERVICE.PAYMENT, 'Payment failed — order not created', { errorMessage: err.message, method: orderData.paymentMethod, amount: orderData.total });
            throw err;
        }
    },

    getOrders: async () => {
        try {
            const snap = await getDocs(collection(firestore, COLLECTIONS.orders));
            return snap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => new Date(b.date) - new Date(a.date));
        } catch (err) {
            logger.error(LOG_SERVICE.ORDER, 'getOrders failed', { errorMessage: err.message });
            return [];
        }
    },

    getOrderByIdOrPhone: async (queryStr) => {
        try {
            const snap = await getDocs(collection(firestore, COLLECTIONS.orders));
            const orders = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            const q = queryStr.trim().toUpperCase();
            return orders.filter(o =>
                (o.orderId || o.id).toUpperCase().includes(q) ||
                (o.customer?.phone && o.customer.phone.includes(queryStr.trim()))
            );
        } catch (err) {
            logger.error(LOG_SERVICE.ORDER, 'getOrderByIdOrPhone failed', { query: queryStr, errorMessage: err.message });
            return [];
        }
    },

    updateOrderStatus: async (id, newStatus, adminUid) => {
        try {
            const ref = doc(firestore, COLLECTIONS.orders, id);
            const snap = await getDoc(ref);
            if (snap.exists()) {
                const prevStatus = snap.data().status;
                const history = snap.data().statusHistory || [];
                history.push({ status: newStatus, date: new Date().toISOString() });
                await updateDoc(ref, { status: newStatus, statusHistory: history });
                logger.info(LOG_SERVICE.ORDER, 'Order status updated', { orderId: snap.data().orderId || id, prevStatus, newStatus, adminUid });
                if (newStatus === 'Cancelled') {
                    logger.warn(LOG_SERVICE.ORDER, 'Order cancelled', { orderId: snap.data().orderId || id, adminUid });
                }
            }
        } catch (err) {
            logger.error(LOG_SERVICE.ORDER, 'updateOrderStatus failed', { orderId: id, newStatus, errorMessage: err.message });
        }
    },

    // ─── Wishlist (localStorage, per device) ────────────────
    getWishlist: async () => {
        return JSON.parse(localStorage.getItem('rp_wishlist') || '[]');
    },

    toggleWishlist: async (productId) => {
        const list = JSON.parse(localStorage.getItem('rp_wishlist') || '[]');
        const idx = list.indexOf(productId);
        if (idx > -1) list.splice(idx, 1);
        else list.push(productId);
        localStorage.setItem('rp_wishlist', JSON.stringify(list));
        return list;
    },

    // ─── Customer Auth ──────────────────────────────────────
    getUser: () => {
        const data = localStorage.getItem('rp_user');
        return data ? JSON.parse(data) : null;
    },

    saveUser: (userData) => {
        localStorage.setItem('rp_user', JSON.stringify(userData));
        return userData;
    },

    logout: () => {
        localStorage.removeItem('rp_user');
    },

    // ─── Admin Auth helpers ─────────────────────────────────
    isAdminEmail: (email) => ADMIN_EMAILS.includes(email?.toLowerCase()),

    getAdminSession: () => {
        const data = localStorage.getItem('rp_admin_session');
        if (!data) return null;
        return JSON.parse(data);
    },

    saveAdminSession: (session) => {
        localStorage.setItem('rp_admin_session', JSON.stringify(session));
    },

    clearAdminSession: () => {
        localStorage.removeItem('rp_admin_session');
    },

    // ─── Admin Reports ──────────────────────────────────────
    getSalesReport: async () => {
        try {
            const orders = await db.getOrders();
            const products = await db.getAllProducts();
            const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
            const lowStockProducts = products.filter(p => p.stock <= 5 && !p.hidden);
            const hiddenCount = products.filter(p => p.hidden).length;
            const outOfStockCount = products.filter(p => p.stock === 0).length;
            const productCount = {};
            orders.forEach(o => {
                (o.items || []).forEach(item => {
                    productCount[item.name] = (productCount[item.name] || 0) + item.quantity;
                });
            });
            const topProducts = Object.entries(productCount)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([name, qty]) => ({ name, qty }));
            return { totalOrders: orders.length, totalRevenue, topProducts, lowStockProducts, hiddenCount, outOfStockCount, totalProducts: products.length };
        } catch (err) {
            console.error('getSalesReport error:', err);
            return { totalOrders: 0, totalRevenue: 0, topProducts: [], lowStockProducts: [], hiddenCount: 0, outOfStockCount: 0, totalProducts: 0 };
        }
    },

    // ─── Seed Demo Products ─────────────────────────────────
    seedProducts: async () => {
        const DEMO_PRODUCTS = [
            // Pearls
            { name: 'Freshwater Pearl Necklace Set', price: 4500, originalPrice: 5500, category: 'Pearls', image: IMG.pearl1, images: [], description: 'Elegant freshwater pearl necklace with matching earrings. Handcrafted with AAA-grade pearls.', stock: 15, rating: 4.8, isNew: true, popularity: 95, hidden: false, discount: 18 },
            { name: 'South Sea Pearl Drop Earrings', price: 2800, originalPrice: 3200, category: 'Pearls', image: IMG.pearl2, images: [], description: 'Stunning south sea pearl drop earrings set in sterling silver.', stock: 22, rating: 4.6, isNew: false, popularity: 88, hidden: false, discount: 13 },
            { name: 'Classic Pearl Bracelet', price: 1500, originalPrice: 1800, category: 'Pearls', image: IMG.pearl3, images: [], description: 'Delicate single-strand pearl bracelet with adjustable clasp.', stock: 30, rating: 4.5, isNew: false, popularity: 75, hidden: false, discount: 17 },
            { name: 'Pearl Choker with Gold Clasp', price: 6200, originalPrice: 7500, category: 'Pearls', image: IMG.pearl4, images: [], description: 'Luxurious multi-strand pearl choker with 18K gold clasp.', stock: 8, rating: 4.9, isNew: true, popularity: 92, hidden: false, discount: 17 },
            { name: 'Pearl Stud Earrings', price: 950, originalPrice: 1200, category: 'Pearls', image: IMG.pearl5, images: [], description: 'Classic 8mm freshwater pearl studs in sterling silver.', stock: 50, rating: 4.7, isNew: false, popularity: 98, hidden: false, discount: 21 },
            // Designer Sets
            { name: 'Royal Kundan Bridal Set', price: 18000, originalPrice: 22000, category: 'Designer Sets', image: IMG.designer1, images: [], description: 'Magnificent kundan bridal set with necklace, earrings, maang tikka and bracelet.', stock: 5, rating: 4.9, isNew: true, popularity: 97, hidden: false, discount: 18 },
            { name: 'Diamond & Pearl Choker Set', price: 12500, originalPrice: 15000, category: 'Designer Sets', image: IMG.designer2, images: [], description: 'Exquisite diamond-studded pearl choker set with chandelier earrings.', stock: 7, rating: 4.8, isNew: false, popularity: 91, hidden: false, discount: 17 },
            { name: 'Meenakari Designer Necklace', price: 8900, originalPrice: 10500, category: 'Designer Sets', image: IMG.designer3, images: [], description: 'Traditional Rajasthani meenakari work on gold-plated base.', stock: 12, rating: 4.6, isNew: false, popularity: 82, hidden: false, discount: 15 },
            { name: 'Victorian Rose Gold Set', price: 15500, originalPrice: 18000, category: 'Designer Sets', image: IMG.designer4, images: [], description: 'Victorian-inspired rose gold plated set with Austrian crystals.', stock: 9, rating: 4.7, isNew: true, popularity: 86, hidden: false, discount: 14 },
            { name: 'Polki Diamond Bridal Set', price: 25000, originalPrice: 30000, category: 'Designer Sets', image: IMG.designer5, images: [], description: 'Breathtaking polki diamond bridal set with uncut diamonds and emerald accents.', stock: 3, rating: 5.0, isNew: true, popularity: 99, hidden: false, discount: 17 },
            // 1 Gram Gold
            { name: 'Temple Gold Plated Necklace', price: 3200, originalPrice: 3800, category: '1 Gram Gold', image: IMG.gold1, images: [], description: '1 gram gold plated temple jewelry necklace with Lakshmi pendant.', stock: 25, rating: 4.5, isNew: false, popularity: 89, hidden: false, discount: 16 },
            { name: 'Gold Plated Bangles (Set of 4)', price: 2200, originalPrice: 2800, category: '1 Gram Gold', image: IMG.gold2, images: [], description: 'Set of 4 intricately designed 1 gram gold plated bangles.', stock: 35, rating: 4.4, isNew: false, popularity: 78, hidden: false, discount: 21 },
            { name: 'Gold Chain with Pendant', price: 1800, originalPrice: 2200, category: '1 Gram Gold', image: IMG.gold3, images: [], description: 'Sleek 1 gram gold plated chain with geometric pendant.', stock: 40, rating: 4.3, isNew: false, popularity: 72, hidden: false, discount: 18 },
            { name: 'Traditional Haram Long Necklace', price: 5500, originalPrice: 6500, category: '1 Gram Gold', image: IMG.gold4, images: [], description: 'Grand temple haram long necklace in 1 gram gold.', stock: 10, rating: 4.8, isNew: true, popularity: 93, hidden: false, discount: 15 },
            { name: 'Gold Plated Jhumka Earrings', price: 1200, originalPrice: 1500, category: '1 Gram Gold', image: IMG.gold5, images: [], description: 'Beautiful 1 gram gold plated jhumka earrings with pearl drops.', stock: 45, rating: 4.6, isNew: false, popularity: 85, hidden: false, discount: 20 },
            // Fancy Collections
            { name: 'Crystal Fusion Statement Necklace', price: 3800, originalPrice: 4500, category: 'Fancy Collections', image: IMG.fancy1, images: [], description: 'Bold crystal fusion necklace blending modern and traditional craftsmanship.', stock: 18, rating: 4.5, isNew: true, popularity: 80, hidden: false, discount: 16 },
            { name: 'Bohemian Beaded Layered Set', price: 2500, originalPrice: 3000, category: 'Fancy Collections', image: IMG.fancy2, images: [], description: 'Free-spirited bohemian layered necklace with colorful beads.', stock: 20, rating: 4.3, isNew: false, popularity: 70, hidden: false, discount: 17 },
            { name: 'Oxidized Silver Tribal Set', price: 1800, originalPrice: 2200, category: 'Fancy Collections', image: IMG.fancy3, images: [], description: 'Handcrafted oxidized silver tribal jewelry set with earrings.', stock: 28, rating: 4.4, isNew: false, popularity: 76, hidden: false, discount: 18 },
            { name: 'AD Stone Cocktail Ring Set', price: 1600, originalPrice: 2000, category: 'Fancy Collections', image: IMG.fancy4, images: [], description: 'Set of 3 adjustable American Diamond cocktail rings.', stock: 33, rating: 4.2, isNew: true, popularity: 68, hidden: false, discount: 20 },
            { name: 'Emerald Fantasy Maang Tikka', price: 2100, originalPrice: 2600, category: 'Fancy Collections', image: IMG.fancy5, images: [], description: 'Stunning emerald-green stone maang tikka with side chains.', stock: 14, rating: 4.7, isNew: true, popularity: 84, hidden: false, discount: 19 },
        ];

        for (const product of DEMO_PRODUCTS) {
            await addDoc(collection(firestore, COLLECTIONS.products), { ...product, createdAt: Date.now() });
        }
        console.log('✅ Seeded', DEMO_PRODUCTS.length, 'products to Firestore');
    },
};
