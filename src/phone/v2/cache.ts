/**
 * What the phone last loaded, so a screen shows at once and refreshes behind it (2026-12-11: after redesign v2 every
 * tab, chip and app open waited on the network with "Loading…"). Kept in memory and on this phone (localStorage),
 * always for one login: a different login, or the login page, clears it, so one account never sees another's data.
 */
const PREFIX = 'pr-cache:';
const OWNER_KEY = `${PREFIX}login`;
const memory = new Map<string, unknown>();
let login = read<string>(OWNER_KEY) ?? '';

function read<T>(key: string): T | undefined {
  try { const text = window.localStorage.getItem(key); return text ? JSON.parse(text) as T : undefined; } catch { return undefined; }
}

/** Forget everything kept for the previous login. */
export function clearCache() {
  memory.clear();
  try { for (const key of Object.keys(window.localStorage)) if (key.startsWith(PREFIX)) window.localStorage.removeItem(key); } catch { /* private mode */ }
}

/** Who is logged in now. A different login than the one the cache was kept for clears it first. */
export function cacheLogin(username: string) {
  if (!username || username === login) return;
  clearCache(); login = username;
  try { window.localStorage.setItem(OWNER_KEY, JSON.stringify(username)); } catch { /* private mode */ }
}

/** The last value kept under this key, if any (memory first, then this phone). */
export function cached<T>(key: string): T | undefined {
  if (memory.has(key)) return memory.get(key) as T;
  if (!login) return undefined;
  const kept = read<T>(`${PREFIX}${login}:${key}`);
  if (kept !== undefined) memory.set(key, kept);
  return kept;
}

/** Keep a value. `persist: false` keeps it for this visit only (big or short-lived answers). */
export function remember<T>(key: string, value: T, { persist = true } = {}) {
  memory.set(key, value);
  if (!persist || !login) return;
  try { window.localStorage.setItem(`${PREFIX}${login}:${key}`, JSON.stringify(value)); } catch { /* full or private mode: memory still has it */ }
}

/** One request at a time per key: screens that ask for the same thing together share the answer. */
const inFlight = new Map<string, Promise<unknown>>();
export function shared<T>(key: string, load: () => Promise<T>): Promise<T> {
  const running = inFlight.get(key); if (running) return running as Promise<T>;
  const job = load().finally(() => inFlight.delete(key));
  inFlight.set(key, job);
  return job;
}
