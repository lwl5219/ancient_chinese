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
  function explain({base,text}) {
    if (rules.isWhole(base)) return ['整体直读，不拼',[text]];
    let {i,f} = rules.split(base);
    if (!i) return [base.length===1?'单韵母直读':'零声母直读',[text]];
    if (/^[jqx]$/.test(i)) f=f.replace(/^u/,'ü');
    return rules.isSanpin(i,f.replace('ü','v')) ?
      ['声母 + 介母 + 韵母',[i,f[0],f.slice(1),text]] :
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
    // Standalone vowels use carrier recordings where the isolated sound is absent.
    for (const base of 'aoeiuü') for (const tone of '1234') {
      const key=({i:'yi',u:'wu',ü:'yu'}[base]||base)+tone;
      if (!cards.some(c=>c.base===base && c.tone===+tone)) add(key==='o3'?'wo3':key,null,base);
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
  function options(card,cards) {
    const a=rules.split(card.base);
    function score(c) {
      const b=rules.split(c.base);
      if (c.base===card.base) return 10;
      return (a.i===b.i?2:0)+(a.f===b.f?3:0)+(pair(a.i,b.i)||pair(a.f,b.f)?4:0)+(c.tone===card.tone?1:0);
    }
    const used=new Set([card.audioKey]), choices=[card];
    const ranked=shuffle(cards.filter(c=>c.word && c.char!==card.char)).map(c=>[score(c),c]).sort((a,b)=>b[0]-a[0]);
    for (const [,c] of ranked) {
      if (used.has(c.audioKey)) continue;
      if ((card.char==='谁' && c.audioKey==='shui2') || (c.char==='谁' && card.audioKey==='shui2')) continue;
      choices.push(c);
      used.add(c.audioKey);
      if (choices.length===4) break;
    }
    return shuffle(choices);
  }

  function day(date=new Date(),offset=0) {
    const d=new Date(date);
    d.setDate(d.getDate()+offset);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function record(old={}, {ms,error='',hint,limit,solo,placement}, date=new Date()) {
    const correct=!error, fast=correct && !hint && ms<=limit;
    let box=old.box||1, fastDays=old.fastDays||[];
    if (placement) box=fast?3:1;
    else if (old.mastered && (!correct || ms>limit*1.5)) box=2;
    else if (!correct) box=1;
    else if (fast && !solo) box=Math.min(3,box+1);
    else if (fast && box===1) box=2;
    if (old.mastered && box<3) fastDays=[];
    if (fast && !solo && box===3) fastDays=[...new Set([...fastDays,day(date)])];
    const attempts=(old.attempts||0)+1;
    return {box,fastDays,mastered:box===3 && fastDays.length>=3,
      nextDue:day(date,[0,1,2,7][box]),soloOk:!!(old.soloOk || (solo && correct)),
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
    build,makeTasks,sample,shuffle,paired,options,day,record,review};
})(typeof window==='undefined'?this:window);
