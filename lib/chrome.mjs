// Shared unified header, real Dhanuk Softwares logo SVG, and footer chrome
// Used across generated pages (Apps Index, App Detail pages, Blog Index, Blog Posts, 404)
// so 100% of the site shares the exact same Plum / Cream / Coral / Gold brand identity.

export const WA_ICON_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2m0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.24-8.23 4.54 0 8.23 3.69 8.23 8.23 0 4.54-3.69 8.24-8.22 8.24m4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.78.97-.14.17-.29.19-.53.07-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29"/></svg>`;

export function renderLogoSvg(inverted = false) {
  const bg = inverted ? '#FFF4E0' : '#2B1B4D';
  const stroke = inverted ? '#2B1B4D' : '#FFF4E0';
  return `<svg class="dhanuk-logo-mark" viewBox="0 0 320 320" width="38" height="38" aria-hidden="true"><circle cx="160" cy="160" r="160" fill="${bg}"/><circle cx="146" cy="186" r="62" fill="none" stroke="${stroke}" stroke-width="32"/><rect x="192" y="76" width="32" height="188" rx="4" fill="${stroke}"/><circle cx="146" cy="186" r="20" fill="#FF6B57"/></svg>`;
}

export function renderSiteHeader(active = '') {
  const cur = (k) => (active === k ? ' aria-current="page"' : '');
  return `<header class="site-header">
  <div class="wrap nav-inner">
    <a class="brand-lockup" href="/">
      ${renderLogoSvg(false)}
      <span class="brand-words">
        <span class="brand-name">Dhanuk</span>
        <span class="brand-sub">SOFTWARES</span>
      </span>
    </a>
    <nav aria-label="Primary">
      <ul class="nav-links">
        <li><a href="/portfolio/"${cur('work')}>Work</a></li>
        <li><a href="/hire-us/"${cur('services')}>Services</a></li>
        <li><a href="/apps/"${cur('apps')}>Apps</a></li>
        <li><a href="/blog/"${cur('blog')}>Blog</a></li>
      </ul>
    </nav>
    <div class="nav-actions">
      <a class="nav-wa-pill" href="https://wa.me/919582918661?text=Hi%20Dhanuk%20Softwares%2C%20I%27d%20like%20to%20discuss%20a%20website%20or%20app%20project." target="_blank" rel="noopener">
        ${WA_ICON_SVG}
        <span>WhatsApp</span>
      </a>
      <a class="btn btn-coral btn-sm nav-quote-btn" href="/get-a-quote/">Get a Quote</a>
      <button class="nav-toggle" id="nav-toggle" type="button" aria-controls="mobile-drawer" aria-expanded="false" aria-label="Toggle menu">
        <span class="nav-toggle-bar"></span>
        <span class="nav-toggle-bar"></span>
        <span class="nav-toggle-bar"></span>
      </button>
    </div>
  </div>
  <div class="mobile-drawer" id="mobile-drawer">
    <ul>
      <li><a href="/">Home</a></li>
      <li><a href="/portfolio/">Work &amp; Case Studies</a></li>
      <li><a href="/hire-us/">Services &amp; Pricing</a></li>
      <li><a href="/apps/">Our Play Store Apps</a></li>
      <li><a href="/blog/">Blog &amp; Guides</a></li>
      <li><a href="/get-a-quote/">Get a Free Quote</a></li>
    </ul>
    <div class="drawer-ctas">
      <a class="btn btn-wa btn-sm" href="https://wa.me/919582918661?text=Hi%20Dhanuk%20Softwares%2C%20I%27d%20like%20a%20project%20quote." target="_blank" rel="noopener">${WA_ICON_SVG} WhatsApp +91 95829 18661</a>
      <a class="btn btn-plum btn-sm" href="mailto:sales@dhanuksoftwares.com?subject=Project%20Quote%20%E2%80%94%20Dhanuk%20Softwares">Email sales@dhanuksoftwares.com</a>
    </div>
  </div>
</header>`;
}

export function renderSiteFooter() {
  return `<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div class="footer-col">
        <a class="brand-lockup brand-inverted" href="/">
          ${renderLogoSvg(true)}
          <span class="brand-words">
            <span class="brand-name">Dhanuk</span>
            <span class="brand-sub">SOFTWARES</span>
          </span>
        </a>
        <p class="footer-about">
          A studio that gives a damn about what it builds. Global website &amp; mobile app development agency trusted by 100+ clients worldwide — GST &amp; MSME registered.
        </p>
        <div class="footer-socials" aria-label="Social media">
          <a href="https://x.com/dhanuksoftwares" target="_blank" rel="noopener">X / Twitter</a>
          <a href="https://www.instagram.com/dhanuksoftwares/" target="_blank" rel="noopener">Instagram</a>
          <a href="https://github.com/aasheesh333" target="_blank" rel="noopener">GitHub</a>
        </div>
      </div>
      <div class="footer-col">
        <h2>Agency</h2>
        <ul>
          <li><a href="/">Home</a></li>
          <li><a href="/portfolio/">Work &amp; Case Studies</a></li>
          <li><a href="/hire-us/">Services &amp; Pricing</a></li>
          <li><a href="/get-a-quote/">Get a Free Quote</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h2>Products &amp; Legal</h2>
        <ul>
          <li><a href="/apps/">Our Play Store Apps</a></li>
          <li><a href="/blog/">Blog &amp; Guides</a></li>
          <li><a href="/nvidia-nim-speed-test/">NVIDIA NIM Speed Test</a></li>
          <li><a href="/privacy/">Privacy Policy</a></li>
          <li><a href="/terms/">Terms of Service</a></li>
          <li><a href="/cookies/">Cookies Policy</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h2>Direct Desk</h2>
        <ul>
          <li><a href="https://wa.me/919582918661" target="_blank" rel="noopener">WhatsApp: +91 95829 18661</a></li>
          <li><a href="mailto:sales@dhanuksoftwares.com">Sales: sales@dhanuksoftwares.com</a></li>
          <li><a href="mailto:support@dhanuksoftwares.com">App Support: support@dhanuksoftwares.com</a></li>
          <li><span>Noida, India &middot; Serving Worldwide</span></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <p>&copy; <span data-year id="footer-year">2026</span> <strong>Dhanuk Softwares</strong>. All rights reserved. &middot; GST &amp; MSME Registered &middot; Built in India for the World.</p>
      <p>Dhanuk Softwares is operated by Aasheesh Singh (Proprietor).</p>
      <p>100+ Global Clients &middot; Fixed Quotes in 24 Hours</p>
    </div>
  </div>
</footer>`;
}
