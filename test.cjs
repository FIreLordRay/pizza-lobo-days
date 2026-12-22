// Run: node test.cjs
const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');
const { LOCATIONS, statusFor, chicagoTime } = require('./hours.js');
const { MENU, priceAt } = require('./menu-data.js');
const src = fs.readFileSync(__dirname + '/site.js', 'utf8');
// In the browser these files share one global scope, so give site.js the same.
const page = { chicagoTime, priceAt, module: {}, Date, URLSearchParams };
vm.runInNewContext(src, page);
const { loboDay, money, cheapest } = page.module.exports;
const at = (s) => new Date(s);

// The day changes at 1am Chicago time, winter and summer. 2026-12-22 and 2026-07-07 are Tuesdays.
assert.equal(loboDay(at('2026-12-22T12:00:00-06:00')), 2);
assert.equal(loboDay(at('2026-12-23T00:59:00-06:00')), 2);
assert.equal(loboDay(at('2026-12-23T01:00:00-06:00')), 3);
assert.equal(loboDay(at('2026-12-27T00:30:00-06:00')), 6);
assert.equal(loboDay(at('2026-07-08T00:59:00-05:00')), 2);
assert.equal(loboDay(at('2026-07-08T01:00:00-05:00')), 3);

assert.deepEqual(['6', '99¢', '+1', '8 / 28', '13 / side 7', '14 glass', '8.50', ''].map(money), ['$6', '99¢', '+$1', '$8 / $28', '$13 / side $7', '$14 glass', '$8.50', '']);
const from = (id, loc) => cheapest(MENU.find((s) => s.id === id), loc);
assert.deepEqual([from('specials', 'ls'), from('slices', 'ls'), from('pies', 'ls'), from('build', 'ls'), from('dips', 'ls'), from('drafts', 'av'), from('drafts', 'wl'), from('wine', 'ls')], ['99¢', '$4', '$22', '$11', '$1', '$5', '$5', '$12']);
for (const s of MENU) for (const l of Object.keys(LOCATIONS)) assert.match(cheapest(s, l), /^(\$\d+|\d+¢)$/, `${s.id} at ${l}`);

assert.equal(statusFor(LOCATIONS.wl, at('2026-12-25T00:30:00-06:00')).text, 'Slices only until 1am');

// Every day of the week is on the page once, and no copy has an em dash.
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
assert.deepEqual([...html.matchAll(/data-day="(\d)"/g)].map((m) => m[1]).sort(), ['0', '1', '2', '3', '4', '5', '6']);
assert(!/—/.test(html + src + JSON.stringify(MENU)), 'em dash in the copy');
for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) assert(html.includes(`id="${id}"`) || MENU.some((s) => s.id === id), `#${id} goes nowhere`);
console.log('all checks passed');
