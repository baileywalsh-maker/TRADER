// Quick checks before every push: node tests/run.mjs
import fs from 'fs';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
try { new Function(js); ok(true, 'script parses'); } catch (e) { ok(false, 'script parses: ' + e.message); }
const v = html.match(/TRADER_VERSION='([^']+)'/)?.[1], c = sw.match(/CACHE = '([^']+)'/)?.[1];
ok(v && v === c, `version matches in index.html and sw.js (${v} / ${c})`);
ok(html.includes("const KEY='trader_data_v1'"), 'storage key unchanged (saved data stays readable)');
ok(/function migrate\(\)/.test(js), 'upgrade step present');
ok(!/"pnl":|Personal account/.test(html.replace(/acct\(\)\.name/g,'')), 'no personal trading data in the public page');
const files = fs.readdirSync(new URL('..', import.meta.url));
ok(!files.some(f => /backup|sync\.json|export/i.test(f)), 'no backups or data files in the repo');
process.exit(fail ? 1 : 0);
