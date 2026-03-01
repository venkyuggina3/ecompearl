import { useEffect } from 'react';
import { Outlet, Route, Routes } from 'react-router-dom';
import BottomNav from './components/BottomNav';
import Header from './components/Header';
import { db } from './data/mockDb';
import { LOG_SERVICE, logPageLoadPerformance, logger, setupGlobalErrorHandlers } from './utils/logger';

import AdminPage from './pages/AdminPage';
import CartPage from './pages/CartPage';
import CategoriesPage from './pages/CategoriesPage';
import CheckoutPage from './pages/CheckoutPage';
import HomePage from './pages/HomePage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import OrdersPage from './pages/OrdersPage';
import ProductDetailPage from './pages/ProductDetailPage';
import ProfilePage from './pages/ProfilePage';
import WishlistPage from './pages/WishlistPage';

function Layout() {
    return (
        <div className="app-shell">
            <Header />
            <main className="app-main">
                <Outlet />
            </main>
            <BottomNav />
        </div>
    );
}

export default function App() {
    useEffect(() => {
        // Set up global JS error handlers and performance logging
        setupGlobalErrorHandlers();
        logPageLoadPerformance();
        logger.info(LOG_SERVICE.SYSTEM, 'Raja Pearl PWA started', {
            userAgent: navigator.userAgent.slice(0, 120),
            url: window.location.href,
        });

        // Initialize Firebase / seed database
        db.init().catch((err) => {
            logger.error(LOG_SERVICE.SYSTEM, 'DB init failed', { errorMessage: err.message });
        });
    }, []);

    return (
        <Routes>
            <Route element={<Layout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/product/:id" element={<ProductDetailPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/admin" element={<AdminPage />} />
            </Route>
        </Routes>
    );
}
