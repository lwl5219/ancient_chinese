(function(root) {
  'use strict';
  const rules = root.LuccaPinyinRules || require('../../shared/pinyin-rules').LuccaPinyinRules;
  const words = root.ReflexWords || require('./words').ReflexWords;
  const names = ['单韵母与四声','声母与两拼','三拼音节','复韵母','前鼻韵母','前后鼻音对比','整体认读','易混总复习'];
  const initials = 'b p m f d t n l g k h j q x zh ch sh r z c s y w'.split(' ');
  const finals = 'a o e i u ü ai ei ui ao ou iu ie üe er an en in un ün ang eng ing ong'.split(' ');
  const endings = [...finals,...'ue ia ua uo iao uai ian uan üan iang uang iong'.split(' ')];
  const tips = {
    两拼:'声母轻短，韵母响，两音相连猛一碰。',
    三拼:'声轻介快韵母响，三音连读很顺当。',
    标调:'有 a 不放过，没 a 找 o e，i u 并列标在后，i 上标调把点抹。',
    去点:'小 ü 见了 j q x y，去掉两点还念 ü。见了 n l，两点要留着。'
  };
  const mark = key => rules.mark(key.slice(0,-1),+key.at(-1));
  const position = base => [...base].findIndex((c,i)=>rules.mark(base,1)[i]!==c);
  function accent(base,pos,tone) {
    return base.slice(0,pos)+rules.mark(base[pos],tone)+base.slice(pos+1);
  }
  function diagnose(card,{base,pos,tone,split=false}) {
    // 谁 has two standard readings in the same context.
    const target = card.char==='谁' && base==='shui' ? 'shui' : card.base;
    const a = rules.split(target), b = rules.split(base);
    if (base!==target && /^[jqxynl]/.test(target) && target.replace('ü','u')===base.replace('ü','u'))
      return ['ü 两点规则错',tips.去点];
    if (rules.isWhole(target) && split && base===target)
      return ['整体认读拆开写','整体直读，不拼。点「整体认读」一次选完整。'];
    if (rules.isWhole(target) && base!==target)
      return ['整体认读音节错','听清整个音节，再选或输入完整的拼音。'];
    if (a.i!==b.i && a.f!==b.f) return ['综合错','听一遍，再找声母和韵母。'+tips.两拼];
    if (a.i!==b.i) return ['声母错','听开头的声音。'+tips.两拼];
    if (a.f!==b.f) return ['韵母错',rules.isSanpin(a.i,a.f)?tips.三拼:'听清后半段，韵母读响。'];
    if (pos!==position(target)) return ['标调位置错',tips.标调];
    if (tone!==card.tone) return ['声调错','一声平，二声扬，三声拐弯，四声降。'];
    return [];
  }
  function isSanpin({base}) {
    const {i,f}=rules.split(base);
    return !!rules.isSanpin(i,f);
  }
  function explain({base,text,tone}) {
    if (rules.isWhole(base)) return ['整体直读，不拼',[text]];
    let {i,f} = rules.split(base);
    if (!i) return [base.length===1?'单韵母直读':'零声母直读',[text]];
    if (/^[jqx]$/.test(i)) f=f.replace(/^u/,'ü');
    return rules.isSanpin(i,f.replace('ü','v')) ?
      ['声母 + 介母 + 韵母',[i,f[0],rules.mark(f.slice(1),tone),text]] :
      ['声母 + 韵母',[i,f,text]];
  }

  function stageOf(base) {
    const {i,f} = rules.split(base);
    if (base.length===1) return 1;
    if (rules.isWhole(base)) return 7;
    if (rules.isSanpin(i,f)) return 3;
    if (f.endsWith('ng')) return 6;
    if (f.endsWith('n')) return 5;
    return f.length>1 ? 4 : 2;
  }
  const contrasts = 'b d p q|z zh|c ch|s sh|n l|f h|ie ei|iu ui|an ang|en eng|in ing'.split('|').map(s=>s.split(' '));
  const pair = (a,b)=>a!==b && contrasts.some(g=>g.includes(a)&&g.includes(b));
  function build(audio) {
    const cards=[];
    function add(audioKey,word,base=audioKey.slice(0,-1).replace('v','ü')) {
      if (!audio.has(audioKey)) throw Error('缺少录音 '+audioKey);
      const tone=+audioKey.at(-1), text=rules.mark(base,tone);
      const stage=stageOf(base), stages=[stage];
      const {i,f}=rules.split(base);
      if (['yi','wu','yu'].includes(base)) stages.push(1);
      if (stage===7 && f.length===1) stages.push(2);
      if (stage===5 && ['an','en','in'].includes(f)) stages.push(6);
      if (contrasts.some(g=>g.includes(i)||g.includes(f))) stages.push(8);
      cards.push({id:word?word.char+audioKey:text,...word,audioKey,tone,base,text,stage,stages});
    }
    for (const w of words) add(w.key,w);
    // i、u、ü 自成音节时写作 yi、wu、yu。缺少独立的 ǒ 录音。
    for (const base of 'aoeiuü') for (const tone of '1234') {
      const key=(vowelKeys[base]||base)+tone;
      if (key!=='o3' && !cards.some(c=>c.base===base && c.tone===+tone)) add(key,null,base);
    }
    for (const key of 'fo2 te4 ne4 le4 ke1 re4 za1 ca1 sa1 zha1 cha1 sha1 ru4 wa1 ya1'.split(' '))
      if (!cards.some(c=>c.audioKey===key)) add(key);
    return cards;
  }
  function makeTasks(cards) {
    // Homophones share one reading, but have separate writing prompts.
    const readings=new Set(), tasks=[];
    for (const card of cards) {
      if (!readings.has(card.text)) {
        readings.add(card.text);
        tasks.push({card,kind:'read'});
      }
      if (card.word) tasks.push({card,kind:'write'});
    }
    return tasks;
  }
  function sample(tasks) {
    const list=[];
    for (const kind of ['read','write']) for (let n=1;n<=8;n++) {
      const candidates=tasks.filter(t=>t.kind===kind && t.card.stages.includes(n)
        && !list.some(x=>x.card.audioKey===t.card.audioKey));
      const core=candidates.filter(t=>t.card.stage===n);
      list.push(shuffle(core.length?core:candidates)[0]);
    }
    return list;
  }
  function shuffle(list) {
    const out=list.slice();
    for (let i=out.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  // Start with the least practised card, then look for a close contrast.
  function paired(list,stage) {
    const rest=list.slice(), result=[];
    const groups=stage===6?contrasts.slice(-3):contrasts;
    while (rest.length && result.length<10) {
      const first=rest.shift();
      result.push(first);
      const a=rules.split(first.card.base);
      let best=-1, score=0;
      rest.forEach(({card},i)=>{
        const b=rules.split(card.base);
        const match=['i','f'].some(k=>a[k]!==b[k] && groups.some(g=>g.includes(a[k])&&g.includes(b[k])));
        if (!match) return;
        const rank=1+Number(first.card.tone===card.tone)+3*Number(a.i===b.i||a.f===b.f);
        if (rank>score) {best=i;score=rank;}
      });
      if (best>=0 && result.length<10) result.push(rest.splice(best,1)[0]);
    }
    return result;
  }
  // Standalone vowels use the same recordings as their zero-initial spellings.
  const vowelKeys={i:'yi',u:'wu',ü:'yu'};
  function slowKeys(card,audio) {
    const {i,f}=rules.split(card.base);
    const medial=/^[jqx]$/.test(i) && f[0]==='u'?'ü':f[0];
    const final=f.slice(1)+card.tone;
    // No isolated initials. Never substitute a similar sounding syllable.
    return [null,vowelKeys[medial]+'1',final,card.audioKey].map(k=>k && audio.has(k)?k:null);
  }
  function choicePool(audio,cards) {
    // The recording inventory follows Unihan kTGHZ2013 (see audio/CREDITS.txt).
    // Keep only four-tone spellings supported by the exercise keyboard.
    const pool=cards.filter(c=>'iuü'.includes(c.base));
    for (const audioKey of audio.keys()) {
      if (!/^[a-z]+[1-4]$/.test(audioKey)) continue;
      const base=audioKey.slice(0,-1).replace('v','ü');
      if (!endings.includes(rules.split(base).f) || /^[jqxy]ü/.test(base) || !audio.has(audioKey)) continue;
      pool.push({audioKey,base,tone:+audioKey.at(-1),text:mark(audioKey)});
    }
    return pool;
  }
  function specialty(tasks,pool,mode) {
    const reads=tasks.filter(t=>t.kind==='read');
    if (mode==='sanpin') return reads.filter(t=>isSanpin(t.card));
    const counts=new Map();
    for (const c of pool) counts.set(c.base,(counts.get(c.base)||0)+1);
    return reads.filter(t=>counts.get(t.card.base)>=3)
      .sort((a,b)=>counts.get(b.card.base)-counts.get(a.card.base));
  }
  function options(card,pool,mode) {
    const a=rules.split(card.base);
    const sound=c=>c.audioKey==='shei2'?'shui2':c.audioKey;
    const used=new Set([sound(card)]), choices=[card];
    const buckets=Array.from({length:7},()=>[]);
    for (const c of pool) {
      if (used.has(sound(c)) || (card.base.length===1)!==(c.base.length===1)) continue;
      if (mode==='sanpin' && !isSanpin(c)) continue;
      const b=rules.split(c.base);
      const tone=c.tone===card.tone;
      let rank;
      if (mode==='sanpin') {
        const similar=a.i===b.i && (a.f[0]===b.f[0] || a.f.slice(1)===b.f.slice(1));
        rank=c.base===card.base?1:similar && tone?0:similar?2:a.f===b.f?3:tone?4:5;
      } else {
        const close=(a.i===b.i && pair(a.f,b.f)) || (a.f===b.f && pair(a.i,b.i));
        rank=mode==='tones' && c.base===card.base?0:
          close && tone?1:c.base===card.base?2:close?3:
          a.i===b.i || a.f===b.f ? (tone?4:5) : 6;
      }
      buckets[rank].push(c);
    }
    // Reserve one spot for each contrast, then fill from the remaining candidates.
    if (mode==='sanpin') {
      if (!buckets[0].length) buckets[0]=buckets[2].splice(0);
      for (const rank of [0,1]) {
        const group=shuffle(buckets[rank]);
        buckets[rank]=group.splice(0,1);
        buckets[2].push(...group);
      }
    }
    for (const bucket of buckets) {
      for (const c of shuffle(bucket)) {
        if (used.has(sound(c))) continue;
        choices.push(c);
        used.add(sound(c));
        if (choices.length===4) return shuffle(choices);
      }
    }
    throw Error('拼音选项不足 '+card.text);
  }

  const markCore='hao3 shui3 liu4 qiu2 xue2 zhuang4 hua1 xiao3 tian2 niu2 gui4 juan3'.split(' ');
  const markExtra='gou3 duo1 huo3 jue2 dui4 lve4 nve4 xuan3 gua1 hui2 jiu3'.split(' ');
  function markTip(base) {
    const letter=base[position(base)];
    return {a:'有 a 不放过，标在 a 上。',o:'没有 a，找 o，标在 o 上。',
      e:'没有 a、o，找 e，标在 e 上。'}[letter] || 'i、u 并列，标在后面的 '+letter+' 上。';
  }

  // 每行依次为目标和三个对照音。三拼先列丢韵母、丢介母的读法。
  // xan、do 等不能直接拼时，改用独立韵母或相近的合法音节。
  const focusRows={
    medial:[
      'hua1 hu1 ha1 hua2','tian2 ti2 tan2 tian1','xuan3 xu3 an3 xian3',
      'gua1 gu1 ga1 gua4','zhuang1 zhu1 zhang1 zhuang4','quan1 qu1 an1 qian1',
      'duo1 du1 o1 dou1','shuo1 shu1 o1 shou1','huo3 hu3 wo3 hou3',
      'xiao3 xi3 ao3 xiao4','jia1 ji1 a1 jia3','zuo4 zu3 o4 zou4',
      'nian2 ni2 nan2 nian4','liang2 li2 lang2 liang3','huan1 hu1 han1 huang1'
    ],
    umlaut:[
      'nv3 nu3 nu2 lv3','lv4 lu4 lu2 nv4','yu3 wu3 nu3 lv3',
      'nu3 nv3 lu3 lv3','lu4 lv4 nu4 nv4','zhu2 ju2 zu2 lu2',
      'qu4 ku4 chu4 xu4','xue2 hu2 xie2 jue2','ju1 zhu1 gu1 qu1','xu1 shu1 hu1 ju1'
    ],
    nasal:[
      'yin1 ying1 xin1 xing1','ming2 min2 lin2 ling2','xin1 xing1 qin1 qing1',
      'ying1 yin1 xing1 xin1','yin2 ying2 lin2 ling2','ying2 yin2 ming2 min2',
      'yin3 ying3 min3 ming3','ying3 yin3 ming3 min3','min2 ming2 ling2 lin2',
      'xing1 xin1 qing1 qin1','qin1 qing1 xin1 xing1','qing1 qin1 xing1 xin1',
      'fen1 feng1 zhen1 zheng1','feng1 fen1 zheng1 zhen1','lin2 ling2 min2 ming2','ling2 lin2 ming2 min2'
    ]
  };
  function drills(pool,tasks) {
    // Prefer the existing reading card so its box and review date stay shared.
    const byKey=new Map(pool.map(c=>[c.audioKey,c]));
    for (const {kind,card} of tasks)
      if (kind==='read' && card.base.length>1) byKey.set(card.audioKey,card);
    function lookup(key) {
      if (!byKey.has(key)) throw Error('缺少练习录音 '+key);
      return byKey.get(key);
    }
    const mark=[...markCore,...markExtra].map(key=>({
      kind:'mark',group:'mark',card:lookup(key),priority:markCore.includes(key)
    }));
    const groups=Object.entries(focusRows).map(([group,rows])=>rows.map((row,i)=>{
      const options=row.split(' ').map(lookup);
      const card=options[0];
      const tip=group==='medial'?'声轻介快韵母响，中间的音不能丢。':group==='umlaut'?tips.去点:
        card.base.startsWith('f')?'en 是前鼻音，eng 是后鼻音，最后的 g 要读出来。':
          'in 是前鼻音，ing 是后鼻音，最后的 g 要读出来。';
      return {kind:'read',group,card,options,tip,priority:i<3};
    }));
    return {mark,groups};
  }
  function drillRound(bank,mode,attempts={}) {
    function pick(list,n) {
      const count=t=>attempts[t.group]?.[t.card.audioKey]||0;
      return shuffle(list).sort((a,b)=>count(a)-count(b)||b.priority-a.priority).slice(0,n);
    }
    if (mode==='mark') return pick(bank.mark,10);
    const reads=bank.groups.flatMap(group=>pick(group,3));
    const marks=bank.mark.filter(t=>!reads.some(r=>r.card.audioKey===t.card.audioKey));
    return shuffle([...reads,...pick(marks,3)]);
  }

  function day(date=new Date(),offset=0) {
    const d=new Date(date);
    d.setDate(d.getDate()+offset);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function record(old={}, {ms,error='',hint,limit,kind='write',placement}, date=new Date()) {
    const correct=!error, fast=correct && !hint && ms<=limit;
    let box=old.box||1, fastDays=old.fastDays||[];
    if (placement) box=fast?3:1;
    else if (old.mastered && (correct?ms>limit*1.5:kind==='write')) box=2;
    else if (!correct) box=1;
    else if (fast) box=Math.min(3,box+1);
    if ((old.mastered && box<3) || (kind==='read' && box===1)) fastDays=[];
    if (fast && (kind==='read' || box===3)) fastDays=[...new Set([...fastDays,day(date)])];
    const attempts=(old.attempts||0)+1;
    return {box,fastDays,mastered:box===3 && fastDays.length>=3,
      nextDue:day(date,[0,1,2,7][box]),
      attempts,hits:(old.hits||0)+Number(correct),lastMs:ms,lastError:error,
      avgMs:((old.avgMs||0)*(attempts-1)+ms)/attempts};
  }
  function review(items,today=day()) {
    const boxes=[1,2,3].map(n=>shuffle(items.filter(t=>t.stat?.box===n && t.stat.nextDue<=today))
      .sort((a,b)=>a.stat.nextDue.localeCompare(b.stat.nextDue)));
    const [first,second,third]=boxes;
    return [...first.slice(0,8),...second.slice(0,1),...third.slice(0,1),
      ...first.slice(8),...second.slice(1),...third.slice(1)].slice(0,10);
  }
  root.Reflex={names,initials,finals,endings,tips,whole:rules.WHOLE,mark,position,accent,diagnose,explain,
    build,makeTasks,sample,shuffle,paired,choicePool,isSanpin,slowKeys,specialty,options,drills,drillRound,markTip,day,record,review};
})(typeof window==='undefined'?this:window);
