import fs from 'node:fs';
import path from 'node:path';
import { sanitizeRichText } from './render.mjs';
import { renderSiteHeader, renderSiteFooter, WA_ICON_SVG } from './chrome.mjs';

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDate(isoStr) {
  if (!isoStr) return '';
  const date = new Date(isoStr);
  if (isNaN(date.getTime())) return isoStr;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function normalizeBlogBucket(category) {
  const c = String(category || '').toLowerCase();
  if (c.includes('ai')) return 'ai';
  if (c.includes('productiv')) return 'productivity';
  if (c.includes('photo') || c.includes('music') || c.includes('audio')) return 'creative';
  if (c.includes('finance') || c.includes('educat')) return 'utility';
  return 'guides';
}

export function renderBlogPost(post, baseUrl, apps = []) {
  const templatePath = path.join(process.cwd(), 'blog-template.html');
  const template = fs.readFileSync(templatePath, 'utf8');

  const canonicalUrl = `${baseUrl}/blog/${post.slug}/`;
  const formattedPublishedDate = formatDate(post.publishedDate);
  const keywords = (post.tags || []).join(', ');
  const coverImage = post.coverImage || `${baseUrl}/og-banner.png`;

  const initials = (post.author || 'DS')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isFounderAuthor = /aasheesh/i.test(post.author || '');
  const authorAvatarHtml = isFounderAuthor
    ? `<img src="/assets/aasheesh-singh.webp" alt="${escapeHtml(post.author || 'Aasheesh Singh')}" width="50" height="50" loading="lazy"/>`
    : escapeHtml(initials);

  const articleTags = (post.tags || [])
    .map(tag => `  <meta property="article:tag" content="${escapeHtml(tag)}"/>`)
    .join('\n');

  const tagsPills = (post.tags || [])
    .map(tag => `<span class="blog-tag-pill">#${escapeHtml(tag)}</span>`)
    .join('\n    ');

  let featuredAppBanner = '';
  if (post.relatedAppSlug) {
    const relatedApp = apps.find(a => a.slug === post.relatedAppSlug);
    if (relatedApp) {
      const appUrl = relatedApp.isTool ? `${baseUrl}/${relatedApp.slug}/` : `${baseUrl}/apps/${relatedApp.slug}/`;
      const icon = relatedApp.icon
        ? `<img class="featured-app-icon" src="${escapeHtml(relatedApp.icon)}" alt="${escapeHtml(relatedApp.name)} icon" width="56" height="56" loading="lazy"/>`
        : `<div class="featured-app-icon" style="display:grid;place-items:center;font-size:1.75rem;background:var(--cream);">${escapeHtml(relatedApp.emoji || '📱')}</div>`;
      featuredAppBanner = `
  <aside class="featured-app-banner">
    <div class="featured-app-info">
      ${icon}
      <div>
        <div class="featured-app-name">${escapeHtml(relatedApp.name)}</div>
        <div class="featured-app-desc">${escapeHtml(relatedApp.shortDesc || relatedApp.tagline || '')}</div>
      </div>
    </div>
    <a class="btn btn-plum btn-sm" href="${appUrl}">Get The App &rarr;</a>
  </aside>`;
    }
  }

  let faqHtml = '';
  if (Array.isArray(post.faq) && post.faq.length > 0) {
    const faqItems = post.faq.map(item => {
      const q = item.q || item.question || '';
      const a = item.a || item.answer || '';
      return `
      <details>
        <summary>${escapeHtml(q)}</summary>
        <div class="faq-answer">${escapeHtml(a)}</div>
      </details>`;
    }).join('\n');

    faqHtml = `
  <section class="blog-faq" style="margin-block-start:2.75rem;" aria-labelledby="post-faq-heading">
    <h2 id="post-faq-heading" class="h-card" style="margin-block-end:1rem;">Frequently Asked Questions</h2>
    <div class="faq-list">
      ${faqItems}
    </div>
  </section>`;
  }

  const blogPostingSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": canonicalUrl
    },
    "headline": post.title,
    "description": post.description,
    "image": [coverImage],
    "datePublished": post.publishedDate,
    "dateModified": post.lastModified || post.publishedDate,
    "author": {
      "@type": "Person",
      "name": post.author,
      "url": `${baseUrl}/#about`
    },
    "publisher": {
      "@type": "Organization",
      "name": "Dhanuk Softwares",
      "logo": {
        "@type": "ImageObject",
        "url": `${baseUrl}/og-banner.png`
      }
    },
    "articleSection": post.category || "Technology",
    "keywords": keywords
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": `${baseUrl}/`
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Blog",
        "item": `${baseUrl}/blog/`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": post.title,
        "item": canonicalUrl
      }
    ]
  };

  let faqSchema = null;
  if (Array.isArray(post.faq) && post.faq.length > 0) {
    faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": post.faq.map(item => ({
        "@type": "Question",
        "name": item.q || item.question || '',
        "acceptedAnswer": {
          "@type": "Answer",
          "text": item.a || item.answer || ''
        }
      }))
    };
  }

  let html = template
    .replace(/\{\{siteHeader\}\}/g, renderSiteHeader('blog'))
    .replace(/\{\{siteFooter\}\}/g, renderSiteFooter())
    .replace(/\{\{waIconSvg\}\}/g, WA_ICON_SVG)
    .replace(/\{\{title\}\}/g, escapeHtml(post.title))
    .replace(/\{\{tagline\}\}/g, escapeHtml(post.tagline || ''))
    .replace(/\{\{description\}\}/g, escapeHtml(post.description || ''))
    .replace(/\{\{canonicalUrl\}\}/g, canonicalUrl)
    .replace(/\{\{coverImage\}\}/g, coverImage)
    .replace(/\{\{publishedDate\}\}/g, escapeHtml(post.publishedDate))
    .replace(/\{\{lastModified\}\}/g, escapeHtml(post.lastModified || post.publishedDate))
    .replace(/\{\{formattedPublishedDate\}\}/g, escapeHtml(formattedPublishedDate))
    .replace(/\{\{author\}\}/g, escapeHtml(post.author || 'Dhanuk Softwares'))
    .replace(/\{\{authorInitials\}\}/g, escapeHtml(initials))
    .replace(/\{\{authorAvatarHtml\}\}/g, authorAvatarHtml)
    .replace(/\{\{category\}\}/g, escapeHtml(post.category || 'Android'))
    .replace(/\{\{readTime\}\}/g, escapeHtml(post.readTime || '5 min read'))
    .replace(/\{\{keywords\}\}/g, escapeHtml(keywords))
    .replace(/\{\{articleTags\}\}/g, articleTags)
    .replace(/\{\{tagsPills\}\}/g, tagsPills)
    .replace(/\{\{featuredAppBanner\}\}/g, featuredAppBanner)
    .replace(/\{\{contentHtml\}\}/g, sanitizeRichText(post.contentHtml || ''))
    .replace(/\{\{faqHtml\}\}/g, faqHtml)
    .replace(/\{\{schemaBlogPosting\}\}/g, JSON.stringify(blogPostingSchema, null, 2))
    .replace(/\{\{schemaBreadcrumb\}\}/g, JSON.stringify(breadcrumbSchema, null, 2));

  if (faqSchema) {
    html = html.replace(/\{\{#if schemaFAQ\}\}([\s\S]*?)\{\{\/if\}\}/g, (match, p1) => {
      return p1.replace(/\{\{schemaFAQ\}\}/g, JSON.stringify(faqSchema, null, 2));
    });
  } else {
    html = html.replace(/\{\{#if schemaFAQ\}\}[\s\S]*?\{\{\/if\}\}/g, '');
  }

  return html;
}

export function renderBlogIndex(posts, baseUrl) {
  const bucketLabels = [
    { id: 'all', label: 'All Articles' },
    { id: 'ai', label: 'AI & Tools' },
    { id: 'productivity', label: 'Productivity' },
    { id: 'creative', label: 'Photo & Audio' },
    { id: 'utility', label: 'Finance & Exams' },
    { id: 'guides', label: 'App Guides' }
  ];

  const usedBuckets = new Set(posts.map(p => normalizeBlogBucket(p.category)));
  const filterPillsHtml = bucketLabels
    .filter(b => b.id === 'all' || usedBuckets.has(b.id))
    .map(b => `<button type="button" class="filter-pill" role="tab" aria-selected="${b.id === 'all' ? 'true' : 'false'}" data-blog-cat="${b.id}">${b.label}</button>`)
    .join('\n          ');

  const cards = posts.map(post => {
    const postUrl = `${baseUrl}/blog/${post.slug}/`;
    const formattedDate = formatDate(post.publishedDate);
    const bucket = normalizeBlogBucket(post.category);
    const searchIndex = `${post.title || ''} ${post.description || ''} ${post.tagline || ''} ${post.category || ''} ${(post.tags || []).join(' ')}`.toLowerCase();

    return `
    <article class="blog-card" data-blog-card data-category="${bucket}" data-search="${escapeHtml(searchIndex)}">
      <div class="blog-card-top">
        <span class="blog-badge">${escapeHtml(post.category || 'General')}</span>
        <span class="blog-read-time">${escapeHtml(post.readTime || '5 min read')}</span>
      </div>
      <h2><a href="${postUrl}">${escapeHtml(post.title)}</a></h2>
      <p>${escapeHtml(post.description || post.tagline || '')}</p>
      <div class="blog-card-foot">
        <span>By ${escapeHtml(post.author || 'Dhanuk Softwares')} &middot; <time datetime="${escapeHtml(post.publishedDate || '')}">${escapeHtml(formattedDate)}</time></span>
        <a class="blog-read-more" href="${postUrl}">Read More &rarr;</a>
      </div>
    </article>`;
  }).join('\n');

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": "Dhanuk Softwares Blog",
    "description": "Guides, productivity tips, AI engineering insights, and tutorials on apps & software built by Dhanuk Softwares.",
    "url": `${baseUrl}/blog/`,
    "publisher": {
      "@type": "Organization",
      "name": "Dhanuk Softwares",
      "logo": `${baseUrl}/og-banner.png`
    }
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Blog - Android Tips, Productivity & App Guides | Dhanuk Softwares</title>
  <meta name="description" content="Explore expert articles, AI insights, productivity workflows, and app guides from Dhanuk Softwares."/>
  <meta name="keywords" content="Dhanuk Softwares Blog, Android app guides, productivity tips, AI tools, mobile app engineering"/>
  <meta name="robots" content="index, follow, max-image-preview:large"/>
  <link rel="canonical" href="${baseUrl}/blog/"/>
  <link rel="alternate" hreflang="x-default" href="${baseUrl}/blog/"/>
  <link rel="alternate" hreflang="en" href="${baseUrl}/blog/"/>

  <!-- Open Graph -->
  <meta property="og:title" content="Dhanuk Softwares Blog"/>
  <meta property="og:description" content="Explore expert articles, AI insights, productivity workflows, and app guides from Dhanuk Softwares."/>
  <meta property="og:url" content="${baseUrl}/blog/"/>
  <meta property="og:type" content="website"/>
  <meta property="og:site_name" content="Dhanuk Softwares"/>
  <meta property="og:image" content="${baseUrl}/og-banner.png"/>

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image"/>
  <meta name="twitter:site" content="@dhanuksoftwares"/>
  <meta name="twitter:title" content="Dhanuk Softwares Blog"/>
  <meta name="twitter:description" content="Explore expert articles, productivity workflows, and app guides from Dhanuk Softwares."/>
  <meta name="twitter:image" content="${baseUrl}/og-banner.png"/>

  <link rel="icon" type="image/svg+xml" href="/favicon.svg"/>
  <link rel="apple-touch-icon" href="/apple-touch-icon.png"/>
  <link rel="manifest" href="/manifest.json"/>
  <meta name="theme-color" content="#2B1B4D"/>

  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet"/>
  <link rel="stylesheet" href="/assets/agency.css?v=20261212v5"/>

  <script type="application/ld+json">
${JSON.stringify(collectionSchema, null, 2)}
  </script>
</head>
<body>

<a href="#blog-list" class="skip-link visually-hidden">Skip to articles</a>

${renderSiteHeader('blog')}

<section class="blog-hero-band">
  <div class="wrap">
    <div class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Dhanuk Knowledge Base &middot; ${posts.length} Articles</div>
    <h1 class="h-display" style="color:var(--cream); max-inline-size:28ch; margin-block-end:0.85rem;">
      Engineering notes, <span class="serif-accent" style="color:var(--gold);">guides &amp; playbooks.</span>
    </h1>
    <p class="lead-copy" style="color:var(--ink-muted);">
      Actionable tutorials on AI tools, productivity workflows, photo &amp; audio processing, and mobile apps engineered at Dhanuk Softwares.
    </p>
  </div>
</section>

<main id="blog-list" class="section">
  <div class="wrap">
    <div class="blog-search-bar" data-blog-filter>
      <input type="search" id="blog-search" class="blog-search-input" placeholder="Search articles by topic, app, or keyword..." aria-label="Search blog articles"/>
      <div class="filter-pills" role="tablist" aria-label="Filter articles by topic">
        ${filterPillsHtml}
      </div>
      <div id="blog-result-count" style="font-family:var(--font-mono); font-size:0.8rem; color:var(--muted);" aria-live="polite">${posts.length} articles shown</div>
    </div>

    <div class="blog-grid-page">
      ${cards}
    </div>

    <aside class="post-agency-cta" style="margin-block-start:3.5rem;" aria-label="Hire Dhanuk Softwares">
      <div class="eyebrow" style="margin:0; color:var(--gold);">Have an App or Website Idea?</div>
      <h2>Partner with the engineering team behind these products.</h2>
      <p>50+ clients served. Fixed quotes in 24 hours on WhatsApp (+91 95829 18661) or sales@dhanuksoftwares.com.</p>
      <div class="btn-row">
        <a class="btn btn-wa btn-sm" href="https://wa.me/919582918661?text=Hi%20Dhanuk%20Softwares%2C%20I%27d%20like%20to%20discuss%20a%20project." target="_blank" rel="noopener">WhatsApp +91 95829 18661</a>
        <a class="btn btn-gold btn-sm" href="/get-a-quote/">Get a Free Quote &rarr;</a>
      </div>
    </aside>
  </div>
</main>

${renderSiteFooter()}

<a class="wa-float" href="https://wa.me/919582918661?text=Hi%20Dhanuk%20Softwares%2C%20I%27d%20like%20to%20discuss%20a%20project." target="_blank" rel="noopener" aria-label="WhatsApp Us — Chat with Dhanuk Softwares">
  ${WA_ICON_SVG}
  <span class="wa-float-label">WhatsApp Us</span>
</a>

<script src="/assets/agency.js?v=20261212v5" defer></script>
</body>
</html>`;
}
