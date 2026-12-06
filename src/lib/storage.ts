import type { ResearchPaper, SubscriptionState } from '../types/paper';

const DB_NAME = 'editikit_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'papers';
const SUB_KEY = 'editikit_demo_subscription_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open local database'));
  });
}

export async function loadAllPapers(): Promise<ResearchPaper[]> {
  try {
    const db = await openDb();
    return await new Promise<ResearchPaper[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as ResearchPaper[]) ?? [];
        list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function savePaperLocal(paper: ResearchPaper): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        ...paper,
        updatedAt: new Date().toISOString(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Non-blocking fallback when storage is restricted in private browsing
  }
}

export async function deletePaperLocal(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function clearAllPapersLocal(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export function loadSubscription(): SubscriptionState {
  try {
    const raw = localStorage.getItem(SUB_KEY);
    if (!raw) return { plan: 'free' };
    const parsed = JSON.parse(raw) as SubscriptionState;
    if (parsed.plan === 'premium-demo' && parsed.expiresAt) {
      if (new Date(parsed.expiresAt).getTime() > Date.now()) {
        return parsed;
      }
      localStorage.removeItem(SUB_KEY);
    }
    return { plan: 'free' };
  } catch {
    return { plan: 'free' };
  }
}

export function activateDemoPremium(): SubscriptionState {
  const now = new Date();
  const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const refNum = Math.floor(100000 + Math.random() * 900000);
  const state: SubscriptionState = {
    plan: 'premium-demo',
    activatedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    demoReferenceId: `DEMO-7D-${refNum}`,
  };
  try {
    localStorage.setItem(SUB_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
  return state;
}

export function deactivateDemoPremium(): SubscriptionState {
  try {
    localStorage.removeItem(SUB_KEY);
  } catch {
    // ignore
  }
  return { plan: 'free' };
}
