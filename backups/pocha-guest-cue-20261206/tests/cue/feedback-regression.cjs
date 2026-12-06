const {chromium} = require('C:/Users/seo44/AppData/Local/Programs/Python/Python314/Lib/site-packages/playwright/driver/package');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const root = path.resolve(__dirname, '../../www');
const evidence = {scope: 'Offline Chrome, real game entry, virtual clock, touchscreen', errors: []};
const guest = n => '#queue .guest[data-num="' + n + '"]';

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.ProgramFiles + '/Google/Chrome/Application/chrome.exe',
    args: ['--mute-audio', '--disable-breakpad']
  });
  try {
    const page = await browser.newPage({
      locale: 'ko-KR', offline: true, isMobile: true, hasTouch: true,
      viewport: {width: 360, height: 780}
    });
    page.setDefaultTimeout(4000);
    page.on('pageerror', error => evidence.errors.push(error.message));
    await page.clock.install({time: 0});
    await page.clock.pauseAt(1000);
    await page.addInitScript(() => {
      let seed = 638;
      Math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
    });
    await page.goto(pathToFileURL(path.join(root, 'index.html')).href);
    async function tap(selector) {
      const element = page.locator(selector).first();
      const rect = await element.boundingBox();
      assert(rect, 'Visible touch target required: ' + selector);
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      assert(await element.evaluate((node, point) =>
        node.contains(document.elementFromPoint(point.x, point.y)), {x, y}),
        'Touch target is obstructed: ' + selector);
      await page.touchscreen.tap(x, y);
    }

    await tap('.lobby-play');
    assert.match(await page.locator('#satisfaction').innerText(), /100/,
      'The shift starts with 100 satisfaction points');
    await tap(guest(1));
    const recipe = await page.locator('#recipe li').evaluateAll(
      nodes => nodes.map(node => node.dataset.item));
    await tap('#normal-fire');
    for (const item of recipe) await tap('#tray [data-item="' + item + '"]');
    await page.clock.runFor(400);
    const bar = await page.locator('#heat-track').evaluate(node => ({
      position: Number.parseFloat(node.style.getPropertyValue('--position')),
      start: Number.parseFloat(node.style.getPropertyValue('--start')),
      width: Number.parseFloat(node.style.getPropertyValue('--zone'))
    }));
    assert(bar.position > 29 && bar.position < 32,
      'After 0.4 seconds the faster needle should have moved about 30%');
    evidence.after400ms = bar;
    assert(bar.position < bar.start, 'First touch should be outside the target');
    await tap(guest(1));
    assert.equal(await page.locator('#satisfaction-score').innerText(), '95');
    assert.equal(await page.locator(guest(1)).getAttribute('data-mood'), 'tense');
    assert.match(await page.locator('#notice').innerText(), /만족도 −5/);
    assert.equal(await page.locator('#income').innerText(), '0');
    evidence.firstMiss = await page.locator('#notice').innerText();
    await page.screenshot({path: path.join(__dirname, 'regression-miss.png'), animations: 'disabled'});

    await tap(guest(1));
    assert.equal(await page.locator('#satisfaction-score').innerText(), '90',
      'Two separate misses cost five points each');
    await tap(guest(2));
    assert.equal(await page.locator('#satisfaction-score').innerText(), '90',
      'Choosing a different customer is not a slider miss');
    for (let i = 0; i < 200 && !(await page.locator('#now').isVisible()); i++) {
      await page.clock.runFor(16);
    }
    assert(await page.locator('#now').isVisible(), 'Target should be reachable after a miss');
    await tap(guest(1));
    assert.equal(await page.locator('#app').getAttribute('data-phase'), 'pick');
    assert.equal(await page.locator('#satisfaction-score').innerText(), '90');
    assert.equal(await page.locator('#income').innerText(), '350');
    assert.equal(await page.locator('#combo').innerText(), '1');
    await page.screenshot({path: path.join(__dirname, 'regression-served.png'), animations: 'disabled'});

    await tap('#pause');
    await tap('#to-lobby');
    await page.reload();
    await tap('.lobby-play');
    assert.equal(await page.locator('#satisfaction-score').innerText(), '90',
      'Saved satisfaction should survive leaving and re-entering');
    assert.equal(await page.locator('#income').innerText(), '350');
    await tap(guest(2));
    const soup = await page.locator('#recipe li').evaluateAll(nodes => nodes.map(node => node.dataset.item));
    await tap('#pan-button');
    for (const item of soup) await tap('#tray [data-item="' + item + '"]');
    for (let i = 0; i < 21; i++) await tap(guest(2));
    assert.equal(await page.locator('#satisfaction-score').innerText(), '0',
      'Satisfaction cannot go below zero');
    assert.match(await page.locator('#notice').innerText(), /만족도 0/);
    evidence.floor = 0;
    await page.clock.fastForward(180000);
    await page.waitForSelector('#result[open]');
    assert.equal(await page.locator('#totals dd[data-stat="satisfaction"]').innerText(), '0');
    await page.locator('#retry').scrollIntoViewIfNeeded();
    await tap('#retry');
    assert.equal(await page.locator('#satisfaction-score').innerText(), '100',
      'A new shift starts with 100 satisfaction points');

    const high = await browser.newPage({
      locale: 'ko-KR', offline: true, isMobile: true, hasTouch: true,
      viewport: {width: 360, height: 780}
    });
    high.setDefaultTimeout(4000);
    await high.clock.install({time: 0});
    await high.clock.pauseAt(1000);
    await high.addInitScript(() => {
      let seed = 14;
      Math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
    });
    await high.goto(pathToFileURL(path.join(root, 'index.html')).href);
    async function highTap(selector) {
      const rect = await high.locator(selector).first().boundingBox();
      assert(rect, 'High-heat target required: ' + selector);
      await high.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2);
    }
    async function highCook() {
      await highTap(guest(1));
      const items = await high.locator('#recipe li').evaluateAll(
        nodes => nodes.map(node => node.dataset.item));
      await highTap('#high-fire');
      for (const item of items) await highTap('#tray [data-item="' + item + '"]');
    }
    await highTap('.lobby-play');
    assert.equal(await high.locator(guest(1) + ' .order-name').getAttribute('data-char'), 'true');
    await highCook();
    await highTap(guest(1));
    assert.equal(await high.locator('#satisfaction-score').innerText(), '95');
    await high.clock.runFor(2600);
    assert.equal(await high.locator('#app').getAttribute('data-phase'), 'heat');
    await high.clock.runFor(80);
    assert.equal(await high.locator('#app').getAttribute('data-phase'), 'pick');
    assert.match(await high.locator('#notice').innerText(), /태웠어요/);
    assert.equal(await high.locator('#satisfaction-score').innerText(), '95');
    await highCook();
    for (let i = 0; i < 200 && !(await high.locator('#now').isVisible()); i++) {
      await high.clock.runFor(16);
    }
    assert(await high.locator('#now').isVisible());
    await highTap(guest(1));
    assert.equal(await high.locator('#app').getAttribute('data-phase'), 'pick');
    assert.match(await high.locator('#notice').innerText(), /불맛 \+35G/);
    assert.equal(await high.locator('#satisfaction-score').innerText(), '95');
    evidence.highFire = {oneLapSeconds: 2.64, satisfactionAfterMissAndBurn: 95, searTip: 35};
    await high.close();
    assert.deepEqual(evidence.errors, []);
    evidence.pass = true;
    console.log('PASS', JSON.stringify(evidence));
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(__dirname, 'regression-result.json'), JSON.stringify(evidence, null, 2));
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
