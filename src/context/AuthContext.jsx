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
            }
        });
        return unsub;
    }, []);

    // ─── Customer Auth (simple phone/name) ──────────────────
    const login = (userData) => {
        const u = db.saveUser(userData);
        setUser(u);
        return u;
    };

    const logout = () => {
        db.logout();
        setUser(null);
    };

    // ─── Admin Auth (Firebase email/password) ───────────────
    const adminLogin = async (email, password) => {
        try {
            const cred = await signInWithEmailAndPassword(auth, email, password);
            if (!db.isAdminEmail(email)) {
                await signOut(auth);
                throw new Error('Not authorized as admin');
            }
            const session = { email: cred.user.email, name: cred.user.displayName || 'Admin', role: 'admin', uid: cred.user.uid };
            setAdminSession(session);
            db.saveAdminSession(session);
            return session;
        } catch (err) {
            // If user doesn't exist in Firebase, create the account (first-time setup)
            if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
                if (db.isAdminEmail(email) && (password === 'admin123' || password === 'manager123')) {
                    try {
                        const cred = await createUserWithEmailAndPassword(auth, email, password);
                        const session = { email: cred.user.email, name: 'Admin', role: 'admin', uid: cred.user.uid };
                        setAdminSession(session);
                        db.saveAdminSession(session);
                        return session;
                    } catch (createErr) {
                        throw new Error(createErr.message);
                    }
                }
            }
            throw new Error(err.message || 'Login failed');
        }
    };

    const adminLogout = async () => {
        try {
            await signOut(auth);
        } catch { /* ignore */ }
        db.clearAdminSession();
        setAdminSession(null);
    };

    // ─── Phone OTP Auth (for customers) ─────────────────────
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
        const result = await signInWithPhoneNumber(auth, formattedPhone, verifier);
        window.confirmationResult = result;
        return result;
    };

    const verifyOTP = async (otp) => {
        if (!window.confirmationResult) throw new Error('Please send OTP first');
        const result = await window.confirmationResult.confirm(otp);
        const userData = {
            phone: result.user.phoneNumber,
            name: result.user.displayName || 'Customer',
            uid: result.user.uid,
            role: 'customer',
        };
        const u = db.saveUser(userData);
        setUser(u);
        return u;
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
