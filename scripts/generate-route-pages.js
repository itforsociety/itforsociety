#!/usr/bin/env node
// Post-build step for GitHub Pages.
// The site is an Angular single-page app. GitHub Pages has no rewrite rules, so every
// client-side route (/stories, /story/1/sdg, ...) was served by 404.html with HTTP 404.
// This script writes the built index.html into a folder for each public route
// (e.g. stories/index.html), so GitHub Pages returns HTTP 200 with the app, and adds a
// route-specific <link rel="canonical"> so each URL declares its preferred address.
// It also gives every route its own static <title>, meta description and Open Graph /
// Twitter tags, so crawlers and link previews see them without running JavaScript.
// The homepage JSON-LD (Organization + WebSite) is kept on / and /home/ only.
// Unknown URLs still fall through to 404.html and keep returning a real 404.
const fs = require('fs');
const path = require('path');

const distArg = process.argv[2];
const dist = distArg || path.join(__dirname, '..', 'dist', 'ITforSociety');
const SITE = 'https://itforsociety.com';
const COVER = SITE + '/assets/IT for society cover.jpg';

const HOME = {
  title: 'IT for Society | Tech for good stories and apps',
  description: 'IT for Society uses technology for positive impact on society (tech for good). How we can use Information Technology for good',
  ogDescription: 'Use technology for positive impact on society',
  type: 'website',
  image: COVER,
};

// [route path without leading/trailing slash, canonical path, meta (optional; defaults to homepage meta)]
const routes = [
  ['home', '/', HOME], // /home shows the same page as / ; canonical points to the homepage
  ['stories', '/stories/', {
    title: 'Stories | IT for Society',
    description: 'Praiseworthy stories about tech for good and more, from IT for Society.',
    type: 'website', image: COVER,
  }],
  ['quotes', '/quotes/', {
    title: 'Quotes | IT for Society',
    description: 'Praiseworthy quotes about tech for good and more, from IT for Society.',
    type: 'website', image: COVER,
  }],
  ['services', '/services/', {
    title: 'UX/UI Design & Brand Design Services | IT for Society',
    description: 'UX/UI design, brand design and app development services from IT for Society: easy, intuitive, efficient and beautiful user interfaces.',
    type: 'website', image: COVER,
  }],
  ['contact', '/contact/', {
    title: 'Contact | IT for Society',
    description: 'Contact IT for Society about apps for good, UX/UI design, brand design or tech for good stories.',
    type: 'website', image: COVER,
  }],
  ['about', '/about/', {
    title: 'About | IT for Society',
    description: 'About IT for Society, a tech-for-good initiative founded by Matej Bulić in Zagreb, Croatia: tech-for-good stories, the SDGs and privacy-first apps.',
    type: 'website', image: COVER,
  }],
  ['privacy', '/privacy/', {
    title: 'Privacy Policy | IT for Society',
    description: 'Privacy policy of the IT for Society website (itforsociety.com).',
    type: 'website', image: COVER,
  }],
  ['story/1/sdg', '/story/1/sdg/', {
    title: 'Sustainable Development Goals (SDGs) | IT for Society',
    description: 'Goals established by United Nations. The SDGs are the blueprint to achieve a better and more sustainable future for all: 17 goals by 2030.',
    type: 'article', image: SITE + '/assets/SDG/SDG_Poster_2019_goals_WEB_transparent.png',
  }],
  ['story/2/primero', '/story/2/primero/', {
    title: 'Child Protection Information Management System (CPIMS) | IT for Society',
    description: 'Primero: the open source child protection information management system (CPIMS) that helps trace and reunite missing and displaced children with their families.',
    type: 'article', image: SITE + '/assets/primero.PNG',
  }],
  ['story/3/sitemap', '/story/3/sitemap/', {
    title: 'Create your website sitemap and robots.txt in Angular | IT for Society',
    description: 'How does Google know about your website? Crawling, rendering and creating a sitemap and robots.txt in Angular.',
    type: 'article', image: SITE + '/assets/stories/3/How does Google find my website.jpg',
  }],
  ['story/4/hellotractor', '/story/4/hellotractor/', {
    title: 'Hello Tractor | IT for Society',
    description: 'Hello Tractor: making affordable tractor services for the small farm holders which can not afford to buy one. A tech for good platform from Nigeria.',
    type: 'article', image: SITE + '/assets/stories/4/hellotractor.JPG',
  }],
  ['story/5/wfp', '/story/5/wfp/', {
    title: 'Share the Meal - The Nobel Peace Prize 2020 | IT for Society',
    description: 'World Food Program was awarded with Nobel peace prize for 2020. How the Share the Meal app helps battle hunger.',
    type: 'article', image: SITE + '/assets/stories/5/wfpNobel.JPG',
  }],
  ['story/6/sdg2026', '/story/6/sdg2026/', {
    title: 'Four Years to 2030: What the SDG Data Really Says | IT for Society',
    description: 'Real gains, record aid cuts, and why trusted data and responsible AI matter for the SDGs\' last mile.',
    type: 'article', image: SITE + '/assets/stories/6/sdg2026.jpg',
  }],
  ['quote/1/4.0', '/quote/1/4.0/', {
    title: 'Peter Maurer | IT for Society',
    description: 'Peter Maurer quote: The Fourth Industrial Revolution has the potential to make inequalities visible and to make them less acceptable in the future.',
    type: 'article', image: SITE + '/assets/quotes/peter maurer qoute forth industrial revolution.jpg',
  }],
  ['quote/2/peterson', '/quote/2/peterson/', {
    title: 'Jordan Peterson | IT for Society',
    description: "Jordan Peterson quote: Don't reorganize your state until you have ordered your own experience. Have some humility.",
    type: 'article', image: SITE + '/assets/quotes/Jordan Peterson order your household.jpg',
  }],
  ['quote/3/jimi', '/quote/3/jimi/', {
    title: 'Jimi Hendrix | IT for Society',
    description: 'Jimi Hendrix quote: When the power of love overcomes the love of power, world will know peace.',
    type: 'article', image: SITE + '/assets/quotes/jimi hendrix when the power of love.jpg',
  }],
];

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function setTitle(html, title) {
  if (!/<title>[\s\S]*?<\/title>/.test(html)) throw new Error('index.html has no <title>');
  return html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + esc(title) + '</title>');
}

