/**
 * One storage contract for both apps. Web registers localStorage, mobile registers
 * AsyncStorage; everything in the core reads and writes through this and never
 * touches `window` or `localStorage` itself.
 */
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const memory = new Map<string, string>();

const memoryAdapter: StorageAdapter = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => {
    memory.set(key, value);
  },
  removeItem: (key) => {
    memory.delete(key);
  },
};

let adapter: StorageAdapter = memoryAdapter;
const listeners = new Set<(key: string) => void>();

/** Called once by each app before it renders. */
export function setStorage(next: StorageAdapter) {
  adapter = next;
}

const emit = (key: string) => {
  for (const listener of listeners) listener(key);
};

export const storage = {
  getItem(key: string): string | null {
    return adapter.getItem(key);
  },
  setItem(key: string, value: string) {
    adapter.setItem(key, value);
    emit(key);
  },
  removeItem(key: string) {
    adapter.removeItem(key);
    emit(key);
  },
  /** One channel per key replaces the old `window` events. */
  subscribe(listener: (key: string) => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
