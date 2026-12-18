const PREFIX = 'bookmoment_v1_';

export const KEYS = ['badges', 'books', 'records', 'quotes', 'plans', 'genres', 'goals', 'profile'];

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function isInitialized() {
  return localStorage.getItem(PREFIX + 'initialized') === 'true';
}

export function markInitialized() {
  localStorage.setItem(PREFIX + 'initialized', 'true');
}

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
