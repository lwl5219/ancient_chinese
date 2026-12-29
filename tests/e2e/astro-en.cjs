// node tests/e2e/astro-en.cjs /tmp/stage-astro-en
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { setTimeout: delay } = require('node:timers/promises');
const { run, controls } = require('./browser.cjs');

async function english(send, guwen, www, mobile) {
  const { evaluate, wait, click, navigate } = controls(send);
  const width = mobile ? 390 : 1280;
  const height = mobile ? 844 : 960;
  await send('Emulation.setDeviceMetricsOverride', { width, height, mobile, deviceScaleFactor: 1 });
  await send('Storage.clearDataForOrigin', { origin: www, storageTypes: 'all' });
  const ready = 'window.__astro?.ready() && document.querySelector("#loader").hidden';
  async function check(id) {
    await wait(ready);
    const problems = await evaluate(`(() => {
      const text = [document.title, getComputedStyle(document.querySelector("aside"), "::before").content, document.querySelector('meta[name=description]').content];
      for (const el of document.querySelectorAll('body *:not(script,style,noscript)')) {
        text.push(el.ariaLabel, el.title, el.alt);
        if (el.dataset.lang !== 'zh')
          for (const node of el.childNodes) if (node.nodeType === 3) text.push(node.textContent);
      }
      // The language switch itself keeps its requested Chinese character.
      const issues = text.filter(t => t && /[一-鿿]|undefined/.test(t));
      if (document.documentElement.scrollWidth > innerWidth) issues.push('page too wide');
      for (const el of document.querySelectorAll('nav, #modes, #controls, aside, .hall, button:not(#labels button), #stamp, #inset'))
        if (el.scrollWidth > el.clientWidth + 1) issues.push('overflow: '+el.outerHTML.slice(0,150));
      // Tiny labels use an offset marker pseudo-element. Measure the text
      // itself so its leader line doesn't count as overflowing copy.
      for (const el of document.querySelectorAll('#labels :is(button,span):not([hidden])')) {
        const range = document.createRange();
        range.selectNodeContents(el);
        if (range.getBoundingClientRect().width > el.clientWidth + 1) issues.push(el.textContent);
      }
      return issues;
    })()`);
    assert.deepEqual(problems, [], id + ' ' + JSON.stringify(problems));
  }
  async function scene(id) {
    const selector = '[data-testid="' + id + '"]';
    await wait('document.querySelector(' + JSON.stringify(selector) + ')');
    await click(selector);
    await check(id);
  }
  async function shot(name) {
    const dir = '/tmp/astro-en-work';
    fs.mkdirSync(dir, { recursive: true });
    await evaluate('scrollTo(0, 0)');
    await delay(850);
    const { data } = await send('Page.captureScreenshot', { captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height: await evaluate('document.documentElement.scrollHeight'), scale: 1 } });
    fs.writeFileSync(dir + '/' + name + '-' + width + '.png', Buffer.from(data, 'base64'));
  }

  await navigate(www + '/astro/index.html?lang=en&keep=1#sky');
  await wait(ready + ' && document.documentElement.lang === "en"');
  await check('solar');
  assert.equal(await evaluate('localStorage.getItem("lucca-lang")'), 'en');
  await wait('document.querySelector("#labels button:not([hidden])")');
  assert.match(await evaluate('document.querySelector("#labels").textContent'), /Earth|Jupiter|Saturn/);
  assert.match(await evaluate('document.querySelector(".sky-facts").textContent'), /Sunlight/);
  assert.equal(await evaluate('document.querySelector("[data-lang=en]").ariaPressed'), 'true');
  assert.ok(await evaluate('document.querySelector("#fallback").hidden'));
  await shot('solar');
  await scene('body-5');
  assert.match(await evaluate('document.querySelector("aside").innerText'), /Jupiter[\s\S]*Mean radius[\s\S]*Great Red Spot/);
  await shot('jupiter');
  await click('[data-lang=zh]');
  await wait(ready + ' && document.documentElement.lang === "zh-CN" && document.querySelector("aside").innerText.includes("木星")');
  assert.equal(await evaluate('localStorage.getItem("lucca-lang")'), 'zh');
  assert.ok(await evaluate('location.search.includes("keep=1") && location.hash === "#sky"'));
  await navigate(www + '/');
  await wait('document.querySelector("[data-lang=zh]")?.ariaPressed === "true" && document.querySelector(".name")?.textContent === "古文"');
  await click('[data-lang=en]');
  await wait('document.querySelector(".name")?.textContent === "Classical Chinese"');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".name")].map(el => el.innerText)'),
    ['Classical Chinese', 'English', 'AI', 'Astronomy', 'River of Time']);
  for (const hall of ['astro', 'history'])
    assert.ok(await evaluate(`document.querySelector('a[href="/${hall}/index.html?lang=en"]')`));
  assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
  assert.doesNotMatch(await evaluate('document.querySelector("main").innerText'), /[一-鿿]/);
  if (!mobile) await shot('home');
  await navigate(www + '/astro/index.html');
  await wait(ready + ' && document.documentElement.lang === "en"');
  await scene('tab-quiz');
  assert.equal(await evaluate('document.querySelector(".progress").ariaLabel'), 'Question 1');
  assert.equal(await evaluate('document.querySelectorAll(".answers button").length'), 3);
  if (!mobile) await shot('quiz');
  for (let i = 0; i < 12; i++) {
    await scene('answer-0');
    await scene('next');
  }
  await scene('restart');
  console.log(width, 'English quiz, home and solar cards passed');
  if (process.env.ASTRO_CRAWL) await crawl(scene);
  await navigate(www + '/?lang=zh');
  await wait('document.querySelector("[data-lang=zh]")?.ariaPressed === "true" && document.querySelector(".name")?.textContent === "古文"');
  assert.equal(await evaluate('localStorage.getItem("lucca-lang")'), 'zh');
}

