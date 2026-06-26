interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();

export const DEFAULT_TTL = 600_000;

export async function cached<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl = DEFAULT_TTL,
): Promise<T> {
  const now = Date.now();
  const existing = store.get(key);
  if (existing && existing.expiresAt > now) {
    return existing.data as T;
  }
  const data = await fetcher();
  store.set(key, { data, expiresAt: now + ttl });
  return data;
}

export function clearCache(): void {
  store.clear();
}
