import {
    createUserWithEmailAndPassword,
    onAuthStateChanged,
    RecaptchaVerifier,
    signInWithEmailAndPassword,
    signInWithPhoneNumber,
    signOut,
} from 'firebase/auth';
import { createContext, useContext, useEffect, useState } from 'react';
import { db } from '../data/mockDb';
import { auth } from '../firebase';
import { LOG_SERVICE, logger } from '../utils/logger';

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => db.getUser());
    const [firebaseUser, setFirebaseUser] = useState(null);
    const [adminSession, setAdminSession] = useState(() => db.getAdminSession());
    const [authLoading, setAuthLoading] = useState(true);

    // Listen to Firebase Auth state
    useEffect(() => {
        const unsub = onAuthStateChanged(auth, (fbUser) => {
            setFirebaseUser(fbUser);
            setAuthLoading(false);
            if (fbUser && db.isAdminEmail(fbUser.email)) {
                const session = { email: fbUser.email, name: fbUser.displayName || 'Admin', role: 'admin', uid: fbUser.uid };
                setAdminSession(session);
                db.saveAdminSession(session);
                logger.info(LOG_SERVICE.AUTH, 'Admin session restored from Firebase', { email: fbUser.email, uid: fbUser.uid });
            }
        });
        return unsub;
    }, []);

    // ─── Customer Auth ────────────────────────────────────────
    const login = async (userData) => {
        const u = db.saveUser(userData);
        setUser(u);
        // Clear any stale admin session when a regular user logs in
        if (adminSession) {
            try { await signOut(auth); } catch { /* ignore */ }
            db.clearAdminSession();
            setAdminSession(null);
            logger.info(LOG_SERVICE.AUTH, 'Cleared stale admin session on customer login');
        }
        logger.info(LOG_SERVICE.AUTH, 'Customer login success', { phone: userData.phone, uid: userData.uid });
        return u;
    };

    const logout = async () => {
        logger.info(LOG_SERVICE.AUTH, 'Customer logout', { userId: user?.uid });
        db.logout();
        setUser(null);
        // Also clear any admin session so it doesn't bleed into guest accounts
        if (adminSession) {
            try { await signOut(auth); } catch { /* ignore */ }
            db.clearAdminSession();
            setAdminSession(null);
        }
    };

    // ─── Admin Auth (Firebase email/password) ─────────────────
    const adminLogin = async (email, password) => {
        try {
            const cred = await signInWithEmailAndPassword(auth, email, password);
            if (!db.isAdminEmail(email)) {
                await signOut(auth);
                logger.warn(LOG_SERVICE.AUTH, 'Admin login denied — unauthorized email', { email });
                throw new Error('Not authorized as admin');
            }
            const session = { email: cred.user.email, name: cred.user.displayName || 'Admin', role: 'admin', uid: cred.user.uid };
            setAdminSession(session);
            db.saveAdminSession(session);
            logger.info(LOG_SERVICE.AUTH, 'Admin login success', { email, uid: cred.user.uid });
            return session;
        } catch (err) {
            // First-time account creation flow
            if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
                if (db.isAdminEmail(email) && (password === 'admin123' || password === 'manager123')) {
                    try {
                        const cred = await createUserWithEmailAndPassword(auth, email, password);
                        const session = { email: cred.user.email, name: 'Admin', role: 'admin', uid: cred.user.uid };
                        setAdminSession(session);
                        db.saveAdminSession(session);
                        logger.info(LOG_SERVICE.AUTH, 'Admin account auto-created and logged in', { email, uid: cred.user.uid });
                        return session;
                    } catch (createErr) {
                        logger.error(LOG_SERVICE.AUTH, 'Admin account creation failed', { email, errorMessage: createErr.message });
                        throw new Error(createErr.message);
                    }
                }
            }
            logger.warn(LOG_SERVICE.AUTH, 'Admin login failed', { email, errorCode: err.code, errorMessage: err.message });
            throw new Error(err.message || 'Login failed');
        }
    };

    const adminLogout = async () => {
        logger.info(LOG_SERVICE.AUTH, 'Admin logout', { email: adminSession?.email, uid: adminSession?.uid });
        try { await signOut(auth); } catch { /* ignore */ }
        db.clearAdminSession();
        setAdminSession(null);
    };

    // ─── Phone OTP Auth (for customers) ──────────────────────
    const setupRecaptcha = (elementId) => {
        if (!window.recaptchaVerifier) {
            window.recaptchaVerifier = new RecaptchaVerifier(auth, elementId, {
                size: 'invisible',
                callback: () => { /* reCAPTCHA solved */ },
            });
        }
        return window.recaptchaVerifier;
    };

    const sendOTP = async (phoneNumber, elementId) => {
        const verifier = setupRecaptcha(elementId);
        const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+91${phoneNumber}`;
        logger.info(LOG_SERVICE.AUTH, 'OTP send requested', { phone: formattedPhone.replace(/\d{4}$/, 'XXXX') });
        try {
            const result = await signInWithPhoneNumber(auth, formattedPhone, verifier);
            window.confirmationResult = result;
            logger.info(LOG_SERVICE.AUTH, 'OTP sent successfully', { phone: formattedPhone.replace(/\d{4}$/, 'XXXX') });
            return result;
        } catch (err) {
            logger.error(LOG_SERVICE.AUTH, 'OTP send failed', { errorMessage: err.message, errorCode: err.code });
            throw err;
        }
    };

    const verifyOTP = async (otp) => {
        if (!window.confirmationResult) {
            logger.warn(LOG_SERVICE.AUTH, 'OTP verification attempted without prior send');
            throw new Error('Please send OTP first');
        }
        try {
            const result = await window.confirmationResult.confirm(otp);
            const userData = {
                phone: result.user.phoneNumber,
                name: result.user.displayName || 'Customer',
                uid: result.user.uid,
                role: 'customer',
            };
            const u = db.saveUser(userData);
            setUser(u);
            logger.info(LOG_SERVICE.AUTH, 'OTP verification success — customer logged in', { uid: result.user.uid });
            return u;
        } catch (err) {
            logger.warn(LOG_SERVICE.AUTH, 'Invalid OTP attempt', { errorMessage: err.message });
            throw err;
        }
    };

    const isAdmin = !!adminSession;
    const isLoggedIn = !!user;

    return (
        <AuthContext.Provider value={{
            user, login, logout, isLoggedIn,
            adminSession, adminLogin, adminLogout, isAdmin,
            sendOTP, verifyOTP, authLoading, firebaseUser,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