async function crawl(scene) {
  const walk = async ids => {
    for (const id of ids.split(' ')) await scene(id);
    console.log('Checked', ids);
  };
  await scene('tab-solar');
  for (const id of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16]) {
    await scene('body-' + id);
    if (id !== 10) await scene('detail');
    if (id === 2) await scene('venus-surface');
    const moons = {4:'phobos deimos',5:'io europa ganymede callisto',6:'titan enceladus',
      7:'titania miranda',8:'triton',9:'charon',14:'hiiaka namaka'};
    if (moons[id]) for (const moon of moons[id].split(' ')) {
      await scene('moon-' + moon);
      if (moon === 'titan') await scene('titan-lakes');
    }
    await scene('back');
  }
  await walk('body-main ride back body-kuiper back body-edge back belt-oort back voyager back compare ruler linear');
  await walk('tab-stars star-0 star-1 star-2 star-3 star-4 star-5 star-6 massive star-7 star-12 star-8 star-9 pulsar blackhole bh-stellar bh-sgr bh-m87 neptune-guide');
  await walk('tab-famous famous-sirius famous-betelgeuse orbit-guide famous-constellations const-orion constellation-depth const-summer famous-compare level-0 level-1 level-2 level-3');
  await walk('tab-galaxy spot-0 spot-1 spot-2 spot-3 spot-4 galaxy-ladder scale-0 scale-1 scale-2 scale-3 galaxy-trappist planet-b planet-c planet-d planet-e planet-f planet-g planet-h galaxy-nebulae nebula-pillars galaxy-timeline epoch-1 epoch-2 epoch-3 epoch-4 epoch-5');
  await walk('galaxy-observatories obs-jwst obs-csst obs-fast obs-compare explore-stations station-iss station-compare explore-moon-mars craft-change4 sample-change5 sample-change6 craft-apollo11 craft-tianwen1 craft-perseverance explore-deepspace craft-cassini craft-parker craft-voyager craft-newhorizons explore-rockets explore-where');
  await walk('where-leo where-moon where-l2 where-sun where-mars where-saturn where-kuiper where-interstellar');
  await walk('tab-moon earth-solar eclipse-annular earth-lunar earth-season season-0 season-1 season-2 season-3');
}
run(english).catch(error => { console.error(error); process.exitCode = 1; });
