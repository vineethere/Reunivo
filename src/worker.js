// Cloudflare Worker entry point.
// - GET /api/signups  → live waitlist count (see signups.js)
// - /<name>           → team profile page, if <name> is a member in public/team.json
// - everything else    → the static site in public/ (index.html etc.)
// Real files in public/ are served by Cloudflare before this code runs; only /api/* and
// paths with no matching file reach it (see "assets" in wrangler.jsonc).
import { handleSignups } from './signups.js';

const SLUG = /^\/([a-z0-9-]+)\/?$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/signups') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
      }
      return handleSignups(env);
    }

    const slug = url.pathname.toLowerCase().match(SLUG)?.[1];
    if (slug && (request.method === 'GET' || request.method === 'HEAD') && (await isMember(env, url, slug))) {
      return env.ASSETS.fetch(new Request(new URL('/profile', url), request));
    }
    return env.ASSETS.fetch(request);
  },
};

async function isMember(env, url, slug) {
  try {
    const res = await env.ASSETS.fetch(new URL('/team.json', url));
    if (!res.ok) return false;
    const team = await res.json();
    return Object.hasOwn(team.members || {}, slug);
  } catch {
    return false;
  }
}
