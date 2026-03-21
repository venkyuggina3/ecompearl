import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import BottomNav from './components/BottomNav';
import Header from './components/Header';
import { useAuth } from './context/AuthContext';
import { db } from './data/mockDb';
import { LOG_SERVICE, logPageLoadPerformance, logger, setupGlobalErrorHandlers } from './utils/logger';

const AdminPage = lazy(() => import('./pages/AdminPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const HomePage = lazy(() => import('./pages/HomePage'));
const OrderConfirmationPage = lazy(() => import('./pages/OrderConfirmationPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const WishlistPage = lazy(() => import('./pages/WishlistPage'));
const ContactUsPage = lazy(() => import('./pages/ContactUsPage'));

function Layout() {
    return (
        <div className="app-shell">
            <Header />
            <main className="app-main">
                <Outlet />
            </main>
            <BottomNav />
            <a
                href="https://wa.me/917845739469?text=Hi%2C%20I%27m%20interested%20in%20your%20pearl%20jewelry"
                target="_blank"
                rel="noopener noreferrer"
                className="whatsapp-fab"
                aria-label="Chat on WhatsApp"
            >
                <svg viewBox="0 0 24 24" width="28" height="28" fill="white">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
            </a>
        </div>
    );
}

function AdminProtectedRoute({ children }) {
    const { isAdmin, authLoading } = useAuth();
    if (authLoading) return <div className="page-loader"><div className="spinner" /></div>;
    return isAdmin ? children : <Navigate to="/" replace />;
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
        <Suspense fallback={<div className="page-loader"><div className="spinner" /></div>}>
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
                    <Route path="/contact" element={<ContactUsPage />} />
                    <Route path="/admin" element={<AdminPage />} />
                </Route>
            </Routes>
        </Suspense>
    );
}
