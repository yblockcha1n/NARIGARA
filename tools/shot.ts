// node tools/shot.ts out.png "viewer.html?m=beast" [more pairs] - screenshots taken concurrently
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const a = process.argv.slice(2), jobs: Promise<void>[] = [];
for (let i = 0; i < a.length; i += 2) jobs.push((async () => { const p = await b.newPage({ viewport: { width: 1000, height: 640 } }); p.on('console', m => m.type() === 'error' && console.log(a[i], m.text().slice(0, 900))); p.on('pageerror', e => console.log(a[i], e.message)); await p.goto('http://localhost:5199/' + a[i + 1]); await p.waitForFunction(() => document.title.startsWith('ready'), null, { timeout: 45000 }).catch(() => console.log('timeout', a[i])); console.log(await p.title()); await p.screenshot({ path: a[i] }); })());
await Promise.all(jobs); await b.close();
