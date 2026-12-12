import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import { writeFileSync } from 'node:fs';
process.env.ASTRO_TELEMETRY_DISABLED = '1';
const browser = await chromium.launch({
  args: ['--remote-debugging-port=9223', '--remote-debugging-address=127.0.0.1'],
});
const server = spawn(
  process.execPath,
  ['node_modules/astro/bin/astro.mjs', 'preview', '--port', '4187', '--host', '127.0.0.1'],
  { cwd: 'apps/web', stdio: 'inherit' }
);
try {
  const url = 'http://127.0.0.1:4187/pt/semana/';
  for (let tries = 0; tries < 50; tries++) {
    if (
      await fetch(url)
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  const result = await lighthouse(url, {
    port: 9223,
    onlyCategories: ['performance', 'accessibility', 'seo'],
    output: 'html',
  });
  if (!result) throw Error('Lighthouse did not return a report');
  writeFileSync('lighthouse-report.html', result.report);
  for (const [name, category] of Object.entries(result.lhr.categories)) {
    console.log(name, category.score);
    if (category.score === null || category.score < 0.95) console.warn('::warning::' + name + ' below 95');
  }
} finally {
  server.kill();
  await browser.close();
}
