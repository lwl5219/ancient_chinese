'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../www/astro');
const han = /\p{Script=Han}/u;

test('Every museum string has a nonempty English translation', async () => {
  const { default: catalog } = await import('../www/astro/english.js');
  const used = new Set();
  for (const name of fs.readdirSync(root)) {
    if (!name.endsWith('.js') || name === 'english.js') continue;
    const source = fs.readFileSync(path.join(root, name), 'utf8');
    const code = source.replace(/tr\('([^'\n]+)'\)/g, (_, key) => {
      assert.ok(Object.hasOwn(catalog, key), name + ': ' + key);
      used.add(key);
      return '';
    });
    if (name !== 'boot.js') assert.doesNotMatch(code, han, name);
    else assert.match(code, /The museum couldn’t load/);
  }
  for (const [key, translation] of Object.entries(catalog)) {
    assert.ok(used.has(key), key);
    assert.ok(translation.trim(), key);
    assert.doesNotMatch(translation, han, key);
    assert.deepEqual(translation.match(/{\w+}/g)?.sort(), key.match(/{\w+}/g)?.sort(), key);
    assert.equal(translation.split('|').length, key.split('|').length, key);
  }
});

test('English keeps all 50 quiz questions, option positions, answers and scenes', async () => {
  const { quiz } = await import('../www/astro/data.js');
  const { default: catalog } = await import('../www/astro/english.js');
  // Run with a fresh module cache, just like a language reload.
  const en = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
    globalThis.document = { documentElement: { lang: 'en' } };
    const { quiz } = await import('./data.js');
    console.log(JSON.stringify(quiz));
  `], { cwd: root }));
  assert.equal(quiz.length, 50);
  assert.equal(en.length, 50);
  const translate = value => han.test(value) ? catalog[value] : value;
  quiz.forEach(([question, options, correct, note, scene], i) => {
    assert.deepEqual(en[i], [translate(question), options.map(translate), correct, translate(note), scene]);
    assert.equal(new Set(en[i][1]).size, 3);
    assert.doesNotMatch(JSON.stringify(en[i]), han);
  });
});

test('Static text, loader and styling have English coverage', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const markup = html.replace(/<noscript>[\s\S]*?<\/noscript>/, '');
  assert.match(html, /<noscript>[\s\S]*?lang="en"/);
  for (const match of markup.matchAll(/<([^>]+)>([^<]*)/g)) {
    const [, tag, text] = match;
    if (han.test(tag + text)) {
      const translation = tag.match(/data-en="([^"]+)"/)?.[1];
      assert.ok(translation?.trim(), tag);
      assert.doesNotMatch(translation, han);
    }
  }
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'atlas.css'), 'utf8'), han);
});

test('URL overrides stored language, and denied storage still allows switching', () => {
  const vm = require('node:vm');
  const script = fs.readFileSync(path.join(root, 'language.js'), 'utf8');
  function read(query, stored, blocked = false) {
    const document = { documentElement: {}, querySelector: () => null, querySelectorAll: () => [] };
    const location = { href: 'file:///astro/index.html' + query };
    const localStorage = {
      setItem(key, value) { assert.equal(key, 'lucca-lang'); stored = value; },
      getItem(key) { assert.equal(key, 'lucca-lang'); return stored; },
    };
    vm.runInNewContext(script, { URL, location, document, get localStorage() {
      if (blocked) throw new Error('Storage disabled');
      return localStorage;
    } });
    return [document.documentElement.lang, stored];
  }
  assert.deepEqual(read(''), ['zh-CN', undefined]);
  assert.deepEqual(read('?lang=fr', 'en'), ['en', 'en']);
  assert.deepEqual(read('?lang=zh', 'en'), ['zh-CN', 'zh']);
  assert.deepEqual(read('?lang=en', 'zh'), ['en', 'en']);
  assert.deepEqual(read('?lang=en', undefined, true), ['en', undefined]);
  assert.deepEqual(read('', undefined, true), ['zh-CN', undefined]);
});
