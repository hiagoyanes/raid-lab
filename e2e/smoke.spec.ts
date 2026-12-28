import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function expectNoWcagViolations(page: Page, contextLabel: string): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.map((n) => n.html),
    })),
    `Expected zero WCAG 2.2 AA violations on ${contextLabel}`
  ).toEqual([]);
}

async function monitorRuntimeAndCspErrors(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      console.error(`CSP violation: ${e.violatedDirective} blocked ${e.blockedURI || 'inline'}`);
    });
  });
  return errors;
}

test('preserves legacy #s= links and sanitizes hostile modifier payloads under production CSP (DEF-03 / NEW-01)', async ({
  page,
}) => {
  const errors = await monitorRuntimeAndCspErrors(page);

  await page.goto('/#s=eyJ3ZWF0aGVyIjoiY2xvdWR5In0');
  await expect(page).toHaveURL(/\/(pt|en)\/raids#s=eyJ3ZWF0aGVyIjoiY2xvdWR5In0/);
  await expect(page.locator('#results')).toBeVisible();

  // Hostile negative partyPower (-10) must be sanitized to default rather than rendering negative DPS.
  const raidResp = await page.goto('/pt/raids/#s=eyJwYXJ0eVBvd2VyIjotMTB9');
  expect(raidResp?.headers()['content-security-policy']).toContain("script-src 'self'");
  await expect(page.locator('#results')).toBeVisible();
  const resultsText = (await page.locator('#results').textContent()) ?? '';
  expect(resultsText).not.toContain('-306');
  expect(resultsText).toContain('Cauda do Dragão');
  expect(errors).toEqual([]);
});

test('preserves shared #l= lobby hash through root redirect and opens Lobby tab', async ({ page }) => {
  const errors = await monitorRuntimeAndCspErrors(page);
  const lobbyHash =
    '#l=' + Buffer.from(JSON.stringify({ bossId: 'mewtwo', raidTier: '5' }), 'utf8').toString('base64url');
  await page.goto(`/${lobbyHash}`);
  await expect(page).toHaveURL(new RegExp(`/raids${lobbyHash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
  await expect(page.getByRole('heading', { level: 2, name: /Planejador de Lobby|Lobby Planner/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Copiar link do Lobby|Copy Lobby Link/ })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${lobbyHash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
  expect(errors).toEqual([]);
});

test('renders Home Hub, accessible theme toggle, JSON-LD, localized Raid Simulator, slider focus, and 2-step confirmation under CSP', async ({
  page,
}) => {
  const errors = await monitorRuntimeAndCspErrors(page);

  const homeResp = await page.goto('/pt/');
  expect(homeResp?.headers()['content-security-policy']).toContain("script-src 'self'");
  expect(homeResp?.headers()['x-content-type-options']).toBe('nosniff');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  // WCAG 2.2 AA: First Tab focuses skip-to-content link with visible focus outline.
  await page.keyboard.press('Tab');
  const skipLink = page.locator('a[href="#main-content"]');
  await expect(skipLink).toBeFocused();
  await expect(page.locator('main#main-content')).toBeVisible();

  // PortalHeader theme toggle switches html.dark, aria-pressed, and aria-label cleanly (DEF-11 / NEW-02).
  const themeBtn = page.locator('[data-theme-toggle]');
  const wasDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  await expect(themeBtn).toHaveAttribute('aria-pressed', wasDark ? 'true' : 'false');
  await themeBtn.click();
  const isDarkAfter = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  expect(isDarkAfter).toBe(!wasDark);
  await expect(themeBtn).toHaveAttribute('aria-pressed', isDarkAfter ? 'true' : 'false');
  await expect(themeBtn).toHaveAttribute('aria-label', isDarkAfter ? 'Ativar modo claro' : 'Ativar modo escuro');

  // Overlay E: Trailing-slash canonical, WebApplication JSON-LD, and filtered sitemap-0.xml.
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://raid-lab.pages.dev/pt/');
  const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(schemas.map((value) => JSON.parse(value))).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ '@type': 'WebSite', name: 'Raid Lab', url: 'https://raid-lab.pages.dev/' }),
      expect.objectContaining({ '@type': 'WebApplication', name: 'Raid Lab' }),
    ])
  );

  const sitemapRes = await page.request.get('/sitemap-0.xml');
  expect(sitemapRes.status()).toBe(200);
  const sitemapXml = await sitemapRes.text();
  expect(sitemapXml).toContain('https://raid-lab.pages.dev/pt/raids/');
  expect(sitemapXml).not.toContain('/privacidade/');
  expect(sitemapXml).not.toContain('/privacy/');

  await page.locator('header a[href="/pt/raids/"]').click();
  await expect(page).toHaveURL(/\/pt\/raids\//);
  await expect(page.locator('#results')).toContainText('Cauda do Dragão');

  // WCAG 2.2 SC 2.4.7: Real keyboard Tab from last level preset (Mega 53 on default Mega Rayquaza) into range slider shows visible focus indicator (DEF-06).
  const levelSlider = page.locator('#atk-level-slider');
  await expect(levelSlider).toHaveAttribute('max', '53');
  await page.getByRole('button', { name: 'Mega 53' }).focus();
  await page.keyboard.press('Tab');
  await expect(levelSlider).toBeFocused();
  const sliderOutline = await levelSlider.evaluate((el) => window.getComputedStyle(el).outlineStyle);
  expect(sliderOutline).not.toBe('none');

  // Top Counters Web Worker tab under worker-src 'self'.
  const nav = page.getByRole('navigation', { name: 'Primary navigation' });
  await nav.getByRole('button').nth(1).click();
  const countersSection = page.locator('section[aria-busy]');
  await expect(countersSection).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 });
  expect(await page.locator('table tbody tr').count()).toBeGreaterThan(5);

  // Compare tab: D2.04 two-step confirmation before destructive Clear All.
  await nav.getByRole('button', { name: 'Comparar' }).click();
  await page.getByRole('button', { name: 'Salvar Simulação Atual' }).first().click();
  await expect(page.locator('table tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Limpar Tudo' }).click();
  await expect(page.locator('table tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await expect(page.locator('table tbody tr')).toHaveCount(0);

  await nav.getByRole('button', { name: 'Simulador' }).click();
  await page.locator('header button', { hasText: 'PT' }).click();
  await expect(page).toHaveURL(/\/en\/raids/);
  await expect(page.locator('#results')).toContainText('Dragon Tail');
  await expectNoWcagViolations(page, '/en/raids');

  expect(errors).toEqual([]);
});

test('renders Pokédex, trailing-slash canonicals, Lucky PvP Rank #1, Tools tabs, and 320px reflow across all routes under CSP', async ({
  page,
}) => {
  const errors = await monitorRuntimeAndCspErrors(page);

  // Pokédex index & D2.03 actionable empty-filter recovery state.
  const dexResp = await page.goto('/pt/dex/');
  expect(dexResp?.headers()['content-security-policy']).toContain("script-src 'self'");
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pokédex');
  await page.getByRole('searchbox', { name: 'Buscar Pokémon' }).fill('zzzz-inexistente');
  await expect(page.getByText('Nenhum Pokémon encontrado com esses filtros.')).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  expect(await page.locator('a[href^="/pt/dex/"]').count()).toBeGreaterThan(20);

  // Static Zero-JS species page + trailing-slash canonical + BreadcrumbList JSON-LD + Connected Evolution/Mega tree (DEF-05 / Phase 5).
  await page.goto('/pt/dex/charizard/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Charizard');
  await expect(page.getByText('#0006').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Linha Evolutiva' })).toBeVisible();
  await expect(page.locator('a[href="/pt/dex/charmander/"]')).toBeVisible();
  await expect(page.locator('a[href="/pt/dex/charizard_mega_y/"]').first()).toBeVisible();

  await page.goto('/pt/dex/rayquaza_mega/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Rayquaza');
  await expect(page.getByText('#0384').first()).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://raid-lab.pages.dev/pt/dex/rayquaza_mega/'
  );
  await expect(page.locator('a[href*="/pt/raids/#s="]').first()).toBeVisible();
  const dexLdRaw = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(dexLdRaw!)['@type']).toBe('BreadcrumbList');

  // Moves catalog & Type Chart.
  await page.goto('/pt/moves/');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await expect(page.locator('table tbody tr').count()).resolves.toBeGreaterThan(100);
  await page.goto('/pt/types/');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Tipo Primário' })).toBeVisible();

  // Tools workbench: Lucky IV floor Rank #1 regression (DEF-02) + WAI-ARIA keyboard tabs + Power-Up input.
  await page.goto('/pt/tools/');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await page.getByRole('radio', { name: 'Sortudo (12)' }).click();
  await expect(page.locator('#tool-panel-pvp')).not.toContainText('0/15/15');
  await expect(page.locator('#tool-panel-pvp')).toContainText('/ 64');

  const pvpTab = page.getByRole('tab', { name: 'Rank PvP' });
  await pvpTab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Strings de Busca' })).toBeFocused();
  await expect(page.locator('code')).toContainText('3*&sombroso');

  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Custo de Nível' })).toBeFocused();
  const targetInput = page.getByLabel('Nível Alvo');
  await targetInput.fill('50');
  await expect(targetInput).toHaveValue('50');
  await expect(page.getByText('475.000')).toBeVisible();

  // WCAG 2.2 SC 1.4.10 (D2.09 / DEF-10): 320 CSS px reflow across all 7 primary routes.
  await page.setViewportSize({ width: 320, height: 640 });
  for (const route of [
    '/pt/',
    '/pt/raids/',
    '/pt/dex/',
    '/pt/dex/rayquaza_mega/',
    '/pt/moves/',
    '/pt/types/',
    '/pt/tools/',
  ]) {
    await page.goto(route);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `Expected no horizontal overflow at 320px on ${route}`).toBeLessThanOrEqual(0);
    await expectNoWcagViolations(page, route);
  }

  expect(errors).toEqual([]);
});

test.describe('event schedule', () => {
  test.use({ timezoneId: 'America/Sao_Paulo', viewport: { width: 320, height: 720 } });

  test('keeps local event hours and hides a stale raid rotation under CSP', async ({ page }) => {
    const errors = await monitorRuntimeAndCspErrors(page);
    const snapshot = JSON.parse(
      readFileSync(new URL('../packages/data/snapshots/live-events.json', import.meta.url), 'utf8')
    ) as {
      events: { name: string; start: string | null; end: string | null }[];
    };
    const local = snapshot.events.find(({ start, end }) => start && end && !start.endsWith('Z'))!;
    const instant = new Date(local.start + '-03:00');
    await page.clock.setFixedTime(instant);

    await page.goto('/pt/events/');
    await expect(page.getByRole('heading', { name: 'Eventos e reides' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Otimizador de Mega Evolução (Doce GG)' })).toBeVisible();
    expect(await page.locator('[data-raid-list] img').count()).toBeGreaterThan(5);
    const battleDay = page.getByRole('listitem').filter({ hasText: local.name });
    await expect(battleDay.getByText('Em andamento')).toBeVisible();
    await expect(battleDay.locator('time').first()).toContainText(local.start!.slice(11, 16));
    await expect(battleDay.getByText('Horário local')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

    const expiry = await page.locator('[data-event-board]').getAttribute('data-raid-expiry');
    await page.clock.setFixedTime(new Date(Number(expiry) + 1));
    await page.reload();
    await expect(page.locator('[data-raid-stale]')).toBeVisible();
    await expect(page.locator('[data-raid-list]')).toBeHidden();
    await expect(page.getByRole('link', { name: 'Rotação no Leek Duck' })).toBeVisible();

    await page.getByRole('link', { name: 'Switch to English' }).click();
    await expect(page).toHaveURL(/\/en\/events\/$/);
    await expect(page.getByRole('heading', { name: 'Events and raids' })).toBeVisible();
    await expectNoWcagViolations(page, '/en/events/');
    expect(errors).toEqual([]);
  });

  test('hides the raid rotation at expiry while the page stays visible', async ({ page }) => {
    const snapshotFile = new URL('../packages/data/snapshots/live-events.json', import.meta.url);
    const eventSnapshot = JSON.parse(readFileSync(snapshotFile, 'utf8')) as { updatedAt: string };
    const expires = Date.parse(eventSnapshot.updatedAt) + 48 * 60 * 60 * 1000;
    await page.clock.install({ time: new Date(expires - 5_000) });
    await page.clock.pauseAt(new Date(expires - 1_000));
    await page.goto('/pt/events/');

    await expect(page.locator('[data-raid-list]')).toBeVisible();
    await expect(page.locator('[data-raid-stale]')).toBeHidden();
    await page.clock.fastForward(1_000);
    await expect(page.locator('[data-raid-list]')).toBeHidden();
    await expect(page.locator('[data-raid-stale]')).toBeVisible();
  });
});

test('compares three Max Pokémon and recalculates damage for the selected turns', async ({ page }) => {
  const errors = await monitorRuntimeAndCspErrors(page);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/pt/max/');
  await expect(page.getByRole('heading', { name: 'Max Lab' })).toBeVisible();

  const damage = page.locator('[data-max-phase-damage]');
  await expect(damage).toHaveCount(3);
  // Rillaboom Gigantamax: 450 power, 239 base attack and 15 IV at level 40,
  // STAB and Grass weakness against Inteleon's 157 * 0.9 effective defense.
  await expect(damage.first()).toHaveText('1.842');

  await page.getByRole('button', { name: 'Ataques na fase Max' }).click();
  await page.getByRole('option', { name: '1', exact: true }).click();
  await expect(damage.first()).toHaveText('614');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expectNoWcagViolations(page, '/pt/max/');
  expect(errors).toEqual([]);
});

test('opens the bilingual engineering case study from the footer', async ({ page }) => {
  const errors = await monitorRuntimeAndCspErrors(page);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/pt/');
  await page.getByRole('link', { name: 'Engenharia' }).click();
  await expect(page).toHaveURL(/\/pt\/engineering\/$/);
  await expect(page.getByRole('heading', { name: 'Por dentro do Raid Lab' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dos dados do jogo à simulação' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ler o modelo de dano' })).toHaveAttribute(
    'href',
    /docs\/dps-model\.md$/
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('link', { name: 'Switch to English' }).click();
  await expect(page).toHaveURL(/\/en\/engineering\/$/);
  await expect(page.getByRole('heading', { name: 'Inside Raid Lab' })).toBeVisible();
  await expectNoWcagViolations(page, '/en/engineering/');
  expect(errors).toEqual([]);
});

test('renders localized engine examples and reciprocal guide links without client islands', async ({ page }) => {
  const errors = await monitorRuntimeAndCspErrors(page);
  await page.goto('/pt/');
  await page.getByRole('link', { name: 'Guias', exact: true }).click();
  await expect(page).toHaveURL(/\/pt\/guides\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Guias de Pokémon GO');
  await expect(page.locator('#power-up dd')).toHaveText(['40.000', '30', '20']);
  await expect(page.locator('#collection-search').getByText('3*&sombroso&fogo,gelo', { exact: true })).toBeVisible();
  await expect(page.locator('astro-island')).toHaveCount(0);

  await page.getByRole('link', { name: 'Switch to English' }).click();
  await expect(page).toHaveURL(/\/en\/guides\/$/);
  await expect(page.locator('#power-up dd')).toHaveText(['40,000', '30', '20']);
  await expect(page.locator('#collection-search').getByText('3*&shadow&fire,ice', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open tools' })).toHaveAttribute('href', '/en/tools/');
  await expect(page.locator('link[rel="alternate"][hreflang="pt-BR"]')).toHaveAttribute(
    'href',
    'https://raid-lab.pages.dev/pt/guides/'
  );

  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 720 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await expectNoWcagViolations(page, '/en/guides/');
  expect(errors).toEqual([]);
});

test('keeps the raid selection, Mega recommendations and card studio usable at 320px', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/pt/');
  const main = page.getByRole('main');
  await expect(main.getByText('Rotação pausada')).toBeVisible();
  const featured = main.locator('h2[aria-live]');
  const first = await featured.innerText();
  const other = main.locator('button[aria-label^="Destacar "]:not([aria-pressed])').first();
  const second = await other.innerText();
  await other.press('Enter');
  await expect(featured).toHaveText(second);
  await expect(other).toBeFocused();
  await expect(main.getByText('Rotação pausada')).toBeVisible();
  await main.getByRole('button', { name: 'Chefe anterior' }).click();
  await expect(featured).toHaveText(first);
  const dots = main.locator('button[aria-label^="Destacar "][aria-pressed]');
  await dots.nth(1).click();
  await expect(dots.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await main.getByRole('button', { name: 'Próximo chefe' }).click();
  await expect(dots.first()).toHaveAttribute('aria-pressed', 'true');
  const customize = main.getByRole('button', { name: 'Personalizar card' });
  await customize.focus();
  await expect(main.locator('astro-island[ssr]').filter({ has: page.getByText('Personalizar card') })).toHaveCount(0);
  await customize.press('Enter');
  await main.getByLabel(/Endereço de Encontro/).fill('Centro');
  await expect(main.getByRole('img', { name: /Prévia do Card/ })).toHaveAttribute('src', /^data:image\/png/, {
    timeout: 15000,
  });
  await expectNoWcagViolations(page, 'Home studio');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await main.getByRole('button', { name: /Dinamax \/ Gigamax/ }).click();
  await expect(main.getByRole('button', { name: /Escolher chefe/ })).toContainText(/Dinamax|Gigamax/);
  await page.setViewportSize({ width: 1152, height: 900 });
  const toggle = main.getByRole('button', { name: 'Personalizar card' });
  const panel = main.locator(`[id="${await toggle.getAttribute('aria-controls')}"]`);
  expect(await panel.evaluate((el) => el.clientWidth)).toBeGreaterThan(
    2 * (await toggle.evaluate((el) => el.clientWidth))
  );
  const download = page.waitForEvent('download');
  await main.getByRole('button', { name: 'Baixar Card PNG' }).click();
  const png = readFileSync(await (await download).path());
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1080, 1920]);
});

test('cycles Mega suggestions every eight seconds and honors pause in English', async ({ page }) => {
  await page.clock.install();
  await page.goto('/en/');
  const pause = page.getByRole('button', { name: 'Pause', exact: true });
  await expect(pause).toBeVisible();
  const mega = page.locator('main a[href^="/en/dex/"]').first();
  const first = await mega.getAttribute('href');
  await page.clock.runFor(8100);
  await expect(mega).not.toHaveAttribute('href', first!);
  await pause.click();
  const current = await mega.getAttribute('href');
  await page.clock.runFor(8500);
  await expect(mega).toHaveAttribute('href', current!);
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await expect(pause).toBeVisible();
});

test('labels the last known rotation after 48 hours even with Home open', async ({ page }) => {
  const snapshotFile = new URL('../packages/data/snapshots/live-events.json', import.meta.url);
  const snapshot = JSON.parse(readFileSync(snapshotFile, 'utf8')) as { updatedAt: string };
  const expiry = Date.parse(snapshot.updatedAt) + 48 * 60 * 60 * 1000;
  await page.clock.install({ time: new Date(expiry - 60_000) });
  await page.goto('/pt/');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toHaveText('Reides ativas');
  await page.clock.fastForward(61_000);
  await expect(heading).toHaveText('Última rotação de reides');
});

test('exposes the brand and both home pages without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Raid Lab');
  const identity = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(identity!)).toMatchObject({
    '@type': 'WebSite',
    name: 'Raid Lab',
    url: 'https://raid-lab.pages.dev/',
  });
  for (const lang of ['pt', 'en']) {
    await page.locator(`a[href="/${lang}/"]`).first().click();
    await expect(page).toHaveTitle(/^Raid Lab .*Pokémon GO/);
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute('content', 'Raid Lab');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://raid-lab.pages.dev/${lang}/`);
    await expect(page.locator('main a[href="/' + lang + '/raids/"]').first()).toBeVisible();
    await page.goto('/');
  }
  await page.close();
});
