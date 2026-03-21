// ═══════════════════════════════════════════════════════════════
// Raja Pearl — Firebase Data Layer
// Uses Firestore for products (fallback to local) and
// Realtime Database for orders (centralized across devices)
// ═══════════════════════════════════════════════════════════════
import { get, push, ref, set, update } from 'firebase/database';
import { rtdb } from '../firebase';
import { LOG_SERVICE, logger, startTimer } from '../utils/logger';

const COLLECTIONS = {
    products: 'products',
    orders: 'orders',
    users: 'users',
    meta: 'meta',
};

const SEED_VERSION = 3; // Bump this to force re-seed with new images
const CATEGORIES = [
    'Pearl Sets', 'Coral Sets', 'Bangles', 'Necklace', 'Haram',
    '1Gram Gold Plating Beed Sets', 'Beads Jewellery', 'Lockets',
    'Ear Tops', 'Side Lockets', 'Finger Rings', 'Chains',
    'Nallapusalu', 'Chokkers', 'Vaddiyanam', 'Vankiilu', 'Pattilu',
];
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
// ─── Firestore connectivity cache ────────────────────────
// After the first failed connection, skip Firestore for 60s
// to avoid wasting 10s per call on timeouts
let _firestoreAvailable = true;
let _firestoreLastCheck = 0;
const FIRESTORE_RETRY_MS = 60000; // retry Firestore every 60s

function shouldTryFirestore() {
    if (_firestoreAvailable) return true;
    if (Date.now() - _firestoreLastCheck > FIRESTORE_RETRY_MS) {
        console.log('[DB] ⏰ Retrying Firestore (60s cooldown expired)');
        _firestoreAvailable = true;
        return true;
    }
    return false;
}

function markFirestoreDown() {
    _firestoreAvailable = false;
    _firestoreLastCheck = Date.now();
    console.log('[DB] 🔴 Firestore marked unavailable for 60s');
}

// Timeout helper — rejects after given ms
function withTimeout(promise, ms, label) {
    return Promise.race([
        promise,
        new Promise((_, reject) =>
            setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
        ),
    ]);
}

