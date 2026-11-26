const API_BASE = '/api';

let accessTokenMemory = localStorage.getItem('mucardi_token') || null;

export function setAccessToken(token) {
  accessTokenMemory = token;
  if (token) localStorage.setItem('mucardi_token', token);
  else localStorage.removeItem('mucardi_token');
}

export function getAccessToken() {
  return accessTokenMemory;
}

export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (accessTokenMemory && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessTokenMemory}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  let res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include'
  });

  // Tự động refresh access token khi hết hạn 15 phút (trừ chính endpoint auth)
  if (res.status === 401 && !path.startsWith('/auth/') && accessTokenMemory) {
    const ref = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include'
    });
    if (ref.ok) {
      const refData = await ref.json();
      setAccessToken(refData.accessToken);
      headers.set('Authorization', `Bearer ${refData.accessToken}`);
      res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
        credentials: 'include'
      });
    } else {
      setAccessToken(null);
    }
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const err = new Error(data?.error || 'Có lỗi xảy ra khi kết nối máy chủ.');
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}
