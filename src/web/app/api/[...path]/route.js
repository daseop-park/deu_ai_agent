import { upstreamUrl } from '../../upstream.js';

export const dynamic = 'force-dynamic';

function endToEndHeaders(original) {
  const headers = new Headers(original);
  const connection = headers.get('connection') || '';
  for (const name of [...connection.split(','), 'connection', 'keep-alive', 'proxy-authenticate',
    'proxy-authorization', 'te', 'trailer', 'transfer-encoding', 'upgrade', 'host', 'content-length']) {
    if (name.trim()) headers.delete(name.trim());
  }
  return headers;
}

async function proxy(request) {
  const { pathname, search } = new URL(request.url);
  const headers = endToEndHeaders(request.headers);
  headers.set('accept-encoding', 'identity');
  try {
    const target = upstreamUrl(pathname, search);
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: request.body,
      duplex: 'half',
      signal: request.signal,
      cache: 'no-store',
      redirect: 'manual',
    });
    const outgoing = endToEndHeaders(upstream.headers);
    outgoing.delete('content-encoding'); // fetch exposes the decoded body
    if (outgoing.has('location')) {
      const redirect = new URL(outgoing.get('location'), target);
      if (redirect.origin === target.origin) outgoing.set('location', redirect.pathname + redirect.search + redirect.hash);
    }
    return new Response(upstream.body, { status: upstream.status, headers: outgoing });
  } catch {
    return Response.json({ message: '학교 API에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.' }, { status: 502 });
  }
}

export { proxy as GET, proxy as HEAD, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE, proxy as OPTIONS };
