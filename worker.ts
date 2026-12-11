import { handleWorkerApiRequest } from './server/workerApi';
import type { WorkerEnv } from './server/workerApi';

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) {
      headers.set(key, value);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const isBackendRoute =
      url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/');

    if (isBackendRoute) {
      // Optional external backend proxy takes precedence if explicitly configured without D1
      const backendOrigin = env.BACKEND_ORIGIN?.trim().replace(/\/+$/, '');
      if (backendOrigin && !env.DB) {
        const targetUrl = `${backendOrigin}${url.pathname}${url.search}`;
        const proxyHeaders = new Headers(request.headers);
        proxyHeaders.delete('host');

        const proxiedRequest = new Request(targetUrl, {
          method: request.method,
          headers: proxyHeaders,
          body:
            request.method === 'GET' || request.method === 'HEAD'
              ? undefined
              : request.body,
          redirect: 'manual',
        });

        try {
          const upstream = await fetch(proxiedRequest);
          return withSecurityHeaders(upstream);
        } catch {
          return new Response(
            JSON.stringify({ error: 'Upstream Nexaura backend unavailable.' }),
            {
              status: 502,
              headers: {
                'Content-Type': 'application/json',
                ...SECURITY_HEADERS,
              },
            },
          );
        }
      }

      return handleWorkerApiRequest(request, env);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    return withSecurityHeaders(assetResponse);
  },
};