// Replace the content of a meta tag identified by name= or property= key; insert it if missing.
function setMeta(html, attr, key, value) {
  const k = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Match a <meta> tag that has attr="key" anywhere among its attributes.
  const re = new RegExp('<meta\\s[^>]*?' + attr + '="' + k + '"[^>]*>');
  const tag = '<meta ' + attr + '="' + key + '" content="' + esc(value) + '">';
  if (re.test(html)) return html.replace(re, tag);
  return html.replace('</head>', '  ' + tag + '\n</head>');
}

function withCanonical(html, canonicalPath) {
  const tag = '<link rel="canonical" href="' + SITE + canonicalPath + '">';
  html = html.replace(/\s*<link rel="canonical"[^>]*>/g, '');
  if (!html.includes('</head>')) throw new Error('index.html has no </head>');
  return html.replace('</head>', '  ' + tag + '\n</head>');
}

function withMeta(html, meta, canonicalPath) {
  const url = SITE + canonicalPath;
  const ogDesc = meta.ogDescription || meta.description;
  html = setTitle(html, meta.title);
  html = setMeta(html, 'name', 'title', meta.title);
  html = setMeta(html, 'name', 'description', meta.description);
  html = setMeta(html, 'property', 'og:type', meta.type || 'website');
  html = setMeta(html, 'property', 'og:title', meta.title);
  html = setMeta(html, 'property', 'og:description', ogDesc);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'property', 'og:site_name', 'IT for Society');
  html = setMeta(html, 'property', 'og:image', meta.image || COVER);
  html = setMeta(html, 'name', 'twitter:card', 'summary_large_image');
  html = setMeta(html, 'name', 'twitter:title', meta.title);
  html = setMeta(html, 'name', 'twitter:description', ogDesc);
  html = setMeta(html, 'name', 'twitter:image', meta.image || COVER);
  return html;
}

function stripJsonLd(html) {
  return html.replace(/\s*<!-- Structured data:[\s\S]*?-->\s*<script type="application\/ld\+json" id="seo-jsonld">[\s\S]*?<\/script>/, '');
}

const indexPath = path.join(dist, 'index.html');
const base = fs.readFileSync(indexPath, 'utf8');

fs.writeFileSync(indexPath, withCanonical(withMeta(base, HOME, '/'), '/'));

for (const [route, canonical, meta] of routes) {
  const dir = path.join(dist, route);
  if (fs.existsSync(dir) && !fs.statSync(dir).isDirectory()) {
    throw new Error('Cannot create route folder, a file exists at ' + dir);
  }
  fs.mkdirSync(dir, { recursive: true });
  let html = withMeta(base, meta || HOME, canonical);
  if (canonical !== '/') html = stripJsonLd(html);
  fs.writeFileSync(path.join(dir, 'index.html'), withCanonical(html, canonical));
}

// Serve the sitemap at the conventional root location too.
fs.copyFileSync(path.join(dist, 'assets', 'sitemap.xml'), path.join(dist, 'sitemap.xml'));

console.log('Generated ' + routes.length + ' route pages with per-route meta, canonicals, homepage JSON-LD, and /sitemap.xml');
