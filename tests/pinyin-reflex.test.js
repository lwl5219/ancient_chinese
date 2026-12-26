const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const audio = require('../www/shared/pinyin-audio').LuccaPinyinAudio;
const {build, names, mark, record, level, pick} = require('../www/pinyin/reflex/bank').Reflex;
const bank = build(audio);

test('every card has a unique progress key and a local, nonempty recording', () => {
  assert.equal(new Set(bank.cards.map(c => c.id)).size, bank.cards.length);
  for (const {key,tone} of bank.cards) {
    assert.match(key, /^[a-z]+[1234]$/);
    assert.equal(tone, Number(key.at(-1)));
    assert.ok(audio.has(key), key);
    const url = audio.url(key);
    assert.match(url, /^\/(pinyin|shared)\/audio\/[\w.-]+\.mp3$/);
    assert.ok(fs.statSync(path.join(__dirname,'../www',url)).size > 0, key);
  }
});

test('textbook sets and readings, including carrier syllables', () => {
  const labels = i => bank.pool(i,0).map(c => c.text);
  assert.equal(labels(1).join(' '),'b p m f d t n l g k h j q x zh ch sh r z c s y w');
  assert.equal([...labels(0).slice(0,6), ...labels(2), ...labels(3)].join(' '),
    'a o e i u ü ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong');
  assert.equal(labels(4).join(' '),'zhi chi shi ri zi ci si yi wu yu ye yue yuan yin yun ying');
  assert.equal(bank.pool(1,0).find(c=>c.text==='n').key,'ne4');
  assert.equal(bank.pool(4,0).find(c=>c.text==='ri').key,'ri4');
  assert.equal(bank.pool(0,1).length,23);
  assert.ok(!labels(0).includes('ǒ'));
});

test('tone placement, ü and spelling rules', () => {
  assert.deepEqual(['lv1','lv2','lv3','lv4','lve4','yu3','liu2','dui1','ou3','xue2','jia3'].map(mark),
    ['lǖ','lǘ','lǚ','lǜ','lüè','yǔ','liú','duī','ǒu','xué','jiǎ']);
  for (const c of bank.pool(5,2).filter(c => c.rule)) {
    assert.deepEqual(bank.options(c).sort(), [c.text,c.text.replace('ǔ','ǚ')].sort());
  }
  names.forEach((_,stage) => {
    const tones = bank.pool(stage,1);
    assert.deepEqual(new Set(tones.map(c => c.tone)),new Set([1,2,3,4]));
    if (stage) for (const c of tones) assert.equal(c.text,mark(c.key));
  });
});

test('choice questions always have one answer and real contrasts', () => {
  names.forEach((_,i) => {
    for (const c of bank.pool(i,2)) {
      const choices = bank.options(c);
      assert.ok(choices.includes(c.text), c.id);
      assert.equal(choices.length, new Set(choices).size);
      assert.ok(choices.length>=2 && choices.length<=4,c.id);
    }
  });
  for (const pair of ['duī diū','liě lěi','yín yíng','dūn dōng','sī shī','ná lá']) {
    const [x,y] = pair.split(' ');
    assert.ok(bank.options(bank.pool(5,2).find(c=>c.text===x)).includes(y));
  }
});

test('mastery uses both speed and accuracy, weights errors and avoids adjacent repeats', () => {
  const slow = record(null,true,3000);
  const error = record(null,false,900);
  const good = record(slow,true,1000);
  const fast = record(record(record(null,true,900),true,1200),true,900);
  assert.deepEqual(good,{n:2,hits:2,avg:2000});
  assert.deepEqual([undefined,slow,error,good,fast].map(level),[0,1,1,2,3]);
  const [a,b] = bank.cards;
  const stats = {[a.id]:error,[b.id]:fast};
  assert.equal(pick([a,b],stats,null,()=>.9),a);
  assert.equal(pick([a,b],stats,null,()=>.99),b);
  assert.equal(pick([a,b],stats,a),b);
  assert.equal(pick([a],stats,a),a);
});

test('examples use the expected syllable, including ü and nasal finals', () => {
  const keys = stage => bank.pool(stage,0).map(c=>c.key);
  assert.deepEqual(keys(0).slice(0,6), 'a1 o1 e1 yi1 wu1 yu1'.split(' '));
  assert.deepEqual(keys(1), 'bo1 po1 mo1 fo2 de1 te4 ne4 le4 ge1 ke1 he1 ji1 qi1 xi1 zhi1 chi1 shi1 ri4 zi1 ci1 si1 yi1 wu1'.split(' '));
  assert.deepEqual(keys(2), 'ai1 ei2 wei1 ao1 ou1 you1 ye1 yue1 er2'.split(' '));
  assert.deepEqual(keys(3), 'an1 en1 yin1 wen1 yun1 ang1 beng1 ying1 dong1'.split(' '));
  for (const card of bank.pool(4,0)) assert.equal(card.key.slice(0,-1),card.text);
});

test('listening contrasts use distinct recordings and stable consonant groups', () => {
  names.forEach((_,stage) => {
    const pool = bank.pool(stage,2);
    const sounds = new Map(pool.map(c=>[c.text,audio.url(c.key)]));
    for (const card of pool.filter(c=>!c.rule)) {
      const urls = bank.options(card).map(label=>sounds.get(label));
      assert.ok(urls.every(Boolean),card.id);
      assert.equal(new Set(urls).size,urls.length,card.id);
    }
  });
  for (const group of ['b p','d t','j q x','s sh r','n l','c ch','z zh']) {
    const labels = group.split(' ');
    for (const text of labels) {
      const card = bank.pool(1,2).find(c=>c.text===text);
      assert.deepEqual(new Set(bank.options(card)),new Set(labels));
    }
  }
});
