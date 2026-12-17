#!/usr/bin/env node
// Post-build step for GitHub Pages.
// The site is an Angular single-page app. GitHub Pages has no rewrite rules, so every
// client-side route (/stories, /story/1/sdg, ...) was served by 404.html with HTTP 404.
// This script writes the built index.html into a folder for each public route
// (e.g. stories/index.html), so GitHub Pages returns HTTP 200 with the app, and adds a
// route-specific <link rel="canonical"> so each URL declares its preferred address.
// Unknown URLs still fall through to 404.html and keep returning a real 404.
const fs = require('fs');
const path = require('path');

const distArg = process.argv[2];
const dist = distArg || path.join(__dirname, '..', 'dist', 'ITforSociety');
const SITE = 'https://itforsociety.com';

// [route path without leading/trailing slash, canonical path]
const routes = [
  ['home', '/'], // /home shows the same page as / ; canonical points to the homepage
  ['stories', '/stories/'],
  ['quotes', '/quotes/'],
  ['services', '/services/'],
  ['contact', '/contact/'],
  ['privacy', '/privacy/'],
  ['story/1/sdg', '/story/1/sdg/'],
  ['story/2/primero', '/story/2/primero/'],
  ['story/3/sitemap', '/story/3/sitemap/'],
  ['story/4/hellotractor', '/story/4/hellotractor/'],
  ['story/5/wfp', '/story/5/wfp/'],
  ['story/6/sdg2026', '/story/6/sdg2026/'],
  ['quote/1/4.0', '/quote/1/4.0/'],
  ['quote/2/peterson', '/quote/2/peterson/'],
  ['quote/3/jimi', '/quote/3/jimi/'],
];

function withCanonical(html, canonicalPath) {
  const tag = '<link rel="canonical" href="' + SITE + canonicalPath + '">';
  html = html.replace(/\s*<link rel="canonical"[^>]*>/g, '');
  if (!html.includes('</head>')) throw new Error('index.html has no </head>');
  return html.replace('</head>', '  ' + tag + '\n</head>');
}

const indexPath = path.join(dist, 'index.html');
const base = fs.readFileSync(indexPath, 'utf8');

fs.writeFileSync(indexPath, withCanonical(base, '/'));

for (const [route, canonical] of routes) {
  const dir = path.join(dist, route);
  if (fs.existsSync(dir) && !fs.statSync(dir).isDirectory()) {
    throw new Error('Cannot create route folder, a file exists at ' + dir);
  }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), withCanonical(base, canonical));
}

// Serve the sitemap at the conventional root location too.
fs.copyFileSync(path.join(dist, 'assets', 'sitemap.xml'), path.join(dist, 'sitemap.xml'));

console.log('Generated ' + routes.length + ' route pages, homepage canonical, and /sitemap.xml');
