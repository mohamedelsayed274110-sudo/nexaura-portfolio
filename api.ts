const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function apiUrl(path: string): string {
  if (!path) return API_BASE;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

export function resolveMediaUrl(src?: string): string {
  if (!src) return '';
  if (src.startsWith('/uploads/') && API_BASE) {
    return `${API_BASE}${src}`;
  }
  return src;
}
