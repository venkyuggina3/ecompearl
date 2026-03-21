// ═══════════════════════════════════════════════════════════════
// Raja Pearl — Firebase Configuration
// ═══════════════════════════════════════════════════════════════
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { initializeFirestore } from 'firebase/firestore';

// Hardcoded config to avoid env var issues in production builds
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAGeHBUIWtVFLOnsE14JL9rXG6mHapwpvI',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'raja-pearl-3cabc.firebaseapp.com',
    databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || 'https://raja-pearl-3cabc-default-rtdb.firebaseio.com',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'raja-pearl-3cabc',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'raja-pearl-3cabc.firebasestorage.app',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '672059083906',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:672059083906:web:156b3274ad9b51dc06b89b',
};

console.log('[Firebase] Initializing with project:', firebaseConfig.projectId);

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Firestore (may be unavailable — app falls back to localStorage)
export const firestore = initializeFirestore(app, {
    experimentalForceLongPolling: true,
    useFetchStreams: false,
});

// Realtime Database — centralized storage for orders
export const rtdb = getDatabase(app);
console.log('[Firebase] RTDB initialized at:', firebaseConfig.databaseURL);

// ─── Diagnostic: Test RTDB access ───────────────────────────
(async function testRTDB() {
    try {
        const url = `${firebaseConfig.databaseURL}/.json?shallow=true`;
        console.log('[RTDB Diagnostic] Testing:', url);
        const response = await fetch(url);
        const text = await response.text();
        console.log('[RTDB Diagnostic] Status:', response.status, '| Response:', text.substring(0, 200));
        if (response.ok) {
            console.log('[RTDB Diagnostic] ✅ Realtime Database is REACHABLE!');
        } else {
            console.warn('[RTDB Diagnostic] ❌ RTDB returned:', response.status);
        }
    } catch (err) {
        console.error('[RTDB Diagnostic] ❌ RTDB UNREACHABLE:', err.message);
    }
})();

export default app;
