import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

const PUBLIC_HEADERS_PATH = fileURLToPath(new URL('./public/_headers', import.meta.url));

function loadRootPreviewHeaders() {
  const raw = readFileSync(PUBLIC_HEADERS_PATH, 'utf8');
  const headers = {};
  let inRootBlock = false;
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (!line.startsWith(' ') && !line.startsWith('\t')) {
      inRootBlock = trimmed === '/*';
      continue;
    }
    if (inRootBlock) {
      const idx = trimmed.indexOf(':');
      if (idx > 0) headers[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
    }
  }
  return headers;
}

function collectByExt(dir, ext, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collectByExt(full, ext, out);
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out;
}

// Fail-closed build gate ensuring Cloudflare Pages `_headers` CSP matches Astro's generated inline island scripts and font assets.
function cspBuildGate() {
  return {
    name: 'raid-lab-csp-build-gate',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const distDir = fileURLToPath(dir);
        const headerFile = join(distDir, '_headers');
        let headersRaw = readFileSync(headerFile, 'utf8');
        const html = readFileSync(join(distDir, 'pt', 'index.html'), 'utf8');
        const allow = (directive, hosts) => {
          headersRaw = headersRaw.replace(directive + " 'self'", directive + " 'self' " + hosts);
        };
        if (html.includes('data-umami=')) {
          allow('script-src', 'https://cloud.umami.is');
          allow('connect-src', 'https://gateway.umami.is');
        }
        if (html.includes('data-ga=')) {
          allow('script-src', 'https://www.googletagmanager.com');
          allow('connect-src', 'https://*.google-analytics.com https://*.analytics.google.com');
        }
        if (html.includes('data-meta=')) {
          allow('script-src', 'https://connect.facebook.net');
          allow('img-src', 'https://www.facebook.com');
          allow('connect-src', 'https://www.facebook.com');
        }
        writeFileSync(headerFile, headersRaw);
        const sitemap = readFileSync(join(distDir, 'sitemap-index.xml'));
        writeFileSync(join(distDir, 'sitemap.xml'), sitemap);
        const cspMatch = headersRaw.match(/Content-Security-Policy:\s*([^\r\n]+)/i);
        if (!cspMatch) throw new Error('Missing Content-Security-Policy in dist/_headers');
        const csp = cspMatch[1];
        const scriptSrcMatch = csp.match(/script-src\s+([^;]+)/i);
        if (!scriptSrcMatch) throw new Error('Missing script-src directive in dist/_headers CSP');
        const scriptSrc = scriptSrcMatch[1];
        if (scriptSrc.includes("'unsafe-inline'") || scriptSrc.includes("'unsafe-eval'")) {
          throw new Error('unsafe-inline and unsafe-eval are forbidden in script-src');
        }

        const allowedHashes = new Set(Array.from(scriptSrc.matchAll(/'(sha256-[^']+)'/g), (m) => m[1]));
        const foundHashes = new Set();
        const scriptRe = /<script(?:\s+([^>]*))?>([\s\S]*?)<\/script>/gi;

        for (const htmlFile of collectByExt(distDir, '.html')) {
          const html = readFileSync(htmlFile, 'utf8');
          let m;
          while ((m = scriptRe.exec(html)) !== null) {
            const attrs = m[1] ?? '';
            if (/\bsrc\s*=/i.test(attrs) || /\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs)) continue;
            const digest = `sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}`;
            foundHashes.add(digest);
          }
        }

        const missing = [...foundHashes].filter((h) => !allowedHashes.has(h));
        const stale = [...allowedHashes].filter((h) => !foundHashes.has(h));
        if (missing.length > 0 || stale.length > 0) {
          throw new Error(
            `CSP inline script hash mismatch in public/_headers (missing: ${missing.join(', ') || 'none'}; stale: ${stale.join(', ') || 'none'})`
          );
        }

        for (const cssFile of collectByExt(join(distDir, '_astro'), '.css')) {
          if (readFileSync(cssFile, 'utf8').includes('data:font/')) {
            throw new Error(`Unexpected inlined data:font/ URI in ${cssFile}; violates font-src 'self'`);
          }
        }
        logger.info(
          `CSP build gate verified (${foundHashes.size} inline island script hashes, 0 inlined data: fonts).`
        );
      },
    },
  };
}

export default defineConfig({
  site: 'https://raid-lab.pages.dev',
  integrations: [
    react(),
    mdx(),
    sitemap({
      // Exclude client-side root redirector and noindex privacy pages (D8.07 / Overlay E.2).
      filter: (page) =>
        page !== 'https://raid-lab.pages.dev/' && !page.endsWith('/privacidade/') && !page.endsWith('/privacy/'),
    }),
    cspBuildGate(),
  ],
  i18n: {
    defaultLocale: 'pt',
    locales: ['pt', 'en'],
    routing: {
      prefixDefaultLocale: true,
      redirectToDefaultLocale: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
    preview: {
      // Serve exact Cloudflare Pages `public/_headers` security headers during `astro preview` and Playwright E2E.
      headers: loadRootPreviewHeaders(),
    },
    build: {
      // Serve @fontsource subsets from immutable /_astro/* files so strict `font-src 'self'` works without `data:`.
      assetsInlineLimit: 0,
    },
  },
});
