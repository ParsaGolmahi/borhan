/**
 * Centralized API client using server-verified Authorization: Bearer tokens held strictly
 * in JS/React memory (never persisted to localStorage or sessionStorage).
 */

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(path, {
    method: options.method || 'GET',
    headers,
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  let payload: unknown = null;
  const rawText = await res.text();
  if (rawText.trim()) {
    try {
      payload = JSON.parse(rawText);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    let errMsg = `خطا در ارتباط با سرور (کد ${res.status})`;
    if (payload && typeof payload === 'object' && 'error' in payload) {
      const rawErr = (payload as { error?: unknown }).error;
      if (typeof rawErr === 'string' && rawErr.trim()) {
        errMsg = rawErr;
      }
    }
    throw new ApiError(errMsg, res.status);
  }

  if (res.status === 204) {
    return {} as T;
  }

  if (payload === null || typeof payload !== 'object') {
    throw new ApiError(
      'پاسخ معتبری از سرور دریافت نشد. لطفاً چند لحظه صبر کنید و دوباره امتحان کنید.',
      res.status || 502
    );
  }

  return payload as T;
}

export function formatJalaliOrDate(isoString?: string | null): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export async function downloadAuthenticatedFile(url: string, fallbackName: string): Promise<void> {
  const headers: Record<string, string> = {};
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error('خطا در دریافت فایل پیوست.');
  }
  const blob = await res.blob();
  const objUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objUrl;
  a.download = fallbackName || 'attachment';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
}

