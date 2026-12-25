const CANARY_PATHS = new Set([
  '/en/plugins/TellToday/dsh-narrative-voice',
  '/en/plugins/fuzz1og/dsh-ocgo-quota',
  '/zh/plugins/fuzz1og/dsh-ocgo-quota',
]);

// Workers Cache looks up responses before the Worker executes. These fields
// must segregate anonymous HTML, RSC and authenticated requests at that layer.
const VARY_FIELDS = [
  'Cookie', 'Host', 'X-Forwarded-Proto', 'Authorization', 'Next-Action', 'RSC',
  'Next-Router-State-Tree', 'Next-Router-Prefetch',
  'Next-Router-Segment-Prefetch', 'Next-Url',
];

export function cacheTtl(pathname, phase = 'all') {
  if (phase === 'canary') return CANARY_PATHS.has(pathname) ? 86400 : 0;
  if (phase !== 'all') return 0;
  if (pathname === '/api/plugins-data') return 1800;
  if (pathname === '/sitemap.xml' || pathname === '/sitemap/threads.xml') return 3600;
  if (/^\/sitemap\/[^/]+$/.test(pathname)) return 43200;
  if (pathname === '/llms.txt' || pathname === '/llms-full.txt') return 43200;
  if (/^\/md\/plugins\/[^/]+\/[^/]+\.md$/.test(pathname)) return 86400;
  if (/^\/md\/docs\/(?:zh|en|ja|ko|es|de|pt|fr|ru)\/[^/]+(?:\/[^/]+)*\.md$/.test(pathname)) return 86400;

  const locale = pathname.match(/^\/(?:zh|en|ja|ko|es|de|pt|fr|ru)(\/.*)?$/);
  if (!locale) return 0;
  const path = locale[1] || '';
  if (path === '/bbs' || /^\/bbs\/t\/[^/]+$/.test(path)) return 60;
  if (path === '' || path === '/plugins' || path === '/plugins/browse' || path === '/stats' || path === '/trending') return 43200;
  if (path === '/best' || /^\/best\/[^/]+$/.test(path)) return 43200;
  if (path === '/compare' || /^\/compare\/[^/]+$/.test(path)) return 43200;
  if (path === '/alternatives' || /^\/alternatives\/[^/]+$/.test(path)) return 43200;
  if (/^\/(?:docs|learn)(?:\/[^/]+)*$/.test(path)) return 86400;
  if (/^\/plugins\/all\/[1-9]\d*$/.test(path)) return 86400;
  if (/^\/plugins\/(?:c|t|lang)\/[^/]+$/.test(path)) return 43200;
  // Reserved route prefixes must not fall through as owner/repo pairs.
  if (/^\/plugins\/(?!all\/|c\/|t\/|lang\/)[^/]+\/[^/]+$/.test(path)) return 86400;
  return 0;
}

/**
 * README 图片代理（src/app/api/readme-img）。响应只由 URL 决定，路由不读 Cookie、
 * 不看登录态，所以不按 Cookie 等请求头拆缓存：浏览器从详情页加载图片时总会带上
 * 站点 Cookie，照页面口径处理的话每张图都会穿透缓存回源，代理就白做了。
 */
function isReadmeImage(pathname) {
  return /^\/api\/readme-img\/[^/]+\/[^/]+$/.test(pathname);
}

function appropriateContentType(pathname, headers) {
  const type = (headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (pathname === '/api/plugins-data' || pathname === '/api/suggest') return type === 'application/json';
  if (/^\/api\/(?:badge|card)\/[^/]+\/[^/]+$/.test(pathname)) return type === 'image/svg+xml';
  if (isReadmeImage(pathname)) return type.startsWith('image/');
  if (pathname === '/sitemap.xml' || pathname.startsWith('/sitemap/')) {
    return type === 'application/xml' || type === 'text/xml';
  }
  if (pathname === '/llms.txt' || pathname === '/llms-full.txt' || pathname.startsWith('/md/')) {
    return type === 'text/plain' || type === 'text/markdown';
  }
  return type === 'text/html' || type === 'text/x-component';
}

export function applyPageCachePolicy(request, response, env = {}) {
  const pathname = new URL(request.url).pathname;
  const headers = new Headers(response.headers);
  const vary = (headers.get('vary') || '').split(',').map(value => value.trim()).filter(Boolean);
  const ttl = cacheTtl(pathname, env.NATIVE_PAGE_CACHE_PHASE ?? 'all');
  const readmeImage = isReadmeImage(pathname);
  const knownPublicApi = (env.NATIVE_PAGE_CACHE_PHASE ?? 'all') === 'all'
    && (pathname === '/api/suggest' || /^\/api\/(?:badge|card)\/[^/]+\/[^/]+$/.test(pathname) || readmeImage);
  const upstreamControl = headers.get('cache-control') || '';
  const upstreamDirectives = upstreamControl.toLowerCase().split(',').map(value => value.trim());
  const preservePublicApi = knownPublicApi && upstreamDirectives.includes('public')
    && !upstreamDirectives.some(value => /^(?:private|no-store|no-cache)(?:=|$)/.test(value));
  // Explicit locale URLs determine page language. Permit only this single
  // preference cookie; unknown, duplicate and session cookies stay private.
  const cookie = request.headers.get('cookie');
  const safeLocaleCookie = (/^\/(?:zh|en|ja|ko|es|de|pt|fr|ru)(?:\/|$)/.test(pathname) || pathname === '/api/plugins-data')
    && /^[\t ]*NEXT_LOCALE=(?:zh|en|ja|ko|es|de|pt|fr|ru)[\t ]*$/.test(cookie ?? '');
  const unsafe = env.AUTH_GATE === '1'
    || !['GET', 'HEAD'].includes(request.method)
    || (cookie !== null && !safeLocaleCookie && !readmeImage)
    || ['Authorization', 'Next-Action'].some(field => request.headers.has(field))
    || response.status !== 200
    || headers.has('set-cookie')
    || vary.includes('*')
    || !appropriateContentType(pathname, headers);

  // Remove stale upstream CDN overrides so this single policy owns the TTL.
  // Standard s-maxage is sufficient for native Workers Cache.
  headers.delete('cdn-cache-control');
  headers.delete('cloudflare-cdn-cache-control');
  if ((!ttl && !preservePublicApi) || unsafe) {
    const preserveSuggestNoStore = !unsafe && knownPublicApi && pathname === '/api/suggest'
      && upstreamControl.trim().toLowerCase() === 'no-store';
    headers.set('cache-control', preserveSuggestNoStore ? upstreamControl : 'private, no-store');
    headers.set('x-dshfind-cache-policy', 'bypass');
  } else {
    const existing = new Set(vary.map(field => field.toLowerCase()));
    for (const field of readmeImage ? [] : VARY_FIELDS) {
      if (!existing.has(field.toLowerCase())) vary.push(field);
    }
    headers.set('vary', vary.join(', '));
    const swr = ttl >= 86400 ? 172800 : ttl >= 43200 ? 86400 : 60;
    headers.set('cache-control', preservePublicApi ? upstreamControl : `public, max-age=0, s-maxage=${ttl}, stale-while-revalidate=${swr}`);
    const publicTtl = preservePublicApi
      ? upstreamControl.match(/(?:^|,)\s*s-maxage=(\d+)(?:\s*,|\s*$)/i)?.[1] ?? 'api'
      : ttl;
    headers.set('x-dshfind-cache-policy', `public-${publicTtl}`);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
