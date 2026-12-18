export const storageKey = (slug) => `gymworkouthub:${slug}`;

export function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadDone(slug, storage = defaultStorage()) {
  if (!storage) return [];
  try {
    const raw = storage.getItem(storageKey(slug));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((id) => typeof id === 'string'))];
  } catch {
    return [];
  }
}

export function saveDone(slug, ids, storage = defaultStorage()) {
  if (!storage) return false;
  try {
    storage.setItem(storageKey(slug), JSON.stringify([...new Set(ids)]));
    return true;
  } catch {
    return false;
  }
}

export function clearDone(slug, storage = defaultStorage()) {
  if (!storage) return false;
  try {
    storage.removeItem(storageKey(slug));
    return true;
  } catch {
    return false;
  }
}
