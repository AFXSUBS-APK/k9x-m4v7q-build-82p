import { initializeApp, setLogLevel } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  initializeFirestore,
  memoryLocalCache,
  doc,
  getDocFromServer,
  disableNetwork,
  enableNetwork
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Canonical Owner Emails (kept 100% synchronized with firestore.rules isAdmin() and server.ts)
export const OWNER_EMAILS = [
  'radhamadhav9874@gmail.com',
  'sole.anime.verse@gmail.com',
  'aretdhadas@gmail.com'
] as const;

export const PLAN_TIERS = ['FREE', 'SILVER', 'GOLD', 'PLATINUM', 'ULTRA'] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const FIRESTORE_UPGRADE_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;

export function normalizeEmail(email?: string | null): string {
  return (email || '').trim().toLowerCase();
}

export function isOwnerEmail(email?: string | null): boolean {
  const normalized = normalizeEmail(email);
  return normalized.length > 0 && (OWNER_EMAILS as readonly string[]).includes(normalized);
}

export function normalizePlan(plan?: string | null): PlanTier {
  const upper = (plan || 'FREE').trim().toUpperCase();
  if ((PLAN_TIERS as readonly string[]).includes(upper)) {
    return upper as PlanTier;
  }
  return 'FREE';
}

// Track daily write-quota exhaustion in memory + localStorage (per UTC day)
const QUOTA_STORAGE_KEY = 'afx_firestore_write_quota_v1';

function getTodayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function readStoredQuotaExceeded(): boolean {
  try {
    if (typeof localStorage === 'undefined') return false;
    const raw = localStorage.getItem(QUOTA_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (parsed?.utcDate === getTodayUtcDate()) {
      return true;
    }
    localStorage.removeItem(QUOTA_STORAGE_KEY);
    return false;
  } catch {
    return false;
  }
}

let writeQuotaExceeded = readStoredQuotaExceeded();
let quotaWarningLogged = false;
const quotaListeners = new Set<(exceeded: boolean) => void>();

export function isQuotaError(error: unknown): boolean {
  const errStr = error instanceof Error ? error.message : String(error || '');
  const code = (error as any)?.code ? String((error as any).code) : '';
  return (
    code === 'resource-exhausted' ||
    errStr.includes('resource-exhausted') ||
    errStr.includes('Quota limit exceeded') ||
    errStr.includes('Quota exceeded') ||
    errStr.includes('Free daily write units') ||
    errStr.includes('Using maximum backoff delay')
  );
}

export function isWriteQuotaExceeded(): boolean {
  return writeQuotaExceeded;
}

export function markWriteQuotaExceeded(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        QUOTA_STORAGE_KEY,
        JSON.stringify({ utcDate: getTodayUtcDate(), hitAt: Date.now() })
      );
    }
  } catch {
    // Ignore storage quota errors
  }

  if (!writeQuotaExceeded) {
    writeQuotaExceeded = true;
    quotaListeners.forEach((cb) => {
      try {
        cb(true);
      } catch {
        // Ignore listener error
      }
    });
  }

  // Halt any active Firestore WriteStream retry/backoff loops immediately
  if (typeof db !== 'undefined') {
    disableNetwork(db).catch(() => {});
  }
}

export async function resetWriteQuotaStatus(): Promise<void> {
  writeQuotaExceeded = false;
  quotaWarningLogged = false;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(QUOTA_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
  quotaListeners.forEach((cb) => {
    try {
      cb(false);
    } catch {
      // Ignore
    }
  });
  try {
    await enableNetwork(db);
  } catch {
    // Ignore
  }
}

export function onQuotaStatusChange(cb: (exceeded: boolean) => void): () => void {
  quotaListeners.add(cb);
  cb(writeQuotaExceeded);
  return () => {
    quotaListeners.delete(cb);
  };
}

// Detect @firebase/firestore SDK background WriteStream quota/backoff logs in <1ms and halt retries
function installFirestoreQuotaObserver(): void {
  if (typeof console === 'undefined') return;
  const g = globalThis as any;
  if (g.__afxFirestoreQuotaObserverInstalled) return;
  g.__afxFirestoreQuotaObserverInstalled = true;

  const origError = console.error.bind(console);
  console.error = (...args: any[]) => {
    const joined = args.map((a) => (typeof a === 'string' ? a : a?.message || String(a))).join(' ');
    if (
      joined.includes('@firebase/firestore') &&
      (joined.includes('resource-exhausted') ||
        joined.includes('Quota limit exceeded') ||
        joined.includes('Quota exceeded') ||
        joined.includes('Using maximum backoff delay'))
    ) {
      markWriteQuotaExceeded();
      if (!quotaWarningLogged) {
        quotaWarningLogged = true;
        console.warn('[Firestore Offline Mode] Daily free-tier write quota exceeded. Background sync paused; edits remain safe locally in IndexedDB.');
      }
      return;
    }
    origError(...args);
  };
}

installFirestoreQuotaObserver();

// Silence verbose info/debug SDK logs
try {
  setLogLevel('error');
} catch {
  // Ignore
}

const app = initializeApp(firebaseConfig);

// Use memoryLocalCache() so failed writes never persist in IndexedDB across reloads and loop on quota errors.
// Subtitle projects are reliably persisted locally via idb-keyval.
export const db = initializeFirestore(app, {
  experimentalAutoDetectLongPolling: true,
  localCache: memoryLocalCache()
}, firebaseConfig.firestoreDatabaseId);

// Enable network on boot for reads (writes remain blocked while writeQuotaExceeded === true)
try {
  enableNetwork(db).catch(() => {});
} catch {
  // Ignore
}

export function withTimeout<T>(promise: Promise<T>, ms = 4000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Firestore operation timed out, using local fallback.'));
    }, ms);
    promise
      .then(res => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch(err => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errStr = error instanceof Error ? error.message : String(error);
  if (isQuotaError(error)) {
    if (!quotaWarningLogged) {
      quotaWarningLogged = true;
      console.warn(`[Firestore Offline Mode] Daily write quota exceeded for ${operationType} on ${path || 'database'}. Switching to local save mode.`);
    }
    markWriteQuotaExceeded();
    return;
  }
  const errInfo: FirestoreErrorInfo = {
    error: errStr,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.warn('Firestore Operation Notice: ', JSON.stringify(errInfo));
}

export async function safeFirestoreWrite(
  opFn: () => Promise<void>,
  operationType: OperationType,
  path: string,
  timeoutMs = 4000
): Promise<boolean> {
  if (isWriteQuotaExceeded()) return false;
  try {
    await withTimeout(opFn(), timeoutMs);
    return true;
  } catch (err) {
    if (isQuotaError(err)) {
      handleFirestoreError(err, operationType, path);
      return false;
    }
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('timed out')) {
      // Timed out writes often indicate a stalled WriteStream; handle cleanly without blocking caller
      console.warn(`Firestore write timed out for ${operationType} on ${path}; continuing locally.`);
      return false;
    }
    handleFirestoreError(err, operationType, path);
    return false;
  }
}

// Test connection on boot against server with graceful offline fallback
export async function testConnection() {
  try {
    await withTimeout(getDocFromServer(doc(db, 'test', 'connection')), 3500);
  } catch (e: any) {
    const msg = e?.message || String(e);
    if (isQuotaError(e)) {
      console.warn("Firestore quota limit detected on boot. Switching SDK to offline local mode.");
      markWriteQuotaExceeded();
    } else if (msg.includes('the client is offline')) {
      console.warn("Please check your Firebase configuration (client appears offline).");
    } else {
      console.log("Firestore connection check completed.");
    }
  }
}

testConnection();
