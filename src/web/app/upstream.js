// Used only by server components and route handlers. Railway injects this at runtime.
export function upstreamUrl(path, search = '') {
  const url = new URL(process.env.API_INTERNAL_URL || 'http://127.0.0.1:8000');
  url.pathname = path;
  url.search = search;
  return url;
}
