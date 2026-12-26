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
