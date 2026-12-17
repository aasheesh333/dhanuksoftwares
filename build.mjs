import fs from 'node:fs';
import path from 'node:path';
import { renderApp } from './lib/render.mjs';
import { renderBlogPost, renderBlogIndex } from './lib/render-blog.mjs';
import { renderSiteHeader, renderSiteFooter, WA_ICON_SVG } from './lib/chrome.mjs';
import { migrateAll } from './lib/migrate.mjs';
import { slugify, ensureUnique } from './lib/slug.mjs';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const BASE_URL = process.env.URL || 'https://dhanuksoftwares.com';
const TODAY = new Date().toISOString().slice(0, 10);

// Best-effort Play Store scrape: pulls lastUpdated + developer + totalDownloads
// Updates apps.json in-place if values change so build output reflects Play Store.
async function autoFetchFromPlayStore(apps) {
  const PLAY_URL_RE = /^https?:\/\/play\.google\.com\/store\/apps\/details\?id=([a-zA-Z0-9._]+)/;
  let dirty = false;
  for (const app of apps) {
    const play = (app.marketplaces || []).find(m => m.type === 'play' && PLAY_URL_RE.test(m.url || ''));
    if (!play) continue;
    const appId = PLAY_URL_RE.exec(play.url)[1];
    try {
      const url = `https://play.google.com/store/apps/details?id=${appId}&hl=en`;
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36' } });
      if (!res.ok) { console.warn(`  ! play store fetch ${appId} -> ${res.status}`); continue; }
      const html = await res.text();
      // Updated on Jun 15, 2026
      const dateMatch = html.match(/([A-Z][a-z]+)\s+(\d{1,2}),\s+(\d{4})/);
      let lastUpdated = app.lastUpdated;
      if (dateMatch) {
        const months = { Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11 };
        const m = months[dateMatch[1]];
        const d = parseInt(dateMatch[2], 10);
        const y = parseInt(dateMatch[3], 10);
        if (m != null) {
          const iso = `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
          if (iso !== app.lastUpdated) {
            console.log(`  ~ ${app.slug}: lastUpdated ${app.lastUpdated || '(none)'} -> ${iso}`);
            app.lastUpdated = iso;
            lastUpdated = iso;
            dirty = true;
          }
        }
      }
      // Developer: JSON-LD author is authoritative. The "wMUdtb" class also
      // matches related-app cards, which previously mis-attributed FocusStreak
      // to "iSMART i-Generation" (a similar app, not the developer).
      let devMatch = html.match(/"author"\s*:\s*\{\s*"@type"\s*:\s*"[^"]+"\s*,\s*"name"\s*:\s*"([^"]+)"/);
      if (!devMatch) devMatch = html.match(/href="\/store\/apps\/dev[eloper]*\?id=[^"]+"[^>]*>\s*([^<]+)/);
      if (!devMatch) devMatch = html.match(/class="wMUdtb">([^<]+)/);
      if (devMatch) {
        const dev = devMatch[1].trim();
        if (dev && dev !== app.developer) {
          console.log(`  ~ ${app.slug}: developer ${app.developer || '(none)'} -> ${dev}`);
          app.developer = dev;
          dirty = true;
        }
      }
      // Total downloads: try "100K+" or "100K" patterns
      let dlMatch = html.match(/(\d+(?:\.\d+)?[KMB]\+?)\s*(?:Downloads|Installs)/i);
      if (dlMatch) {
        const dl = dlMatch[1].replace(/\.0(?=[KMB])/, '') + (dlMatch[1].includes('+') ? '' : '+');
        if (dl !== app.totalDownloads) {
          console.log(`  ~ ${app.slug}: totalDownloads ${app.totalDownloads || '(none)'} -> ${dl}`);
          app.totalDownloads = dl;
          dirty = true;
        }
      }
    } catch (e) {
      console.warn(`  ! play store fetch ${appId} error:`, e.message);
    }
  }
  return dirty;
}

function normalizeIconUrl(url) {
  if (!url) return '';
  if ((url.includes('play-lh.googleusercontent.com') || url.includes('lh3.googleusercontent.com')) && !/[=][whs]\d+/.test(url)) {
    return url + (url.includes('?') ? '&' : '=') + 'w128';
  }
  return url;
}

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function rmrf(p) {
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

function mkdirp(p) {
  fs.mkdirSync(p, { recursive: true });
}

function copyFile(src, dest) {
  mkdirp(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  mkdirp(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else copyFile(s, d);
  }
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function writeFile(p, content) {
  mkdirp(path.dirname(p));
  fs.writeFileSync(p, content);
}

function renderAppsIndex(apps, baseUrl) {
  const hasApps = apps.length > 0;
  const description = hasApps
    ? `Browse all ${apps.length} live Android app${apps.length === 1 ? '' : 's'} & tools from Dhanuk Softwares. Download on Google Play, Uptodown, OPPO, Vivo, and more.`
    : 'Dhanuk Softwares builds simple, smart, and useful apps for everyday life. New apps coming soon.';
  const ogDescription = description;
  const lead = hasApps
    ? `${apps.length} live products & tools built by our studio. Tap any card for screenshots, store links, and guides.`
    : 'No apps published yet — check back soon.';

  const cards = apps.map(a => {
    const href = a.isTool && a.permalink ? a.permalink : `/apps/${a.slug}/`;
    return `
    <a class="app-card" href="${href}" data-app-card data-search="${escapeHtml(((a.name || '') + ' ' + (a.shortDesc || '') + ' ' + (a.category || a.tag || '') + ' ' + (a.keywords || []).join(' ')).toLowerCase())}">
      ${a.icon ? `<img class="app-icon-img" src="${escapeHtml(normalizeIconUrl(a.icon))}" alt="${escapeHtml(a.name)}" loading="lazy" width="56" height="56"/>` : `<div class="app-emoji">${escapeHtml(a.emoji || '📱')}</div>`}
      <div class="app-name">${escapeHtml(a.name)}</div>
      <div class="app-desc">${escapeHtml(a.shortDesc || '')}</div>
      <div class="app-footer"><span class="app-tag">${escapeHtml(a.category || a.tag || 'Android')}</span></div>
    </a>`;
  }).join('\n');

  const itemListJson = hasApps ? JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Dhanuk Softwares — Apps Catalog',
    itemListElement: apps.map((app, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: app.isTool && app.permalink ? `${baseUrl}${app.permalink}` : `${baseUrl}/apps/${app.slug}/`,
      name: app.name || ''
    }))
  }, null, 2).replace(/</g, '\\u003c') : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>All Apps by Dhanuk Softwares</title>
  <meta name="description" content="${escapeHtml(description)}"/>
  <meta name="keywords" content="Dhanuk Softwares apps, free Android apps India, Indian app studio, Google Play apps India"/>
  <meta name="robots" content="index, follow, max-image-preview:large"/>
  <link rel="canonical" href="${baseUrl}/apps/"/>
  <link rel="alternate" hreflang="x-default" href="${baseUrl}/apps/"/>
  <link rel="alternate" hreflang="en" href="${baseUrl}/apps/"/>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg"/>
  <link rel="apple-touch-icon" href="/apple-touch-icon.png"/>
  <link rel="manifest" href="/manifest.json"/>
  <meta name="theme-color" content="#2B1B4D"/>

  <meta property="og:title" content="All Apps by Dhanuk Softwares"/>
  <meta property="og:description" content="${escapeHtml(ogDescription)}"/>
  <meta property="og:url" content="${baseUrl}/apps/"/>
  <meta property="og:type" content="website"/>
  <meta property="og:site_name" content="Dhanuk Softwares"/>
  <meta property="og:locale" content="en_IN"/>
  <meta property="og:image" content="${baseUrl}/og-banner.png"/>

  <meta name="twitter:card" content="summary_large_image"/>
  <meta name="twitter:site" content="@dhanuksoftwares"/>
  <meta name="twitter:title" content="All Apps by Dhanuk Softwares"/>
  <meta name="twitter:description" content="${escapeHtml(ogDescription)}"/>
  <meta name="twitter:image" content="${baseUrl}/og-banner.png"/>

  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet"/>
  <link rel="stylesheet" href="/assets/agency.css?v=20261212v5"/>${hasApps ? `
  <script type="application/ld+json">
${itemListJson}
  </script>` : ''}
</head>
<body>
  <a href="#main" class="skip-link visually-hidden">Skip to main content</a>
  ${renderSiteHeader('apps')}
  <nav class="breadcrumb-bar" aria-label="Breadcrumb">
    <div class="wrap">
      <a href="/">Home</a> &rsaquo; <span>All Apps</span>
    </div>
  </nav>
  <section class="blog-hero-band">
    <div class="wrap">
      <div class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>In-House Product Lab &middot; ${apps.length} Live Builds</div>
      <h1 class="h-display" style="color:var(--cream); max-inline-size:20ch; margin-block-end:0.8rem;">
        Apps &amp; tools <span class="serif-accent" style="color:var(--gold);">built by Dhanuk.</span>
      </h1>
      <p class="lead-copy" style="color:var(--ink-muted);">${escapeHtml(lead)}</p>
    </div>
  </section>
  <main id="main" class="section">
    <div class="wrap">${hasApps ? `
      <div class="blog-search-bar">
        <input type="search" id="app-search" class="blog-search-input" placeholder="Search apps by name, category, or keyword..." aria-label="Search apps"/>
      </div>` : ''}
      <div class="apps-grid" id="apps-grid">${hasApps ? cards : `<div class="legal-card" style="grid-column:1/-1;text-align:center;"><h2>No apps yet</h2><p>We're building new apps — check back soon or <a href="/get-a-quote/">request a custom build</a>.</p></div>`}</div>
      <aside class="post-agency-cta" style="margin-block-start:3rem;" aria-label="Build a custom mobile app">
        <div class="eyebrow" style="margin:0; color:var(--gold);">Custom Mobile App Agency</div>
        <h2>Want us to design &amp; launch your Android or iOS app?</h2>
        <p>50+ clients trust Dhanuk Softwares for end-to-end product design, backend engineering, and store publishing.</p>
        <div class="btn-row">
          <a class="btn btn-wa btn-sm" href="https://wa.me/919582918661?text=Hi%20Dhanuk%20Softwares%2C%20I%20want%20to%20build%20a%20mobile%20app." target="_blank" rel="noopener">WhatsApp +91 95829 18661</a>
          <a class="btn btn-gold btn-sm" href="/get-a-quote/">Get a Free Quote &rarr;</a>
        </div>
      </aside>
    </div>
  </main>
  ${renderSiteFooter()}
  <a class="wa-float" href="https://wa.me/919582918661?text=Hi%20Dhanuk%20Softwares%2C%20I%27d%20like%20to%20discuss%20an%20app%20project." target="_blank" rel="noopener" aria-label="WhatsApp Us — Chat with Dhanuk Softwares">
    ${WA_ICON_SVG}
    <span class="wa-float-label">WhatsApp Us</span>
  </a>
  <script src="/assets/agency.js?v=20261212v5" defer></script>
  <script>
    (function() {
      var input = document.getElementById('app-search');
      if (!input) return;
      var cards = Array.prototype.slice.call(document.querySelectorAll('[data-app-card]'));
      var url = new URL(window.location.href);
      var initialQ = (url.searchParams.get('q') || '').toLowerCase().trim();
      if (initialQ) input.value = initialQ;
      function applyFilter(q) {
        q = (q || '').toLowerCase().trim();
        var visible = 0;
        cards.forEach(function(c) {
          var hay = c.getAttribute('data-search') || '';
          var match = !q || hay.indexOf(q) !== -1;
          c.hidden = !match;
          if (match) visible++;
        });
        var existing = document.getElementById('no-results');
        if (q && visible === 0) {
          if (!existing) {
            var div = document.createElement('div');
            div.id = 'no-results';
            div.className = 'legal-card';
            div.style.marginTop = '1.25rem';
            div.style.textAlign = 'center';
            div.innerHTML = '<h2>No matches</h2><p>No apps match "<span id="qterm"></span>". Try a different search term.</p>';
            document.getElementById('apps-grid').after(div);
          }
          document.getElementById('qterm').textContent = q;
        } else if (existing) {
          existing.remove();
        }
        var newUrl = q ? '?q=' + encodeURIComponent(q) : window.location.pathname;
        window.history.replaceState({}, '', newUrl);
      }
      applyFilter(initialQ);
      var t;
      input.addEventListener('input', function() {
        clearTimeout(t);
        t = setTimeout(function() { applyFilter(input.value); }, 100);
      });
    })();
  </script>
</body>
</html>`;
}

function generateSitemap(apps, baseUrl, posts = []) {
  const urls = [
    { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'weekly', lastmod: TODAY },
    { loc: `${baseUrl}/apps/`, priority: '0.9', changefreq: 'weekly', lastmod: TODAY },
    { loc: `${baseUrl}/blog/`, priority: '0.9', changefreq: 'weekly', lastmod: TODAY },
    { loc: `${baseUrl}/privacy/`, priority: '0.3', changefreq: 'yearly', lastmod: TODAY },
    { loc: `${baseUrl}/terms/`, priority: '0.3', changefreq: 'yearly', lastmod: TODAY },
    { loc: `${baseUrl}/refund-policy/`, priority: '0.3', changefreq: 'yearly', lastmod: TODAY },
    { loc: `${baseUrl}/cookies/`, priority: '0.3', changefreq: 'yearly', lastmod: TODAY },
    { loc: `${baseUrl}/hire-us/`, priority: '0.9', changefreq: 'weekly', lastmod: TODAY },
    { loc: `${baseUrl}/portfolio/`, priority: '0.9', changefreq: 'weekly', lastmod: TODAY },
    { loc: `${baseUrl}/get-a-quote/`, priority: '0.8', changefreq: 'monthly', lastmod: TODAY },
    { loc: `${baseUrl}/contact-us/`, priority: '0.8', changefreq: 'monthly', lastmod: TODAY }
  ];
  for (const app of apps) {
    const appUrl = app.isTool && app.permalink ? `${baseUrl}${app.permalink}` : `${baseUrl}/apps/${app.slug}/`;
    urls.push({
      loc: appUrl,
      priority: app.isTool ? '0.8' : '0.8',
      changefreq: app.isTool ? 'weekly' : 'monthly',
      lastmod: app.lastUpdated || TODAY
    });
  }
  for (const post of posts) {
    urls.push({
      loc: `${baseUrl}/blog/${post.slug}/`,
      priority: '0.8',
      changefreq: 'monthly',
      lastmod: post.lastModified || post.publishedDate || TODAY
    });
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod || TODAY}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>`;
}

function generateRobots(baseUrl) {
  return `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /docs/

Sitemap: ${baseUrl}/sitemap.xml
`;
}

async function main() {
  console.log('Building dhanuksoftwares site...');

  rmrf(DIST);
  mkdirp(DIST);

  const rawApps = readJson(path.join(ROOT, 'apps.json'));
  const apps = migrateAll(rawApps);
  console.log(`${apps.length} apps loaded`);

  // Auto-fetch lastUpdated + developer from Play Store for any app with a Play Store URL
  console.log('  Auto-fetching from Play Store...');
  const playStoreDirty = await autoFetchFromPlayStore(apps);
  if (playStoreDirty) {
    fs.writeFileSync(path.join(ROOT, 'apps.json'), JSON.stringify(apps, null, 2) + '\n');
    console.log('  apps.json updated');
  }

  const usedSlugs = new Set();
  for (const app of apps) {
    if (!app.slug) app.slug = slugify(app.name);
    app.slug = ensureUnique(app.slug, usedSlugs);
    usedSlugs.add(app.slug);
  }

  // Blog pages: render individual post pages + blog catalog index
  const postsPath = path.join(ROOT, 'posts.json');
  const posts = fs.existsSync(postsPath) ? readJson(postsPath) : [];
  console.log(`${posts.length} blog posts loaded`);

  for (const app of apps) {
    if (app.isTool) continue;
    const related = apps
      .filter(a => a.slug !== app.slug && !a.isTool)
      .slice(0, 6)
      .map(a => ({ name: a.name, slug: a.slug, emoji: a.emoji, icon: a.icon, shortDesc: a.shortDesc, category: a.category }));
    const relatedPosts = posts
      .filter(p => p.relatedAppSlug && p.relatedAppSlug === app.slug)
      .slice(0, 3)
      .map(p => ({ slug: p.slug, title: p.title, description: p.description || p.tagline, category: p.category }));
    const html = renderApp(app, BASE_URL, related, relatedPosts);
    const outPath = path.join(DIST, 'apps', app.slug, 'index.html');
    writeFile(outPath, html);
    console.log(`  /apps/${app.slug}/`);
  }

  const appsIndexHtml = renderAppsIndex(apps, BASE_URL);
  writeFile(path.join(DIST, 'apps', 'index.html'), appsIndexHtml);
  console.log('  /apps/');

  const homeSrc = path.join(ROOT, 'index.html');
  if (fs.existsSync(homeSrc)) {
    let homeHtml = fs.readFileSync(homeSrc, 'utf8');
    homeHtml = injectHomeOrganization(homeHtml);
    homeHtml = injectHomeItemList(homeHtml, apps);
    homeHtml = injectHomeWebSiteSchema(homeHtml);
    homeHtml = injectHomeAppsList(homeHtml, apps);
    fs.writeFileSync(path.join(DIST, 'index.html'), homeHtml);
    console.log('  /');
  }

  const adminSrc = path.join(ROOT, 'docs', 'admin.html');
  if (fs.existsSync(adminSrc)) {
    const adminHtml = injectSecrets(fs.readFileSync(adminSrc, 'utf8'));
    mkdirp(path.join(DIST, 'admin'));
    fs.writeFileSync(path.join(DIST, 'admin/index.html'), adminHtml);
    mkdirp(path.join(DIST, 'docs'));
    fs.writeFileSync(path.join(DIST, 'docs/admin.html'), adminHtml);
    console.log('  /admin/ (no secrets in source — uses /api/login)');
  }

  const blogAdminSrc = path.join(ROOT, 'docs', 'blog-admin.html');
  if (fs.existsSync(blogAdminSrc)) {
    const blogAdminHtml = injectSecrets(fs.readFileSync(blogAdminSrc, 'utf8'));
    mkdirp(path.join(DIST, 'admin/blog'));
    fs.writeFileSync(path.join(DIST, 'admin/blog/index.html'), blogAdminHtml);
    mkdirp(path.join(DIST, 'docs'));
    fs.writeFileSync(path.join(DIST, 'docs/blog-admin.html'), blogAdminHtml);
    console.log('  /admin/blog/ (protected blog editor — uses /api/login)');
  }

  // IndexNow: copy key file(s) — matches <32-hex-chars>.txt pattern
  for (const f of fs.readdirSync(ROOT)) {
    if (/^[0-9a-f]{32}\.txt$/i.test(f)) {
      fs.copyFileSync(path.join(ROOT, f), path.join(DIST, f));
      console.log(`  /${f} (IndexNow key)`);
    }
  }

  for (const f of ['app-ads.txt', 'CNAME', 'apps.json', 'posts.json', 'og-banner.png', 'favicon.svg', 'apple-touch-icon.png', 'manifest.json']) {
    const src = path.join(ROOT, f);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(DIST, f));
    }
  }

  // SEO: Privacy / Terms / Cookies policy pages + Hire Us services page + Portfolio, Get a Quote & Contact Us (each becomes /<page>/index.html)
  for (const page of ['privacy', 'terms', 'cookies', 'refund-policy', 'hire-us', 'portfolio', 'get-a-quote', 'contact-us']) {
    const src = path.join(ROOT, `${page}.html`);
    if (fs.existsSync(src)) {
      const pageDir = path.join(DIST, page);
      mkdirp(pageDir);
      fs.copyFileSync(src, path.join(pageDir, 'index.html'));
      console.log(`  /${page}/`);
    }
  }

  // Also publish /contactus/ alias serving the exact Business & Contact Information page cleanly (HTTP 200)
  const contactSrc = path.join(ROOT, 'contact-us.html');
  if (fs.existsSync(contactSrc)) {
    const contactAliasDir = path.join(DIST, 'contactus');
    mkdirp(contactAliasDir);
    fs.copyFileSync(contactSrc, path.join(contactAliasDir, 'index.html'));
    console.log('  /contactus/ (alias)');
  }

  // SEO: Tool pages (docs/<page>.html → /<page>/index.html)
  for (const page of ['nvidia-nim-speed-test']) {
    const src = path.join(ROOT, 'docs', `${page}.html`);
    if (fs.existsSync(src)) {
      const pageDir = path.join(DIST, page);
      mkdirp(pageDir);
      fs.copyFileSync(src, path.join(pageDir, 'index.html'));
      console.log(`  /${page}/`);
    }
  }

  for (const dir of ['icons', 'screens', 'images', 'assets']) {
    const src = path.join(ROOT, dir);
    if (fs.existsSync(src)) {
      copyDir(src, path.join(DIST, dir));
    }
  }

  // Blog pages: render individual post pages + blog catalog index
  for (const post of posts) {
    const postHtml = renderBlogPost(post, BASE_URL, apps);
    const postOutDir = path.join(DIST, 'blog', post.slug);
    writeFile(path.join(postOutDir, 'index.html'), postHtml);
    console.log(`  /blog/${post.slug}/`);
  }

  if (posts.length > 0) {
    const blogIndexHtml = renderBlogIndex(posts, BASE_URL);
    writeFile(path.join(DIST, 'blog', 'index.html'), blogIndexHtml);
    console.log('  /blog/');
  }

  const sitemap = generateSitemap(apps, BASE_URL, posts);
  writeFile(path.join(DIST, 'sitemap.xml'), sitemap);
  console.log('  /sitemap.xml');

  const robots = generateRobots(BASE_URL);
  writeFile(path.join(DIST, 'robots.txt'), robots);
  console.log('  /robots.txt');

  const headers = generateHeaders();
  writeFile(path.join(DIST, '_headers'), headers);
  console.log('  /_headers');

  const redirects = generateRedirects(apps, posts);
  writeFile(path.join(DIST, '_redirects'), redirects);
  console.log('  /_redirects');

  const fourOhFour = generate404Html(apps);
  writeFile(path.join(DIST, '404.html'), fourOhFour);
  console.log('  /404.html');

  console.log('Build complete -> dist/');
}

function generate404Html(apps) {
  const suggestions = (apps || []).filter(a => !a.isTool).slice(0, 4).map(a => `
        <a class="app-card" href="/apps/${escapeHtml(a.slug)}/">
          ${a.icon ? `<img class="app-icon-img" src="${escapeHtml(a.icon)}" alt="${escapeHtml(a.name)}" loading="lazy" width="52" height="52"/>` : `<div class="app-emoji">${escapeHtml(a.emoji || '📱')}</div>`}
          <div class="app-name">${escapeHtml(a.name)}</div>
          <div class="app-footer"><span class="app-tag">${escapeHtml(a.category || 'Android')}</span></div>
        </a>`).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Page Not Found · Dhanuk Softwares</title>
  <meta name="description" content="The page you're looking for doesn't exist. Browse our work, apps, or head back home."/>
  <meta name="robots" content="noindex, nofollow"/>
  <link rel="canonical" href="${BASE_URL}/"/>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg"/>
  <link rel="apple-touch-icon" href="/apple-touch-icon.png"/>
  <link rel="manifest" href="/manifest.json"/>
  <meta name="theme-color" content="#2B1B4D"/>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet"/>
  <link rel="stylesheet" href="/assets/agency.css?v=20261212v5"/>
</head>
<body>
  <a href="#main" class="skip-link visually-hidden">Skip to content</a>
  ${renderSiteHeader()}
  <main id="main" class="error-hero">
    <div class="wrap">
      <div class="error-code">4<span>0</span>4</div>
      <h1 class="h-section" style="margin-block-end:0.75rem;">This page doesn't exist</h1>
      <p class="lead-copy" style="margin-inline:auto; margin-block-end:1.85rem;">The link may have moved or been updated. Explore our agency work, live apps, or get a quote below.</p>
      <div class="btn-row" style="justify-content:center; margin-block-end:3rem;">
        <a class="btn btn-plum" href="/">&larr; Back to Home</a>
        <a class="btn btn-coral" href="/portfolio/">View Portfolio</a>
        <a class="btn btn-wa" href="https://wa.me/919582918661" target="_blank" rel="noopener">WhatsApp Us</a>
      </div>
      ${suggestions ? `<div style="text-align:start;"><h2 class="h-card" style="margin-block-end:1rem;">Popular Apps from Dhanuk Softwares</h2><div class="apps-grid">${suggestions}</div></div>` : ''}
    </div>
  </main>
  ${renderSiteFooter()}
  <script src="/assets/agency.js?v=20261212v5" defer></script>
</body>
</html>
`;
}

function generateHeaders() {
  return `/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(), microphone=(), camera=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  Content-Security-Policy: default-src 'self'; img-src 'self' data: https:; script-src 'self' 'unsafe-inline' https://*.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https:; frame-ancestors 'none'

# SEO: cache homepage and apps index for 5 minutes — cuts TTFB from ~500ms to <100ms for repeat visitors
# Admin/docs always revalidate so admin edits show immediately
/
  Cache-Control: public, max-age=300, must-revalidate

/index.html
  Cache-Control: public, max-age=300, must-revalidate

/apps/
  Cache-Control: public, max-age=300, must-revalidate

/apps/*
  Cache-Control: public, max-age=3600, must-revalidate

/blog/
  Cache-Control: public, max-age=300, must-revalidate

/blog/*
  Cache-Control: public, max-age=3600, must-revalidate

/hire-us/
  Cache-Control: public, max-age=300, must-revalidate

/portfolio/
  Cache-Control: public, max-age=300, must-revalidate

/get-a-quote/
  Cache-Control: public, max-age=300, must-revalidate

/refund-policy/
  Cache-Control: public, max-age=86400, must-revalidate

/contact-us/
  Cache-Control: public, max-age=300, must-revalidate

/contactus/
  Cache-Control: public, max-age=300, must-revalidate

/privacy/
  Cache-Control: public, max-age=86400, must-revalidate

/terms/
  Cache-Control: public, max-age=86400, must-revalidate

/cookies/
  Cache-Control: public, max-age=86400, must-revalidate

/nvidia-nim-speed-test/
  Cache-Control: public, max-age=300, must-revalidate

/admin/*
  Cache-Control: public, max-age=0, must-revalidate
  X-Robots-Tag: noindex, nofollow

/docs/*
  Cache-Control: public, max-age=0, must-revalidate
  X-Robots-Tag: noindex, nofollow

/apps.json
  Cache-Control: public, max-age=300, must-revalidate

/assets/*
  Cache-Control: public, max-age=604800, must-revalidate
`;
}

function generateRedirects(apps, posts = []) {
  // Track which app slugs were ever published so we can 301 stale URLs.
  // We don't have this history, but we can redirect slugs that AREN'T in current apps.json
  // and that we know were historical: focus-app, quick-scan, photo-editor (the old 4).
  // AstroPrerna is in current apps.json so it must NOT be in the redirect list (otherwise
  // it 301s instead of serving the real per-app page).
  const currentSlugs = new Set((apps || []).map(a => a.slug));
  const historicalSlugs = ['focus-app', 'quick-scan', 'photo-editor'];
  const staleRedirects = historicalSlugs
    .filter(slug => !currentSlugs.has(slug))
    .map(slug => `/apps/${slug}/  /apps/  301`)
    .join('\n');

  // Renamed URLs (PicFix Pro -> PhotoDoctor Pro, Nov 2026). The old paths are no longer
  // built, so a 301 keeps inbound links and search rankings alive. Each rule is only
  // emitted when its destination exists in this build, so we never redirect into a 404.
  // Both the slash and no-slash forms are listed because _redirects matches exactly.
  const currentPostSlugs = new Set((posts || []).map(p => p.slug));
  const renamedRedirects = [
    { from: '/apps/picfix-pro-photo-editor/', to: '/apps/photodoctor-pro-photo-editor/', ok: currentSlugs.has('photodoctor-pro-photo-editor') },
    { from: '/blog/photo-object-remover-free-app-picfix-pro/', to: '/blog/photo-object-remover-free-app-photodoctor-pro/', ok: currentPostSlugs.has('photo-object-remover-free-app-photodoctor-pro') }
  ]
    .filter(r => r.ok)
    .map(r => `${r.from}  ${r.to}  301\n${r.from.slice(0, -1)}  ${r.to}  301`)
    .join('\n');

  return `# SEO: 301 redirect www → non-www (fixes duplicate content, canonical mismatch, Bing crawl issue)
https://www.dhanuksoftwares.com/* https://dhanuksoftwares.com/:splat 301

/admin /admin/ 301

# SEO: 301 renamed URLs (PicFix Pro -> PhotoDoctor Pro)
${renamedRedirects}

# SEO: 301 redirect stale per-app URLs (apps that no longer exist in apps.json) → /apps/
${staleRedirects}
`;
}

function injectSecrets(html) {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    console.warn('  ⚠ ADMIN_PASSWORD not set — admin login will not work');
  }
  return html.replace(/__ADMIN_PASSWORD__/g, adminPassword || '');
}

function injectHomeItemList(html, apps) {
  if (apps.length === 0) {
    return html.replace(
      /<script type="application\/ld\+json" id="apps-jsonld"><\/script>\s*/,
      ''
    );
  }
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Dhanuk Softwares — Apps Catalog',
    itemListElement: apps.map((app, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: app.isTool && app.permalink ? `${BASE_URL}${app.permalink}` : `${BASE_URL}/apps/${app.slug}/`,
      name: app.name || ''
    }))
  };
  const json = JSON.stringify(itemList, null, 2).replace(/</g, '\\u003c');
  return html.replace(
    /<script type="application\/ld\+json" id="apps-jsonld"><\/script>/,
    `<script type="application/ld+json">${json}</script>`
  );
}

