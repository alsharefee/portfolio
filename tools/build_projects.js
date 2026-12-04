const fs = require('fs');
const path = require('path');

const projectsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'projects.json'), 'utf8'));
const list = [];
projectsData.forEach(cat => cat.items.forEach(item => list.push({ ...item, category: cat.category })));

// Sort by year descending (newest first)
list.sort((a, b) => parseInt(b.year, 10) - parseInt(a.year, 10));

// First, read all bodies from existing files before any file is rewritten
const bodies = new Map();
list.forEach(p => {
  const content = fs.readFileSync(p.href, 'utf8');
  const startMark = '<div class="project-body prose">';
  const endMark = '<!-- Pagination: Previous / Next Project -->';
  const startIdx = content.indexOf(startMark);
  const endIdx = content.indexOf(endMark);
  if (startIdx === -1 || endIdx === -1) {
    throw new Error(`Markers not found in ${p.href}`);
  }
  const body = content.slice(startIdx + startMark.length, endIdx).trim().replace(/<\/div>\s*$/, '').trim();
  bodies.set(p.href, body);
});

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getCleanTitle(p) {
  if (p.href.includes('project-cassini-hackathon-space-for-water.html')) {
    return 'WaterSim — Satellite Data Visualization';
  }
  if (p.title.includes('AR Business Car Logo')) {
    return 'AR Business Card Logo';
  }
  if (p.title.includes('"The" Savior')) {
    return 'The Savior: A Game Jam Game';
  }
  return p.title;
}

function getPrimaryStack(p, tags) {
  if (p.role) return p.role;
  const lowerTags = tags.map(t => t.toLowerCase());
  const has = name => lowerTags.includes(name);
  if (has('unreal engine') && (has('plugin') || has('c++'))) {
    return 'Creative Technologist · UE5 C++ Spatial UI';
  }
  if (has('sports-tech')) return 'Creative Technologist · Real-Time VR Telemetry';
  if (has('unreal engine')) return 'XR Prototyper · Unreal Engine 5';
  if (has('unity (javascript)')) return 'Creator · Unity Mobile Experience';
  if (has('dots')) return 'Creative Technologist · Unity DOTS / ECS';
  if (has('apple arkit') || has('easyar sdk') || has('vuforia sdk') || has('ar')) {
    return 'XR Prototyper · Unity (C#) & AR';
  }
  if (has('vr')) return 'Creative Technologist · Spatial & VR';
  if (has('game jam')) return 'Creative Technologist · Rapid Prototype';
  if (has('unity (c#)')) return 'Creative Technologist · Unity (C#)';
  return 'Creative Technologist · Interactive 3D';
}

