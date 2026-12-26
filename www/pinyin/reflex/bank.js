(function (root) {
  'use strict';
  const names = ['单韵母与四声', '声母', '复韵母与 er', '鼻韵母', '整体认读音节', '易混音', '常用拼读'];
  const vowels = 'aoeiuü';
  const accents = ['āáǎà', 'ōóǒò', 'ēéěè', 'īíǐì', 'ūúǔù', 'ǖǘǚǜ'];

  function mark(key) {
    const word = key.slice(0, -1).replace('v', 'ü');
    const main = word.match(/a|e|ou/)?.[0][0] || word.match(/[iouü]/g).pop();
    return word.replace(main, accents[vowels.indexOf(main)][Number(key.at(-1)) - 1]);
  }

  // Each group supplies its own distractors. Keep spelling contrasts separate
  // from sound contrasts so two equivalent readings never compete.
  function build(audio) {
    const groups = [];
    function add(stage, title, entries, rule = '') {
      const cards = entries.map(entry => {
        const [key, label] = entry.split(':');
        if (!audio.has(key)) throw Error('缺少录音 ' + key);
        const text = label || mark(key);
        return {stage, key, text, rule, tone: Number(key.at(-1)), id: stage + '/' + text};
      });
      groups.push({stage, title, cards});
    }
    function basic(stage, title, pairs) {
      add(stage, title, pairs.split(' '));
    }
    basic(0, '单韵母', 'a1:a o1:o e1:e yi1:i wu1:u yu1:ü');
    for (const tone of '1234') {
      const entries = ['a','o','e','yi','wu','yu'].map((base,i) =>
        base + tone + ':' + accents[i][tone-1]);
      add(0, '一二三四'[tone-1] + '声', entries.filter(e => e !== 'o3:ǒ'));
    }
    // These are full syllable examples, not isolated consonants. Some
    // syllables (fo, te, ne, le, ri) have no first-tone recording.
    basic(1, '声母', 'bo1:b po1:p mo1:m fo2:f de1:d te4:t ne4:n le4:l ge1:g ke1:k he1:h ji1:j qi1:q xi1:x zhi1:zh chi1:ch shi1:sh ri4:r zi1:z ci1:c si1:s yi1:y wu1:w');
    basic(2, '复韵母与特殊韵母', 'ai1:ai ei2:ei wei1:ui ao1:ao ou1:ou you1:iu ye1:ie yue1:üe er2:er');
    basic(3, '前鼻韵母', 'an1:an en1:en yin1:in wen1:un yun1:ün');
    basic(3, '后鼻韵母', 'ang1:ang beng1:eng ying1:ing dong1:ong');
    basic(4, '整体认读音节', 'zhi1:zhi chi1:chi shi1:shi ri4:ri zi1:zi ci1:ci si1:si yi1:yi wu1:wu yu1:yu ye1:ye yue1:yue yuan1:yuan yin1:yin yun1:yun ying1:ying');
    for (const [title, keys] of [
      ['b / d / p / q', 'bo1:b de1:d po1:p qi1:q'], ['n / l', 'na2 la2'],
      ['z / zh', 'zi1 zhi1'], ['c / ch', 'ci1 chi1'], ['s / sh', 'si1 shi1'],
      ['in / ing', 'yin2 ying2'], ['en / eng', 'ben3 beng3'], ['an / ang', 'an1 ang1'],
      ['un / ong', 'dun1 dong1'], ['ui / iu', 'dui1 diu1'], ['ie / ei', 'lie3 lei3'],
      ['j q x y 和 ü', 'ju1 qu1 xu1 yu1'], ['n l 和 ü', 'nv3 lv3']
    ]) basic(5, title, keys);
    add(5, 'ü 省点 · 选正确写法', ['ju3','qu3','xu3','yu3'], '见到 j、q、x、y，ü 去掉两点');
    for (const keys of ['ba1 pa1 ma1 fa1','da4 ta4 na4 la4','ge1 ke1 he1',
      'ji1 qi1 xi1','zhu2 chu2 shu2','zao3 cao3 sao3','mao2 miao2',
      'hua1 gua1','shui3 shou3','shan1 shang1','xin1 xing1','tian1 ting1',
      'xue4 yue4','jia1 jia2 jia3 jia4','lu4 lv4 lve4']) add(6, '拼读', keys.split(' '));
    // Keep textbook readings fixed. Tone drills use every recorded tone
    // of those syllables, with separate progress for each marked spelling.
    const base = groups.flatMap(g => g.cards);
    const tonePools = names.map((_,stage) => {
      const items = base.filter(c => c.stage === stage);
      if (stage === 0) return items.filter(c => !vowels.includes(c.text));
      const variants = new Set();
      for (const card of items) {
        for (const tone of '1234') {
          const key = card.key.slice(0,-1) + tone;
          if (audio.has(key)) variants.add(key);
        }
      }
      const existing = items.filter(c => c.text === mark(c.key));
      existing.forEach(c => variants.delete(c.key));
      add(stage, '四声拼读', [...variants]);
      const extra = groups.at(-1);
      extra.tones = true;
      return existing.concat(extra.cards);
    });
    const cards = groups.flatMap(g => g.cards);
    const pool = (stage, mode) => mode === 1 ? tonePools[stage] : base.filter(c => c.stage === stage);
    function options(card) {
      if (card.rule) return shuffle([card.text, card.text.replace('ǔ','ǚ')]);
      if (card.stage === 0 && !vowels.includes(card.text)) {
        return shuffle(tonePools[0].filter(c => c.key.slice(0,-1) === card.key.slice(0,-1)).map(c => c.text));
      }
      const cluster = ['bp','dt','nl','z zh','c ch','s sh r','gkh','jqx','mf','yw','ai ei','ui iu','ie üe','ao ou','er ei','an ang','en eng','in ing','un ong ün','zhi zi','chi ci','shi si ri','yi yin ying','wu yu','ye yue','yuan yun']
        .map(s => s.includes(' ') ? s.split(' ') : [...s]).find(set => set.includes(card.text));
      const group = groups.find(g => g.cards.includes(card));
      const source = cluster && [1,2,3,4].includes(card.stage)
        ? base.filter(c => c.stage === card.stage && cluster.includes(c.text)) : group.cards;
      const rest = shuffle(source.filter(c => c !== card).map(c => c.text));
      return shuffle([card.text, ...rest.slice(0,3)]);
    }
    return {groups, cards, pool, options};
  }
  function shuffle(items) {
    for (let i = items.length-1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i+1));
      [items[i],items[j]] = [items[j],items[i]];
    }
    return items;
  }
  function record(prev, correct, ms) {
    const {n=0, hits=0, avg=0} = prev || {};
    return {n:n+1, hits:hits+Number(correct), avg:(avg*n+ms)/(n+1)};
  }
  function level(stat) {
    if (!stat) return 0;
    const rate = stat.hits/stat.n;
    if (rate < .8 || stat.avg > 2500) return 1;
    return stat.n >= 3 && rate >= .9 && stat.avg <= 1500 ? 3 : 2;
  }
  function pick(pool, stats, last, random = Math.random) {
    const choices = pool.filter(c => pool.length === 1 || c !== last);
    const weights = choices.map(c => [5,9,2,.5][level(stats[c.id])]);
    let r = random() * weights.reduce((a,b) => a+b,0);
    return choices.find((_,i) => (r -= weights[i]) < 0) || choices.at(-1);
  }
  root.Reflex = {names, mark, build, record, level, pick};
})(typeof window === 'undefined' ? module.exports : window);