function injectHomeOrganization(html) {
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${BASE_URL}/#organization`,
    name: 'Dhanuk Softwares',
    alternateName: 'Dhanuk Software Studio',
    url: BASE_URL + '/',
    logo: {
      '@type': 'ImageObject',
      url: `${BASE_URL}/og-banner.png`,
      width: 1200,
      height: 630
    },
    image: `${BASE_URL}/og-banner.png`,
    description: 'Dhanuk Softwares is a global website and mobile app development agency trusted by 50+ clients worldwide. We design and engineer custom websites, e-commerce storefronts, and mobile apps.',
    email: 'sales@dhanuksoftwares.com',
    telephone: '+91-95829-18661',
    foundingDate: '2024',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Balesh Yadav Building, Wazidpur Rasoolpur, B Block, Sector 63',
      addressLocality: 'Noida',
      addressRegion: 'Uttar Pradesh',
      postalCode: '201309',
      addressCountry: 'IN'
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'sales',
        telephone: '+91-95829-18661',
        email: 'sales@dhanuksoftwares.com',
        availableLanguage: ['English', 'Hindi']
      },
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: 'support@dhanuksoftwares.com',
        availableLanguage: ['English', 'Hindi']
      }
    ],
    founder: {
      '@type': 'Person',
      name: 'Aasheesh Singh',
      jobTitle: 'Founder & Lead Engineer'
    },
    areaServed: 'Worldwide',
    knowsAbout: ['Website Development', 'Mobile App Development', 'UI/UX Design', 'E-Commerce Development', 'Shopify', 'WooCommerce', 'Next.js', 'Flutter', 'Android Development', 'Kotlin', 'AI Integration', 'Cloudflare Pages'],
    sameAs: [
      'https://x.com/dhanuksoftwares',
      'https://www.instagram.com/dhanuksoftwares/',
      'https://github.com/aasheesh333',
      'https://www.linkedin.com/company/dhanuksoftwares'
    ]
  };
  const json = JSON.stringify(org, null, 2).replace(/</g, '\\u003c');
  return html.replace(
    /<script type="application\/ld\+json" id="org-jsonld"><\/script>/,
    `<script type="application/ld+json">${json}</script>`
  );
}