export const db = {
    CATEGORIES,
    ORDER_STATUSES,

    // ─── Initialize (versioned seed via RTDB) ──────────────────
    init: async () => {
        try {
            const timer = startTimer('DB Init');
            console.log('[DB] Starting init — checking seed version in RTDB...');
            const metaSnap = await get(ref(rtdb, 'meta/seedVersion'));
            const currentVersion = metaSnap.exists() ? metaSnap.val().version : 0;
            console.log('[DB] Current seed version:', currentVersion, 'Required:', SEED_VERSION);

            if (currentVersion < SEED_VERSION) {
                logger.info(LOG_SERVICE.SYSTEM, `Seeding products v${SEED_VERSION}`);
                console.log('[DB] Seeding products to RTDB...');
                // Clear existing products in RTDB
                await set(ref(rtdb, 'products'), null);
                await db.seedProducts();
                await set(ref(rtdb, 'meta/seedVersion'), { version: SEED_VERSION, updatedAt: Date.now() });
                logger.info(LOG_SERVICE.SYSTEM, 'DB seed complete', { version: SEED_VERSION });
                console.log('[DB] ✅ Seed complete!');
            }
            timer.end(LOG_SERVICE.SYSTEM, { seedVersion: SEED_VERSION });
        } catch (err) {
            console.error('[DB] ❌ Init failed:', err.message);
            logger.error(LOG_SERVICE.SYSTEM, 'RTDB init error', { errorMessage: err.message });
        }
    },

    // ─── Force Seed (for Admin panel button) ─────────────────
    forceSeed: async () => {
        try {
            console.log('[DB] Force seeding products to RTDB...');
            await set(ref(rtdb, 'products'), null);
            await db.seedProducts();
            await set(ref(rtdb, 'meta/seedVersion'), { version: SEED_VERSION, updatedAt: Date.now() });
            console.log('[DB] ✅ Force seed complete!');
            return { success: true, message: `Seeded 20 products successfully!` };
        } catch (err) {
            console.error('[DB] ❌ Force seed failed:', err.message);
            return { success: false, message: err.message };
        }
    },

    // ─── Products — uses RTDB for cross-device sync ──────────
    getProducts: async (includeHidden = false) => {
        try {
            const timer = startTimer('getProducts');
            console.log('[DB] Fetching products from RTDB...');
            const snap = await get(ref(rtdb, 'products'));
            if (snap.exists()) {
                const data = snap.val();
                const products = Object.keys(data).map(id => ({ id, ...data[id] }));
                console.log('[DB] ✅ Got', products.length, 'products from RTDB');
                timer.end(LOG_SERVICE.PRODUCT, { count: products.length });
                return includeHidden ? products : products.filter(p => !p.hidden);
            }
            console.log('[DB] No products in RTDB, returning demos');
            return db._getDemoProducts();
        } catch (err) {
            console.warn('[DB] ⚠️ RTDB unavailable for products:', err.message);
            return db._getDemoProducts();
        }
    },

    // ─── Local demo product data (used as fallback) ─────────
    _getDemoProducts: () => {
        const demos = [
            // Pearls
            { id: 'demo-1', name: 'Freshwater Pearl Necklace Set', price: 4500, originalPrice: 5500, category: 'Pearls', image: IMG.pearl1, images: [], description: 'Elegant freshwater pearl necklace with matching earrings. Handcrafted with AAA-grade pearls.', stock: 15, rating: 4.8, isNew: true, popularity: 95, hidden: false, discount: 18 },
            { id: 'demo-2', name: 'South Sea Pearl Drop Earrings', price: 2800, originalPrice: 3200, category: 'Pearls', image: IMG.pearl2, images: [], description: 'Stunning south sea pearl drop earrings set in sterling silver.', stock: 22, rating: 4.6, isNew: false, popularity: 88, hidden: false, discount: 13 },
            { id: 'demo-3', name: 'Classic Pearl Bracelet', price: 1500, originalPrice: 1800, category: 'Pearls', image: IMG.pearl3, images: [], description: 'Delicate single-strand pearl bracelet with adjustable clasp.', stock: 30, rating: 4.5, isNew: false, popularity: 75, hidden: false, discount: 17 },
            { id: 'demo-4', name: 'Pearl Choker with Gold Clasp', price: 6200, originalPrice: 7500, category: 'Pearls', image: IMG.pearl4, images: [], description: 'Luxurious multi-strand pearl choker with 18K gold clasp.', stock: 8, rating: 4.9, isNew: true, popularity: 92, hidden: false, discount: 17 },
            { id: 'demo-5', name: 'Pearl Stud Earrings', price: 950, originalPrice: 1200, category: 'Pearls', image: IMG.pearl5, images: [], description: 'Classic 8mm freshwater pearl studs in sterling silver.', stock: 50, rating: 4.7, isNew: false, popularity: 98, hidden: false, discount: 21 },
            // Designer Sets
            { id: 'demo-6', name: 'Royal Kundan Bridal Set', price: 18000, originalPrice: 22000, category: 'Designer Sets', image: IMG.designer1, images: [], description: 'Magnificent kundan bridal set with necklace, earrings, maang tikka and bracelet.', stock: 5, rating: 4.9, isNew: true, popularity: 97, hidden: false, discount: 18 },
            { id: 'demo-7', name: 'Diamond & Pearl Choker Set', price: 12500, originalPrice: 15000, category: 'Designer Sets', image: IMG.designer2, images: [], description: 'Exquisite diamond-studded pearl choker set with chandelier earrings.', stock: 7, rating: 4.8, isNew: false, popularity: 91, hidden: false, discount: 17 },
            { id: 'demo-8', name: 'Meenakari Designer Necklace', price: 8900, originalPrice: 10500, category: 'Designer Sets', image: IMG.designer3, images: [], description: 'Traditional Rajasthani meenakari work on gold-plated base.', stock: 12, rating: 4.6, isNew: false, popularity: 82, hidden: false, discount: 15 },
            { id: 'demo-9', name: 'Victorian Rose Gold Set', price: 15500, originalPrice: 18000, category: 'Designer Sets', image: IMG.designer4, images: [], description: 'Victorian-inspired rose gold plated set with Austrian crystals.', stock: 9, rating: 4.7, isNew: true, popularity: 86, hidden: false, discount: 14 },
            { id: 'demo-10', name: 'Polki Diamond Bridal Set', price: 25000, originalPrice: 30000, category: 'Designer Sets', image: IMG.designer5, images: [], description: 'Breathtaking polki diamond bridal set with uncut diamonds and emerald accents.', stock: 3, rating: 5.0, isNew: true, popularity: 99, hidden: false, discount: 17 },
            // 1 Gram Gold
            { id: 'demo-11', name: 'Temple Gold Plated Necklace', price: 3200, originalPrice: 3800, category: '1 Gram Gold', image: IMG.gold1, images: [], description: '1 gram gold plated temple jewelry necklace with Lakshmi pendant.', stock: 25, rating: 4.5, isNew: false, popularity: 89, hidden: false, discount: 16 },
            { id: 'demo-12', name: 'Gold Plated Bangles (Set of 4)', price: 2200, originalPrice: 2800, category: '1 Gram Gold', image: IMG.gold2, images: [], description: 'Set of 4 intricately designed 1 gram gold plated bangles.', stock: 35, rating: 4.4, isNew: false, popularity: 78, hidden: false, discount: 21 },
            { id: 'demo-13', name: 'Gold Chain with Pendant', price: 1800, originalPrice: 2200, category: '1 Gram Gold', image: IMG.gold3, images: [], description: 'Sleek 1 gram gold plated chain with geometric pendant.', stock: 40, rating: 4.3, isNew: false, popularity: 72, hidden: false, discount: 18 },
            { id: 'demo-14', name: 'Traditional Haram Long Necklace', price: 5500, originalPrice: 6500, category: '1 Gram Gold', image: IMG.gold4, images: [], description: 'Grand temple haram long necklace in 1 gram gold.', stock: 10, rating: 4.8, isNew: true, popularity: 93, hidden: false, discount: 15 },
            { id: 'demo-15', name: 'Gold Plated Jhumka Earrings', price: 1200, originalPrice: 1500, category: '1 Gram Gold', image: IMG.gold5, images: [], description: 'Beautiful 1 gram gold plated jhumka earrings with pearl drops.', stock: 45, rating: 4.6, isNew: false, popularity: 85, hidden: false, discount: 20 },
            // Fancy Collections
            { id: 'demo-16', name: 'Crystal Fusion Statement Necklace', price: 3800, originalPrice: 4500, category: 'Fancy Collections', image: IMG.fancy1, images: [], description: 'Bold crystal fusion necklace blending modern and traditional craftsmanship.', stock: 18, rating: 4.5, isNew: true, popularity: 80, hidden: false, discount: 16 },
            { id: 'demo-17', name: 'Bohemian Beaded Layered Set', price: 2500, originalPrice: 3000, category: 'Fancy Collections', image: IMG.fancy2, images: [], description: 'Free-spirited bohemian layered necklace with colorful beads.', stock: 20, rating: 4.3, isNew: false, popularity: 70, hidden: false, discount: 17 },
            { id: 'demo-18', name: 'Oxidized Silver Tribal Set', price: 1800, originalPrice: 2200, category: 'Fancy Collections', image: IMG.fancy3, images: [], description: 'Handcrafted oxidized silver tribal jewelry set with earrings.', stock: 28, rating: 4.4, isNew: false, popularity: 76, hidden: false, discount: 18 },
            { id: 'demo-19', name: 'AD Stone Cocktail Ring Set', price: 1600, originalPrice: 2000, category: 'Fancy Collections', image: IMG.fancy4, images: [], description: 'Set of 3 adjustable American Diamond cocktail rings.', stock: 33, rating: 4.2, isNew: true, popularity: 68, hidden: false, discount: 20 },
            { id: 'demo-20', name: 'Emerald Fantasy Maang Tikka', price: 2100, originalPrice: 2600, category: 'Fancy Collections', image: IMG.fancy5, images: [], description: 'Stunning emerald-green stone maang tikka with side chains.', stock: 14, rating: 4.7, isNew: true, popularity: 84, hidden: false, discount: 19 },
        ];
        return demos;
    },

    getAllProducts: async () => {
        try {
            const snap = await get(ref(rtdb, 'products'));
            if (snap.exists()) {
                const data = snap.val();
                return Object.keys(data).map(id => ({ id, ...data[id] }));
            }
            return db._getDemoProducts();
        } catch (err) {
            console.warn('[DB] ⚠️ RTDB unavailable for getAllProducts:', err.message);
            return db._getDemoProducts();
        }
    },

    getProductById: async (id) => {
        try {
            const snap = await get(ref(rtdb, `products/${id}`));
            if (snap.exists()) {
                const p = { id, ...snap.val() };
                return p.hidden ? null : p;
            }
            // Fallback: check demo products
            const demo = db._getDemoProducts().find(p => p.id === id);
            return demo || null;
        } catch (err) {
            const demo = db._getDemoProducts().find(p => p.id === id);
            return demo || null;
        }
    },

    addProduct: async (product, adminUid) => {
        const data = {
            ...product,
            hidden: product.hidden || false,
            images: product.images || [],
            discount: product.discount || 0,
            rating: product.rating || 4.5,
            popularity: product.popularity || 50,
            createdAt: Date.now(),
        };
        try {
            const newRef = push(ref(rtdb, 'products'));
            await set(newRef, data);
            console.log('[DB] ✅ Product added to RTDB:', newRef.key);
            return { id: newRef.key, ...data };
        } catch (err) {
            console.error('[DB] ❌ Failed to add product to RTDB:', err.message);
            throw err;
        }
    },

    updateProduct: async (id, updates, adminUid) => {
        try {
            await update(ref(rtdb, `products/${id}`), updates);
            const snap = await get(ref(rtdb, `products/${id}`));
            console.log('[DB] ✅ Product updated in RTDB:', id);
            return { id, ...snap.val() };
        } catch (err) {
            console.error('[DB] ❌ Failed to update product in RTDB:', err.message);
            throw err;
        }
    },

    toggleProductVisibility: async (id, adminUid) => {
        try {
            const snap = await get(ref(rtdb, `products/${id}`));
            if (snap.exists()) {
                const hidden = !snap.val().hidden;
                await update(ref(rtdb, `products/${id}`), { hidden });
                console.log('[DB] ✅ Product visibility toggled in RTDB:', id, '→', hidden ? 'hidden' : 'visible');
                return { id, ...snap.val(), hidden };
            }
            return null;
        } catch (err) {
            console.error('[DB] ❌ Failed to toggle visibility in RTDB:', err.message);
            return null;
        }
    },

    deleteProduct: async (id, adminUid) => {
        try {
            await set(ref(rtdb, `products/${id}`), null);
            console.log('[DB] ✅ Product deleted from RTDB:', id);
        } catch (err) {
            console.error('[DB] ❌ Failed to delete product from RTDB:', err.message);
        }
    },

    // ─── Realtime Listener (RTDB) ────────────────────────────
    onProductsChange: (callback, includeHidden = false) => {
        const productsRef = ref(rtdb, 'products');
        return onValue(productsRef, (snap) => {
            if (snap.exists()) {
                const data = snap.val();
                const products = Object.keys(data).map(id => ({ id, ...data[id] }));
                callback(includeHidden ? products : products.filter(p => !p.hidden));
            } else {
                callback([]);
            }
        });
    },

    // ─── Orders — uses Realtime Database for centralized storage ─
    // RTDB stores orders at /orders/{id} so ALL devices see them
    saveOrder: async (orderData) => {
        // Generate a numerical order ID: timestamp-based 10-digit number
        const now = Date.now();
        const numericId = now.toString().slice(-10);
        const orderId = numericId;
        const data = {
            ...orderData,
            orderId,
            date: new Date().toISOString(),
            status: 'Order Placed',
            estimatedDelivery: null,
            statusHistory: [{ status: 'Order Placed', date: new Date().toISOString() }],
        };
        // Also save to localStorage as a backup
        const saveLocally = (id) => {
            const localOrders = JSON.parse(localStorage.getItem('rp_local_orders') || '[]');
            localOrders.push({ id, ...data });
            localStorage.setItem('rp_local_orders', JSON.stringify(localOrders));
        };
        try {
            // Try RTDB first (centralized, cross-device)
            const orderRef = push(ref(rtdb, 'orders'));
            await set(orderRef, data);
            const id = orderRef.key;
            saveLocally(id); // backup
            console.log('[DB] ✅ Order saved to RTDB:', orderId, '| key:', id);
            return { id, ...data };
        } catch (err) {
            console.warn('[DB] ⚠️ RTDB unavailable, saving order locally only:', err.message);
            const id = 'local-order-' + Date.now();
            saveLocally(id);
            return { id, ...data };
        }
    },

    getOrders: async () => {
        const localOrders = JSON.parse(localStorage.getItem('rp_local_orders') || '[]');
        try {
            // Try RTDB — returns ALL orders from ALL customers (admin use only)
            const snap = await get(ref(rtdb, 'orders'));
            if (snap.exists()) {
                const ordersObj = snap.val();
                const rtdbOrders = Object.entries(ordersObj).map(([id, data]) => ({ id, ...data }));
                console.log('[DB] ✅ Got', rtdbOrders.length, 'orders from RTDB');
                // Sync RTDB orders to localStorage for offline access
                localStorage.setItem('rp_local_orders', JSON.stringify(rtdbOrders));
                return rtdbOrders.sort((a, b) => new Date(b.date) - new Date(a.date));
            }
            console.log('[DB] RTDB has no orders, returning local');
            return localOrders.sort((a, b) => new Date(b.date) - new Date(a.date));
        } catch (err) {
            console.warn('[DB] ⚠️ RTDB unavailable, returning local orders:', err.message);
            return localOrders.sort((a, b) => new Date(b.date) - new Date(a.date));
        }
    },

    // ─── Get orders for a specific customer by phone ─────────
    getUserOrders: async (phone) => {
        if (!phone) return [];
        const normalizedPhone = phone.replace(/^\+91/, '').trim();
        const localOrders = JSON.parse(localStorage.getItem('rp_local_orders') || '[]');
        try {
            const snap = await get(ref(rtdb, 'orders'));
            if (snap.exists()) {
                const ordersObj = snap.val();
                const allOrders = Object.entries(ordersObj).map(([id, data]) => ({ id, ...data }));
                // Sync to localStorage
                localStorage.setItem('rp_local_orders', JSON.stringify(allOrders));
                const userOrders = allOrders.filter(o => {
                    const p = (o.customer?.phone || '').replace(/^\+91/, '').trim();
                    return p === normalizedPhone;
                });
                console.log('[DB] ✅ Got', userOrders.length, 'orders for phone:', normalizedPhone);
                return userOrders.sort((a, b) => new Date(b.date) - new Date(a.date));
            }
            // Fallback: filter local orders
            return localOrders
                .filter(o => {
                    const p = (o.customer?.phone || '').replace(/^\+91/, '').trim();
                    return p === normalizedPhone;
                })
                .sort((a, b) => new Date(b.date) - new Date(a.date));
        } catch (err) {
            console.warn('[DB] ⚠️ RTDB unavailable, filtering local orders by phone:', err.message);
            return localOrders
                .filter(o => {
                    const p = (o.customer?.phone || '').replace(/^\+91/, '').trim();
                    return p === normalizedPhone;
                })
                .sort((a, b) => new Date(b.date) - new Date(a.date));
        }
    },

    getOrderByIdOrPhone: async (queryStr, userPhone = null) => {
        try {
            // If userPhone is provided, search only within that user's orders
            const sourceOrders = userPhone
                ? await db.getUserOrders(userPhone)
                : await db.getOrders();
            const q = queryStr.trim().toUpperCase();
            return sourceOrders.filter(o =>
                (o.orderId || o.id).toUpperCase().includes(q) ||
                (o.customer?.phone && o.customer.phone.includes(queryStr.trim()))
            );
        } catch (err) {
            return [];
        }
    },

    updateOrderStatus: async (id, newStatus, adminUid) => {
        try {
            // Try RTDB
            const orderRef = ref(rtdb, `orders/${id}`);
            const snap = await get(orderRef);
            if (snap.exists()) {
                const orderData = snap.val();
                const history = orderData.statusHistory || [];
                history.push({ status: newStatus, date: new Date().toISOString() });
                await update(orderRef, { status: newStatus, statusHistory: history });
                console.log('[DB] ✅ Order status updated in RTDB:', id, '->', newStatus);
                return;
            }
        } catch (err) {
            console.warn('[DB] ⚠️ RTDB unavailable for status update:', err.message);
        }
        // Fallback: update in localStorage
        const localOrders = JSON.parse(localStorage.getItem('rp_local_orders') || '[]');
        const idx = localOrders.findIndex(o => o.id === id);
        if (idx > -1) {
            const history = localOrders[idx].statusHistory || [];
            history.push({ status: newStatus, date: new Date().toISOString() });
            localOrders[idx].status = newStatus;
            localOrders[idx].statusHistory = history;
            localStorage.setItem('rp_local_orders', JSON.stringify(localOrders));
        }
    },

    // Update delivery date (admin only)
    updateDeliveryDate: async (id, deliveryDate) => {
        try {
            const orderRef = ref(rtdb, `orders/${id}`);
            const snap = await get(orderRef);
            if (snap.exists()) {
                await update(orderRef, { estimatedDelivery: deliveryDate });
                console.log('[DB] ✅ Delivery date updated in RTDB:', id, '->', deliveryDate);
                return;
            }
        } catch (err) {
            console.warn('[DB] ⚠️ RTDB unavailable for delivery date update:', err.message);
        }
        // Fallback: update in localStorage
        const localOrders = JSON.parse(localStorage.getItem('rp_local_orders') || '[]');
        const idx = localOrders.findIndex(o => o.id === id);
        if (idx > -1) {
            localOrders[idx].estimatedDelivery = deliveryDate;
            localStorage.setItem('rp_local_orders', JSON.stringify(localOrders));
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
            const newRef = push(ref(rtdb, 'products'));
            await set(newRef, { ...product, createdAt: Date.now() });
        }
        console.log('✅ Seeded', DEMO_PRODUCTS.length, 'products to RTDB');
    },
};
