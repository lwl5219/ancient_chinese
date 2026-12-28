(() => {
  'use strict';
  const B=window.Reflex, audio=window.LuccaPinyinAudio, cards=B.build(audio);
  const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog');
  const key='lucca_pinyin_reflex_v21';
  const data={stats:{},attempts:{},read:3,write:6};
  function warn() { $('#storage').textContent='进度仅保存在本页 · '; }
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if (saved?.stats && typeof saved.stats==='object') Object.assign(data,saved);
  } catch { warn(); }
  function save() {
    try { localStorage.setItem(key,JSON.stringify(data)); } catch { warn(); }
  }
  const choices=B.choicePool(audio,cards);
  let cancelAudio,stepTimer;
  let round,q,auto,keyboard=false;
  const btn=(action,label,cls='',val='')=>`<button class="${cls}" data-act="${action}" data-val="${val}">${label}</button>`;
  const py=s=>`<b class="py">${s}</b>`;
  const phrase=c=>c.word.replace(c.char,`<mark>${c.char}</mark>`);
  const label=t=>t.kind==='write'?'写 '+t.card.word:'听 '+t.card.text;
  const stat=t=>data.stats[t.card.id]?.[t.kind];
  const tasks=B.makeTasks(cards);
  const pool=(n,kind)=>tasks.filter(t=>t.kind===kind && t.card.stages.includes(n));
  const due=()=>B.review(tasks.map(t=>({...t,stat:stat(t)})));
  const weak=()=>tasks.filter(t=>stat(t)?.box<=2);
  const samples=['ā á ǎ à','bā mǎ qù','jiā huǒ qiáo','liǔ duì xuě','ān lín yún','xīn xīng','zhī yuè yǔ','b d p q'];
  function today() {
    if (data.today?.date!==B.day()) data.today={date:B.day(),lit:[],drops:[],count:0,hits:0,ms:0};
    return data.today;
  }
  function stop() {
    cancelAudio?.();
    clearTimeout(stepTimer);
    window.speechSynthesis?.cancel();
    $('#notice').textContent='';
    $('#split .active')?.classList.remove('active');
  }
  function playKey(key,complete,quiet=false) {
    const clip=new Audio(audio.url(key));
    const finish=failed=>{
      if (cancelAudio!==cancel) return;
      clearTimeout(timer);
      cancelAudio=null;
      clip.onended=clip.onerror=null;
      clip.pause();
      if (failed && !quiet)
        $('#notice').textContent=q?.kind!=='write'?'请点「再听一遍」':'请再点一次听音。';
      complete?.();
    };
    const cancel=cancelAudio=()=>finish(false);
    const timer=setTimeout(()=>finish(true),4000);
    clip.onended=()=>finish(false);
    clip.onerror=()=>finish(true);
    try { clip.play()?.catch(clip.onerror); } catch { finish(true); }
  }
  function play(c) {
    stop();
    playKey(c.audioKey);
  }
  function listen() {
    if (q.start==null && cancelAudio) return;
    stop();
    const current=q;
    playKey(current.card.audioKey,()=>{
      if (current!==q || q.done || q.start!=null) return;
      q.start=performance.now();
      for (const button of main.querySelectorAll('.choices button')) button.disabled=false;
      tick();
    });
  }
  function speakWord(card) {
    const synth=window.speechSynthesis;
    const voice=synth?.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang) && v.localService);
    if (!voice) return play(card);
    stop();
    const utterance=new SpeechSynthesisUtterance(card.word);
    utterance.lang='zh-CN';
    utterance.voice=voice;
    utterance.rate=.85;
    utterance.onerror=e=>{
      if (q?.card===card && !q.done && !['canceled','interrupted'].includes(e.error)) play(card);
    };
    synth.speak(utterance);
  }
  function home() {
    stop();
    clearTimeout(auto);
    round=q=null;
    const count=tasks.filter(t=>stat(t)?.nextDue<=B.day()).length;
    const first=!data.placed && !data.skipped && !Object.keys(data.stats).length && !Object.keys(data.attempts).length;
    const test=btn('test',data.placed?'重新摸底 →':'3 分钟摸底 →',first?'primary':'');
    const review=btn('due','今日到期复习 · '+count,!first?'primary':'');
    main.innerHTML=`<section class="hero">
      <small>一年级　/　听写双练</small>
      <h1>听音秒选，见字秒写</h1>
      <p>${first?'听音选 8 题，见字写 8 题，找出需要多练的音。':`今天练了 ${today().count} 题　·　累计点亮 ${tasks.filter(t=>stat(t)?.mastered).length} 张`}</p>
      <div class="row">${first?test+review+btn('skip','跳过','plain'):review+test}</div></section>
      <div class="specials">
        ${btn('focus','弱项冲刺 ›<small>三拼 · ü 和 u · 前后鼻音 · 标调</small>','focus')}
        ${btn('mark','标调专项 ›<small class="py">hao → hǎo</small>','jade')}
        ${btn('sanpin','三拼专项 ›<small class="py">x · i · ǎo → xiǎo</small>','jade')}
        ${btn('tones','声调专项 ›<small class="py">mā　má　mǎ　mà</small>','sand')}
      </div>
      <div class="title"><h2>八阶专项</h2></div>
      <div class="stages">${B.names.map((name,i)=>`<article>
        <h3><em>0${i+1}</em>${name}</h3>${py(samples[i])}
        <div class="row">${btn('read','听音秒选','jade',i+1)}${btn('write','见字秒写','sand',i+1)}</div>
      </article>`).join('')}</div>`;
    window.scrollTo(0,0);
  }
  function dialog(title,body) {
    if (q && !q.done && (q.kind==='write' || title!=='速度设置')) q.hint=true;
    clearTimeout(auto);
    modal.innerHTML=`<div class="title"><h2>${title}</h2>${btn('close','关闭')}</div>${body}`;
    modal.showModal();
    modal.scrollTop=0;
  }
  function settings() {
    function setting(kind,title,values) {
      return `<h3>${title}</h3><div class="row">${values.map(v=>btn(kind+'Time',v.toFixed(1)+' 秒',data[kind]===v?'primary':'',v)).join('')}</div>`;
    }
    dialog('速度设置',setting('read','听音秒选 · 标调快选',[2,3,4,5])+setting('write','见字秒写 · 点选盘',[4,6,8,10])+
      '<p>听音播完开始计时，再听不重置计时。键盘练习只记用时，答对且没用提示就算达标一次。设置从下一题起生效。</p>');
  }
  function tips() {
    dialog('口诀速查',Object.entries(B.tips).map(([k,v])=>`<p><strong>${k}　</strong>${v}</p>`).join('')+
      [['声母',B.initials],['韵母',B.finals],['整体认读',B.whole]].map(([k,v])=>`<h3>${k} · ${v.length}</h3>${py(v.join('　'))}`).join(''));
  }
  function stats(s) {
    return `<div class="numbers"><div>${Math.round(100*s.hits/(s.count||1))}%<small>正确率</small></div>
      <div>${(s.ms/(s.count||1)/1000).toFixed(1)} 秒<small>平均用时</small></div>
      <div>${today().lit.length} 张<small>今日新点亮</small></div></div>
      <p>退回 1 号盒　${s.drops.join('、')||'无'}</p>`;
  }
  function map() {
    const legend=['未练','1 号冲刺','2 号巩固','3 号每周','已成条件反射'];
    const heat=t=>stat(t)?.mastered?4:stat(t)?.box||0;
    function distribution(n,kind) {
      const list=pool(n,kind);
      const counts=legend.map((_,i)=>list.filter(t=>heat(t)===i).length);
      const bars=counts.map((count,i)=>count?`<i class="heat${i}" style="flex:${count}" title="${legend[i]} · ${count}"></i>`:'').join('');
      return `<span class="distribution">${kind==='read'?'听':'写'}<span>${bars}</span></span>`;
    }
    dialog('拼音总表 · 今日战报',stats(today())+btn('weak','冲刺薄弱项 · '+weak().length,'primary')+
      '<p>每天、隔 2 天、隔 7 天复习。听音在不同的 3 天又快又对就点亮，写字音从 3 号盒开始累计。</p>'+
      `<div class="legend">${legend.map((v,i)=>`<span class="heat${i}">${v}</span>`).join('')}</div><p>点开任一阶，点卡片听音。跨阶同卡共享进度。</p>`+
      B.names.map((name,i)=>`<details><summary>${i+1}　${name}
        <span class="bars">${distribution(i+1,'read')}${distribution(i+1,'write')}</span></summary>${['read','write'].map(kind=>{
        const list=pool(i+1,kind);
        return `<h3>${kind==='read'?'听':'写'} · 点亮 ${list.filter(t=>heat(t)===4).length} / ${list.length}</h3>
          <div class="cells">${list.map(t=>btn('sound',kind==='read'?py(t.card.text):phrase(t.card),'heat'+heat(t),t.card.id)).join('')}</div>`;
      }).join('')}</details>`).join(''));
  }

  function start(list,title,placement=false,mode) {
    modal.close();
    round={list,title,placement,mode,count:0,hits:0,ms:0,drops:[],sprint:[],weekly:[]};
    window.scrollTo(0,0);
    next();
  }
  function practice(n,kind) {
    const list=B.shuffle(pool(n,kind).filter(t=>{
      if (kind==='write') return true;
      return n!==1 || t.card.stage===1;
    }));
    list.sort((a,b)=>(stat(a)?.attempts||0)-(stat(b)?.attempts||0));
    start(n===6||n===8?B.paired(list,n):list.slice(0,10),B.names[n-1]);
  }
  function specialty(mode) {
    const list=B.specialty(B.shuffle(tasks),choices,mode);
    // Stable sort keeps complete tone sets first among equally practised cards.
    list.sort((a,b)=>(stat(a)?.attempts||0)-(stat(b)?.attempts||0));
    start(list.slice(0,10),mode==='sanpin'?'三拼专项':'声调专项',false,mode);
  }
  function drill(mode) {
    const list=B.drillRound(B.drills(choices,tasks),mode,data.attempts);
    start(list,mode==='mark'?'标调专项':'弱项冲刺',false,mode);
  }
  function placement() {
    start(B.sample(tasks),'3 分钟摸底',true);
  }
  function sprint(list) {
    if (!list.length) return dialog('今天没有待练卡','<p>可以从八阶任选一组听写专项。</p>');
    start(B.shuffle(list).sort((a,b)=>stat(a).box-stat(b).box).slice(0,10),'薄弱项冲刺');
  }
  function next() {
    stop();
    clearTimeout(auto);
    const t=round.list[round.count];
    if (!t) return finish();
    q={...t,base:'',pos:-1,step:'initial',limit:data[t.kind==='write'?'write':'read']*1000};
    if (q.kind==='read') q.choices=t.options?B.shuffle(t.options):B.options(t.card,choices,round.mode);
    render();
    if (q.kind!=='write') return listen();
    q.start=performance.now();
    tick();
  }
  function limit() { return q.kind==='write' && keyboard?Infinity:q.limit; }
  function tick() {
    if (!q || q.done || q.start==null) return;
    const elapsed=performance.now()-q.start;
    $('#clock').textContent=(elapsed/1000).toFixed(1)+' 秒'+(limit()===Infinity?'':' / '+limit()/1000+' 秒');
    $('#meter').style.width=Math.min(100,100*elapsed/limit())+'%';
  }
  setInterval(tick,80);
  function render() {
    const write=q.kind==='write', marking=q.kind==='mark', c=q.card;
    const toggle=!write?'':
      btn('keyboard',keyboard?'切换点选盘':'键盘打字模式','switch');
    main.innerHTML=`<section class="practice">
      <div class="title">${btn('home','‹ 返回','plain')}<strong>${round.title} · ${round.count+1}/${round.list.length}</strong>${toggle}</div>
      <div class="track"><div id="meter"></div></div>
      <div class="title"><b>${q.retry?'再练一次 · ':''}${write?'见字秒写':marking?'标调快选':'听音秒选'}</b><span id="clock">${write?'':'听完再选'}</span></div>
      ${!write?`<div class="row">${btn('hear','🔊 再听一遍','primary replay')}
        ${round.mode==='sanpin'?btn('slow','慢速拆读','sand slow'):''}</div>
        ${marking?`<h2 class="target">${c.tone} 声 · 点要标调的字母</h2>
          <div class="choices letters">${[...c.base].map((ch,i)=>
            /[aeiouü]/.test(ch)?btn('letter',py(ch),'sand',i):py(ch)).join('')}</div>`:
          `<div class="choices">${q.choices.map((x,i)=>btn('choice',py(x.text),'',i)).join('')}</div>
        <div id="split"></div>`}`:
        `<div class="word"><strong>${c.char}</strong><div>${phrase(c)}</div>${btn('hear','听词音')}</div>`}
      ${write && keyboard?'<input id="typing" type="text" aria-label="输入拼音" placeholder="输入拼音，v 代表 ü" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false">':''}
      <div id="controls"></div></section>`;
    if (write) {
      pad();
      $('#typing')?.focus();
    }
    else for (const button of main.querySelectorAll('.choices button')) button.disabled=true;
    tick();
  }
  function split() {
    const [name,parts]=B.explain(q.card);
    $('#split').innerHTML=name+'<div class="py">'+parts.map((p,i)=>
      (i===0?'':i===parts.length-1?' → ':' · ')+`<span>${p}</span>`).join('')+'</div>';
  }
  function slow() {
    stop();
    clearTimeout(auto);
    if (!q.done) q.hint=true;
    split();
    const spans=main.querySelectorAll('#split span');
    const keys=B.slowKeys(q.card,audio);
    function step(i) {
      spans[i-1]?.classList.remove('active');
      if (!spans[i]) return;
      spans[i].classList.add('active');
      const advance=delay=>{stepTimer=setTimeout(()=>step(i+1),delay);};
      if (keys[i]) playKey(keys[i],()=>advance(350),i<3);
      else advance(850);
    }
    step(0);
  }
  function hear() {
    if (q.kind!=='write') return listen();
    if (q.done) return play(q.card);
    q.hint=true;
    speakWord(q.card);
  }

  function reset(base='',step='initial') {
    const vowels=[...base.matchAll(/[aeiouü]/g)];
    const pos=keyboard && vowels.length===1?vowels[0].index:-1;
    Object.assign(q,{base,step,pos,split:false});
    pad();
  }
  function pad() {
    const {base,pos,step}=q;
    const slots=[...base].map((c,i)=>/[aeiouü]/.test(c)?btn('pos',py(c),i===pos?'primary':'',i):py(c)).join('');
    const grid=(values,act)=>`<div class="keys ${act}">${values.map(v=>btn(act,py(v),'',v)).join('')}</div>`;
    let board='';
    if (keyboard) {
      const input=$('#typing');
      if (input && input.value!==base) input.value=base;
      board='<p>v 代表 ü，点元音或按空格选位置，按 1–4 提交。</p>';
    }
    else if (step==='initial') board=grid(B.initials,'initial')+
      `<div class="row">${btn('initial','零声母 · 选韵母','jade')}${btn('whole','整体认读 16 个','sand')}</div>`;
    else if (step==='whole') board=grid(B.whole,'complete');
    else if (step==='final') board=grid(B.endings,'ending');
    const tones=['一声 ˉ','二声 ˊ','三声 ˇ','四声 ˋ'].map((s,i)=>btn('tone',s,'',i+1)).join('');
    $('#controls').innerHTML=`<div class="slots">${slots||'<small>'+(keyboard?'输入字母':{initial:'先选声母或整体认读',whole:'选完整音节',final:'选韵母'}[step])+'</small>'}${btn('clear','重选','plain')}</div>
      ${board}${keyboard||step==='tone'?`<p id="tonePrompt" role="status">${pos<0?'点上面要标调的元音':'选声调，提交答案'}</p><fieldset class="row" ${pos<0?'disabled':''}>${tones}</fieldset>`:''}`;
  }
  function submit(tone) {
    if (q.pos<0) {
      $('#tonePrompt').textContent=/[aeiouü]/.test(q.base)?'请先点元音或按空格选位置，再按声调键。':'请先输入含元音的拼音。';
      return;
    }
    q.tone=tone;
    answer(...B.diagnose(q.card,q));
  }

  function answer(error='',tip='') {
    if (!q || q.done) return;
    const ms=Math.round(performance.now()-q.start);
    q.done=true;
    $('.practice .switch')?.remove();
    const {card,kind,hint,retry}=q, old=stat(q);
    if (q.group) {
      const counts=data.attempts[q.group]??={};
      counts[card.audioKey]=(counts[card.audioKey]||0)+1;
    }
    // Only cards in the eight stages have a box and a scheduled review.
    let s;
    if (card.id && kind!=='mark') {
      s=B.record(old,{ms,error,hint:hint||(retry&&round.placement),kind,
        limit:limit(),placement:round.placement&&!retry});
      (data.stats[card.id]??={})[kind]=s;
    }
    const daily=today(), id=kind+card.id;
    if (s?.mastered && !old?.mastered && !daily.lit.includes(id)) daily.lit.push(id);
    for (const report of [round,daily]) {
      report.count++;
      report.ms+=ms;
      if (!error) report.hits++;
      if (s?.box===1 && (error || old?.box>1) && !report.drops.includes(label(q))) report.drops.push(label(q));
    }
    if (round.placement && !retry) (s.box===3?round.weekly:round.sprint).push({card,kind});
    if (error && !retry) round.list.push({...round.list[round.count-1],retry:true});
    save();
    if (kind!=='write') {
      const correct=kind==='mark'?B.position(card.base):q.choices.indexOf(card);
      for (const button of main.querySelectorAll('.choices button')) {
        button.disabled=true;
        if (+button.dataset.val===correct) button.classList.add('correct');
        else if (button.dataset.val===q.selected) button.classList.add('miss');
      }
      stop();
      if (kind==='read' && (error || round.mode==='sanpin')) split();
    }
    if (error) play(card);
    const outcome=error|| (hint||retry?'答对了 · 巩固一次':ms>limit()?'答对了 · 再练速度':'又快又对 ✓');
    const typed=kind==='write'?B.accent(q.base,q.pos,q.tone):'';
    const attempt=error && typed && typed!==card.text?py(typed)+' → ':'';
    $('#typing')?.remove();
    $('#controls').innerHTML=`<div class="feedback"><strong>${outcome}</strong>
       <div>${error?attempt:''}${py(!error && typed ? typed : card.text)}　·　${(ms/1000).toFixed(1)} 秒${s?'　·　'+s.box+' 号盒':''}</div>
       ${tip?`<p>${tip}</p>`:''}${btn('next','下一题 →','primary')}</div>`;
    if (!error && !hint) auto=setTimeout(next,round.mode==='sanpin'?2200:850);
  }
  function finish() {
    q=null;
    const r=round;
    window.scrollTo(0,0);
    if (r.placement) {data.placed=true;save();}
    const primary=r.mode==='focus'||r.mode==='mark'
      ?btn(r.mode,`再来一轮${r.title} →`,'primary')
      :r.sprint.length||weak().length?btn('sprint','开始冲刺 →','primary'):btn('map','查看总表','primary');
    main.innerHTML=`<section class="report"><small>${r.title} · ${r.count} 题</small><h2>${r.placement?'摸底分流报告':'本轮战报'}</h2>${stats(r)}
      ${r.placement?`<p>1 号盒 · 天天冲刺（${r.sprint.length}）　${r.sprint.map(label).join('、')||'无'}</p>
      <p>3 号盒 · 每周复习（${r.weekly.length}）　${r.weekly.map(label).join('、')||'无'}</p>`:''}
      <div class="row">${btn('home','返回首页')}${primary}</div></section>`;
  }

  document.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if (!button) return;
    const {act,val}=button.dataset;
    switch(act) {
      case 'home': return home();
      case 'close': return modal.close();
      case 'skip': data.skipped=true;save();return home();
      case 'focus': case 'mark': return drill(act);
      case 'sanpin': case 'tones': return specialty(act);
      case 'slow': return slow();
      case 'test': return placement();
      case 'due': {
        const list=due();
        return list.length?start(list,'到期复习'):dialog('今天没有到期卡','<p>先摸底或任选一阶，练过的卡会按盒子自动安排复习。</p>');
      }
      case 'read': case 'write': return practice(+val,act);
      case 'settings': return settings();
      case 'readTime': case 'writeTime': data[act.slice(0,-4)]=+val;save();return settings();
      case 'tips': return tips();
      case 'map': return map();
      case 'sound': return play(cards.find(c=>c.id===val));
      case 'weak': return sprint(weak());
      case 'sprint': return sprint(round.sprint.length?round.sprint:weak());
      case 'keyboard':
        if (!q.done) {keyboard=!keyboard;Object.assign(q,{base:'',step:'initial',pos:-1,split:false});render();}
        return;
      case 'hear': return hear();
      case 'letter': case 'choice':
        if (q.start==null || q.done) return;
        q.selected=val;
        if (act==='letter') return +val===B.position(q.card.base)?answer():
          answer('看绿色的字母',B.markTip(q.card.base));
        return q.choices[val]===q.card?answer():answer('听一听，看绿色的拼音',q.tip);
      case 'next': return next();
      case 'clear': reset();return $('#typing')?.focus();
      case 'initial': return reset(val,'final');
      case 'whole': return reset('','whole');
      case 'complete': return reset(val,'tone');
      case 'ending': q.split=!!q.base;q.base+=val;q.step='tone';return pad();
      case 'pos': q.pos=+val;return pad();
      case 'tone': return submit(+val);
    }
  });
  function type(input) {
    const text=input.value.toLowerCase().replace(/v/g,'ü');
    const base=text.replace(/[^a-zü]/g,'').slice(0,7);
    if (base!==q.base) reset(base,'tone');
    if (input.value!==base) input.value=base;
    if (/[1-4]$/.test(text)) submit(+text.at(-1));
  }
  document.addEventListener('input',e=>{
    if (e.target.id==='typing' && !e.isComposing) type(e.target);
  });
  document.addEventListener('compositionend',e=>{
    if (e.target.id==='typing' && e.target.isConnected) type(e.target);
  });
  document.addEventListener('keydown',e=>{
    if (!q || e.isComposing || modal.open || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    const k=e.key.toLowerCase();
    if (q.done) {
      if (q.kind!=='write' && k==='r') return hear();
      if (k==='enter') {e.preventDefault();next();}
      return;
    }
    if (q.kind!=='write') {
      if (k==='r') return hear();
    } else if (keyboard) {
      if (k===' ' && (e.target.id==='typing' || e.target===document.body)) {
        e.preventDefault();
        const positions=[...q.base.matchAll(/[aeiouü]/g)].map(m=>m.index);
        if (positions.length) {
          q.pos=positions.find(i=>i>q.pos)??positions[0];
          pad();
        }
        return;
      }
      if (/^[1-4]$/.test(k)) {e.preventDefault();return submit(+k);}
      if (e.target.id==='typing') return;
      if (k==='backspace') {e.preventDefault();reset(q.base.slice(0,-1),'tone');}
      if (/^[a-zü]$/.test(k) && q.base.length<7) reset(q.base+(k==='v'?'ü':k),'tone');
    }
  });
  home();
})();