function injectHomeWebSiteSchema(html) {
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${BASE_URL}/#website`,
    name: 'Dhanuk Softwares',
    url: BASE_URL + '/',
    description: 'Dhanuk Softwares is a global website and mobile app development agency trusted by 50+ clients worldwide, plus an in-house studio with 10+ live apps on Google Play.',
    inLanguage: 'en',
    publisher: {
      '@id': `${BASE_URL}/#organization`
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${BASE_URL}/apps/?q={search_term_string}`
      },
      'query-input': 'required name=search_term_string'
    }
  };
  const json = JSON.stringify(website, null, 2).replace(/</g, '\\u003c');
  return html.replace(
    /<script type="application\/ld\+json" id="site-jsonld"><\/script>/,
    `<script type="application/ld+json">${json}</script>`
  );
}

function injectHomeAppsList(html, apps) {
  // SEO: server-side render the #app-count-stat value + a <noscript> list of all apps
  // so crawlers and JS-disabled users see the apps without needing JS execution.
  if (apps.length === 0) {
    // Empty state — replace loading placeholder with a search-engine-readable message
    return html
      .replace(/<(div|span) class="stat-num" id="app-count-stat">[^<]*<\/\1>/, '<$1 class="stat-num" id="app-count-stat">0</$1>')
      .replace(/<div class="apps-loading loading-pulse">Loading apps[^<]*<\/div>/,
        '<div class="empty-state-block"><p>No apps published yet — check back soon.</p></div>');
  }

  // SSR count in stats box
  html = html.replace(/<(div|span) class="stat-num" id="app-count-stat">[^<]*<\/\1>/,
    `<$1 class="stat-num" id="app-count-stat">${apps.length}+</$1>`);

  // SSR noscript + JS-rendered cards
  const cards = apps.map(a => {
    const href = a.isTool && a.permalink ? a.permalink : `/apps/${a.slug}/`;
    return `<a class="app-card" href="${href}">
      ${a.icon ? `<img class="app-icon-img" src="${escapeHtml(normalizeIconUrl(a.icon))}" alt="${escapeHtml(a.name)}" loading="lazy" width="56" height="56"/>` : `<div class="app-emoji">${escapeHtml(a.emoji || '📱')}</div>`}
      <div class="app-name">${escapeHtml(a.name)}</div>
      <div class="app-desc">${escapeHtml(a.shortDesc || '')}</div>
      <div class="app-footer"><span class="app-tag">${escapeHtml(a.category || a.tag || 'Android')}</span></div>
    </a>`;
  }).join('\n    ');

  return html.replace(
    /<div class="apps-loading loading-pulse">Loading apps[^<]*<\/div>/,
    `${cards}\n    <noscript><p style="text-align:center;color:var(--muted);padding:2rem;">JavaScript is required to display the app cards dynamically. <a href="/apps/">View all apps</a>.</p></noscript>`
  );
}

main().catch(e => { console.error(e); process.exit(1); });
