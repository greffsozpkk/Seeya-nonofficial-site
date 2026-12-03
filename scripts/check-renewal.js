'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const html = read('renewal/test/index.html');
const { groups, items } = require('../src/renewal/navigation');
assert.equal(groups.length, 5);
assert.equal(new Set(items.map(item => item.key)).size, items.length);
assert(items.every(item => item.path === '/home/test/' || item.path.startsWith('/renewal/test/') || (item.key==='letters'&&item.path==='/fan-letters/') || (item.key==='magazine'&&item.path==='/archive/magazine/first-again/')));
assert(html.includes('content="noindex,nofollow"'));
assert(!/googletagmanager|analytics\.js|serviceWorker\.register|visitor-count/.test(html), 'Preview must not send analytics or register a worker');
for (const match of html.matchAll(/(?:src|href)="(\/renewal\/test\/assets\/[^"?]+)"/g)) assert(fs.existsSync(path.join(root, match[1])));
const select = html.match(/<select id="sample-member"[^>]*>(.*?)<\/select>/s)[1];
assert.equal((select.match(/<option\b/g) || []).length, 5, 'All members and the group must be selectable');
assert.equal((select.match(/<\/option>/g) || []).length, 5);
// Verify normal-sized text contrast against all surfaces actually used by these tokens.
const tokens = Object.fromEntries([...read('src/renewal/tokens.css').matchAll(/--([\w-]+):\s*(#[\da-f]{6});/gi)].map(m => [m[1], m[2]]));
function luminance(hex) {
  const [r,g,b] = hex.slice(1).match(/../g).map(c => parseInt(c,16)/255).map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  return .2126*r + .7152*g + .0722*b;
}
for (const [fg,bg] of [['ink','surface'],['ink-muted','surface-soft'],['plum','surface-tint'],['on-plum','plum-deep'],['on-plum-muted','plum-deep']]) {
  const [light,dark] = [luminance(tokens[fg]),luminance(tokens[bg])].sort((a,b)=>b-a);
  assert((light+.05)/(dark+.05) >= 4.5, `${fg} on ${bg} contrast`);
}
console.log('Renewal checks passed: isolated test routes/assets, no analytics or service worker, complete member options, text contrast.');