function buildProjectPage(idx) {
  const p = list[idx];
  const prevIdx = (idx - 1 + list.length) % list.length;
  const nextIdx = (idx + 1) % list.length;
  const prev = list[prevIdx];
  const next = list[nextIdx];

  const prevHref = path.basename(prev.href);
  const nextHref = path.basename(next.href);
  const prevTitle = getCleanTitle(prev);
  const nextTitle = getCleanTitle(next);
  const currentTitle = getCleanTitle(p);

  const prevIndexStr = String(prevIdx + 1).padStart(2, '0');
  const nextIndexStr = String(nextIdx + 1).padStart(2, '0');
  const currentIndexStr = String(idx + 1).padStart(2, '0');

  const body = bodies.get(p.href);
  const primaryStack = getPrimaryStack(p, p.tags);

  // Tags HTML
  const tagsHtml = p.tags
    .map(t => `<span class="tag-badge">${escapeHtml(t)}</span>`)
    .join('\n                            ');

  // Open Graph Image (prefer static poster or static image; never point social cards at .mp4 or .gif)
  let ogAsset = 'Assets/MyImage/og-portfolio-bw.jpg';
  if (p.media && p.media.poster) {
    ogAsset = p.media.poster;
  } else if (
    p.media &&
    p.media.src &&
    !/\.(mp4|webm|gif)$/i.test(p.media.src)
  ) {
    ogAsset = p.media.src;
  }
  const ogImage = `https://alsharefee.github.io/portfolio/${encodeURI(decodeURI(ogAsset))}`;

  const pageHtml = `<!DOCTYPE html>
<html lang="en">

<head>
    <!-- Google tag (gtag.js) with Google Consent Mode v2 (GDPR / ePrivacy compliant) -->
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}

      // Respect opt-out query param (?ga_optout=1) or existing opt-out preference
      if (new URLSearchParams(location.search).get('ga_optout') === '1' || localStorage.getItem('ga_optout') === 'true') {
        localStorage.setItem('portfolio_ga_consent', 'denied');
      }

      var isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname.endsWith('.local');
      var storedConsent = localStorage.getItem('portfolio_ga_consent'); // 'granted' | 'denied' | null

      // Set default consent state: DENIED by default (GDPR requirement)
      gtag('consent', 'default', {
        'analytics_storage': storedConsent === 'granted' ? 'granted' : 'denied',
        'ad_storage': 'denied',
        'ad_user_data': 'denied',
        'ad_personalization': 'denied',
        'wait_for_update': 500
      });

      // If user previously granted consent and not in local dev environment, load GA4 immediately
      if (!isLocal && storedConsent === 'granted') {
        var s = document.createElement('script');
        s.id = 'ga-gtag-script';
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=G-DNRMDZQ2GC';
        document.head.appendChild(s);
        gtag('js', new Date());
        gtag('config', 'G-DNRMDZQ2GC', {
          'anonymize_ip': true,
          'allow_google_signals': false,
          'allow_ad_personalization_signals': false
        });
      }
    </script>

    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(currentTitle)} | Mohammed Marzouq</title>
    <meta name="description" content="${escapeHtml(p.desc.slice(0, 160))}">
    <meta name="author" content="Mohammed Marzouq">
    <meta name="theme-color" content="#0e0e0c">
    <meta name="color-scheme" content="dark">
    <link rel="canonical" href="https://alsharefee.github.io/portfolio/${p.href}">

    <!-- Open Graph -->
    <meta property="og:type" content="article">
    <meta property="og:title" content="${escapeHtml(currentTitle)} | Mohammed Marzouq">
    <meta property="og:description" content="${escapeHtml(p.desc)}">
    <meta property="og:url" content="https://alsharefee.github.io/portfolio/${p.href}">
    <meta property="og:image" content="${ogImage}">

    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(currentTitle)}">
    <meta name="twitter:description" content="${escapeHtml(p.desc.slice(0, 140))}">
    <meta name="twitter:image" content="${ogImage}">

    <!-- Favicon -->
    <link rel="icon" type="image/svg+xml"
        href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23c6f432'/%3E%3Ctext x='50%25' y='56%25' text-anchor='middle' dominant-baseline='middle' font-family='Arial Narrow,Arial,sans-serif' font-size='34' font-weight='900' fill='%230e0e0c'%3EMM%3C/text%3E%3C/svg%3E">

    <!-- Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Inter+Tight:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
    
    <!-- Font Awesome -->
    <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossorigin>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">

    <!-- Project Stylesheet -->
    <link rel="stylesheet" href="../css/project.css">
    <script>document.documentElement.classList.add('js');</script>
</head>

<body>
    <!-- Scroll Progress Bar -->
    <div class="progress" id="progress" aria-hidden="true"></div>

    <!-- Navigation -->
    <nav class="nav" id="nav">
        <div class="container nav-inner">
            <a href="../index.html" class="brand" aria-label="Mohammed Marzouq Home">
                <span class="brand-mark">MM</span>
                <div class="brand-meta mono">
                    <span>INDEX</span>
                    <span class="sep">/</span>
                    <span class="title-trunc">[${currentIndexStr}] ${escapeHtml(currentTitle)}</span>
                </div>
            </a>
            <div class="nav-actions">
                <a href="../index.html#projects" class="back-link">
                    <span class="arrow-left">←</span> Back to Projects
                </a>
                <a href="../index.html#contact" class="btn btn-sm btn-accent">
                    Contact <span class="arrow">↗</span>
                </a>
            </div>
        </div>
    </nav>

    <!-- Main Project Content -->
    <main class="project-main">
        <div class="container">
            <!-- Project Header -->
            <header class="project-header">
                <div class="project-breadcrumbs mono">
                    <a href="../index.html">Mohammed Marzouq</a>
                    <span class="muted">/</span>
                    <a href="../index.html#projects">Projects</a>
                    <span class="muted">/</span>
                    <span class="accent">[INDEX ${currentIndexStr}/${list.length} · ${escapeHtml(p.category.toUpperCase())}]</span>
                </div>

                <h1 class="project-title display">${escapeHtml(currentTitle)}</h1>

                <dl class="project-meta-strip">
                    <div class="meta-item">
                        <dt>TIMELINE</dt>
                        <dd class="mono-val">${escapeHtml(p.year)}</dd>
                    </div>
                    <div class="meta-item">
                        <dt>CATEGORY</dt>
                        <dd>${escapeHtml(p.category)}</dd>
                    </div>
                    <div class="meta-item">
                        <dt>ROLE / STACK</dt>
                        <dd>${escapeHtml(primaryStack)}</dd>
                    </div>
                    <div class="meta-item">
                        <dt>TAGS</dt>
                        <dd>
                            <div class="tags-list">
                                ${tagsHtml}
                            </div>
                        </dd>
                    </div>
                </dl>
            </header>

            <!-- Extracted Body Content -->
            <div class="project-body prose">
                ${body}
            </div>

            <!-- Pagination: Previous / Next Project -->
            <section class="pagination-section" aria-label="Project pagination">
                <div class="pagination-grid">
                    <a href="${prevHref}" class="nav-card prev" id="prev-project-link">
                        <span class="nav-card-label mono"><span class="arrow-left">←</span> Previous Project [${prevIndexStr}]</span>
                        <span class="nav-card-title">${escapeHtml(prevTitle)}</span>
                        <span class="nav-card-year mono">${escapeHtml(prev.year)} · ${escapeHtml(prev.category)}</span>
                    </a>
                    <a href="${nextHref}" class="nav-card next" id="next-project-link">
                        <span class="nav-card-label mono">Next Project [${nextIndexStr}] <span class="arrow-right">→</span></span>
                        <span class="nav-card-title">${escapeHtml(nextTitle)}</span>
                        <span class="nav-card-year mono">${escapeHtml(next.year)} · ${escapeHtml(next.category)}</span>
                    </a>
                </div>
                <div style="text-align: center; margin-top: 36px;">
                    <a href="../index.html#projects" class="back-link">
                        ↑ Return to All ${list.length} Projects
                    </a>
                </div>
            </section>
        </div>
    </main>

    <!-- Footer -->
    <footer class="project-footer">
        <div class="container footer-inner mono">
            <div>&copy; <span id="footer-year">2026</span> Mohammed Marzouq. All rights reserved.</div>
            <div>AMSTERDAM, NL · <span data-clock>--:--</span> <span data-tz>CET</span></div>
            <div><button type="button" class="cookie-settings-trigger" id="cookie-settings-btn" aria-label="Open cookie and privacy settings">Cookie Settings</button></div>
            <div><a href="../index.html" class="accent">Home ↗</a></div>
        </div>
    </footer>

    <!-- Image Lightbox Modal -->
    <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Image preview" aria-hidden="true">
        <button class="lightbox-close" id="lightbox-close" type="button" aria-label="Close image lightbox">&times;</button>
        <button class="lightbox-nav lightbox-prev" id="lightbox-prev" type="button" aria-label="Previous image" hidden>&larr;</button>
        <img id="lightbox-img" src="" alt="">
        <button class="lightbox-nav lightbox-next" id="lightbox-next" type="button" aria-label="Next image" hidden>&rarr;</button>
        <div class="lightbox-meta mono" id="lightbox-meta" hidden>
            <span id="lightbox-count">01 / 01</span>
            <span id="lightbox-caption" class="lightbox-caption"></span>
        </div>
    </div>

    <!-- Interactive Script -->
    <script src="../js/project.js"></script>

    <!-- Privacy & Cookies Consent Banner -->
    <aside class="consent-banner" id="consent-banner" role="dialog" aria-labelledby="consent-title" aria-describedby="consent-desc" aria-hidden="true">
        <div class="consent-inner">
            <div class="consent-header">
                <span class="consent-badge mono"><span class="accent-dot">●</span> PRIVACY &amp; COOKIES</span>
                <span class="consent-status mono" id="consent-status" aria-live="polite"></span>
            </div>
            <div class="consent-content">
                <h3 class="consent-title display" id="consent-title">Analytics Preferences</h3>
                <p class="consent-desc" id="consent-desc">
                    I use anonymous Google Analytics to understand website traffic and improve my portfolio. No personal data, advertising trackers, or profiling cookies are collected.
                </p>
            </div>
            <div class="consent-actions">
                <button type="button" class="btn btn-accent btn-sm consent-btn" id="consent-accept-btn">
                    Accept Analytics
                </button>
                <button type="button" class="btn btn-outline btn-sm consent-btn" id="consent-decline-btn">
                    Decline
                </button>
            </div>
        </div>
    </aside>

    <script src="../js/consent.js"></script>
</body>

</html>
`;

  return pageHtml;
}

console.log(`Starting generation of ${list.length} project detail pages...`);

let count = 0;
list.forEach((p, idx) => {
  const pageHtml = buildProjectPage(idx);
  fs.writeFileSync(p.href, pageHtml, 'utf8');
  count++;
  console.log(`[${String(count).padStart(2, '0')}/${list.length}] Wrote ${p.href} (${pageHtml.length} bytes)`);
});

console.log(`\nSuccessfully generated and updated all ${count} project pages!`);
