// ═══════════════════════════════════════════════════════════════
// Raja Pearl — Structured Logging System
// Writes JSON logs to Firestore `logs` collection
// Log level controlled by VITE_LOG_LEVEL env var
// ═══════════════════════════════════════════════════════════════
import { addDoc, collection } from 'firebase/firestore';
import { firestore } from '../firebase';

// ─── Log Level Hierarchy ─────────────────────────────────────
const LOG_LEVELS = { TRACE: 0, DEBUG: 1, INFO: 2, WARN: 3, ERROR: 4 };
const CONFIGURED_LEVEL = LOG_LEVELS[import.meta.env.VITE_LOG_LEVEL?.toUpperCase()] ?? LOG_LEVELS.INFO;

// ─── Service Tags ─────────────────────────────────────────────
export const LOG_SERVICE = {
    AUTH: 'auth-service',
    CART: 'cart-service',
    CHECKOUT: 'checkout-service',
    ORDER: 'order-service',
    PRODUCT: 'product-service',
    PAYMENT: 'payment-service',
    ADMIN: 'admin-service',
    SYSTEM: 'system',
    FRONTEND: 'frontend',
    PERFORMANCE: 'performance-service',
};

// ─── Fields to NEVER log (security) ──────────────────────────
const SENSITIVE_KEYS = ['password', 'otp', 'cvv', 'cardNumber', 'card_number', 'pin', 'token', 'secret'];

function sanitize(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    const result = { ...obj };
    SENSITIVE_KEYS.forEach(key => {
        if (key in result) result[key] = '[REDACTED]';
    });
    return result;
}

// ─── Core writeLog ────────────────────────────────────────────
async function writeLog(level, service, message, extra = {}) {
    if (LOG_LEVELS[level] < CONFIGURED_LEVEL) return;

    const entry = {
        timestamp: new Date().toISOString(),
        level,
        service,
        message,
        ...sanitize(extra),
        // Keep logs for 90 days — set expiresAt for Firestore TTL policy
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    };

    // Always print to browser devtools console
    const consoleFn = {
        ERROR: console.error,
        WARN: console.warn,
        INFO: console.info,
        DEBUG: console.debug,
        TRACE: console.debug,
    }[level] ?? console.log;

    consoleFn(`[${level}][${service}] ${message}`, extra);

    // Write to Firestore in background (non-blocking)
    try {
        await addDoc(collection(firestore, 'logs'), entry);
    } catch {
        // Fail silently — never block the UI for logging errors
    }
}

// ─── Public Logger API ────────────────────────────────────────
export const logger = {
    error: (service, message, extra) => writeLog('ERROR', service, message, extra),
    warn: (service, message, extra) => writeLog('WARN', service, message, extra),
    info: (service, message, extra) => writeLog('INFO', service, message, extra),
    debug: (service, message, extra) => writeLog('DEBUG', service, message, extra),
    trace: (service, message, extra) => writeLog('TRACE', service, message, extra),
};

// ─── Performance Timer Helper ─────────────────────────────────
export function startTimer(label) {
    const start = performance.now();
    return {
        end: (service, extra = {}) => {
            const duration = Math.round(performance.now() - start);
            logger.info(service || LOG_SERVICE.PERFORMANCE, `⏱️ ${label} completed in ${duration}ms`, { durationMs: duration, operation: label, ...extra });
        },
    };
}

// ─── Global Frontend Error Capture ───────────────────────────
export function setupGlobalErrorHandlers() {
    window.onerror = (message, source, lineno, colno, error) => {
        logger.error(LOG_SERVICE.FRONTEND, 'Uncaught JS Error', {
            errorMessage: message,
            source,
            line: lineno,
            column: colno,
            stackTrace: error?.stack?.slice(0, 500),
        });
    };

    window.addEventListener('unhandledrejection', (event) => {
        logger.error(LOG_SERVICE.FRONTEND, 'Unhandled Promise Rejection', {
            reason: event.reason?.message || String(event.reason),
            stackTrace: event.reason?.stack?.slice(0, 500),
        });
    });

    // PWA install prompt logging
    window.addEventListener('appinstalled', () => {
        logger.info(LOG_SERVICE.FRONTEND, 'PWA installed by user');
    });

    window.addEventListener('beforeinstallprompt', () => {
        logger.info(LOG_SERVICE.FRONTEND, 'PWA install prompt shown');
    });
}

// ─── Page Performance Logger ──────────────────────────────────
export function logPageLoadPerformance() {
    window.addEventListener('load', () => {
        setTimeout(() => {
            const nav = performance.getEntriesByType('navigation')[0];
            if (nav) {
                logger.info(LOG_SERVICE.PERFORMANCE, 'Page Load Performance', {
                    domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
                    loadCompleteMs: Math.round(nav.loadEventEnd),
                    transferSizeKB: Math.round((nav.transferSize || 0) / 1024),
                });
            }
        }, 0);
    });
}
