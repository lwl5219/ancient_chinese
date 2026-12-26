(() => {
  'use strict';
  const {names, mark, build, record, level, pick} = window.Reflex;
  const audio = window.LuccaPinyinAudio;
  const bank = build(audio);
  const $ = selector => document.querySelector(selector);
  const main = $('main');
  const modes = ['看音速读','辨声调','听音速选'];
  const storageKey = 'lucca.reflex.v1';
  const length = 10;
  const paths = {
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    home:'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',
    sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
    play:'M6 4v16l13-8z', check:'M5 12l5 5 9-10', back:'M20 12H4m7-7-7 7 7 7',
    layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    down:'M6 9l6 6 6-6', bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
    smile:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M9 10h.1m5.9 0h.1M9 14q3 4 6 0',
    unsure:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M9 10h.1m5.9 0h.1M9 15h6',
    retry:'M3 11a9 9 0 1 1 2 7M3 5v6h6'
  };
  const icon = name => `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="${paths[name]}" fill="${['play','bolt'].includes(name)?'currentColor':'none'}"/></svg>`;
  $('#table').insertAdjacentHTML('afterbegin', icon('grid'));
  $('nav a').innerHTML = icon('home');

  const stages = [0,0,5];
  let mode = 0, visual = false, stats = {}, round, question, timer;
  function warn() { $('#storage').textContent = '进度仅在本页保存 · '; }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey)) || {};
    if (Number.isInteger(saved.mode) && modes[saved.mode]) mode = saved.mode;
    stages.forEach((_,i) => {
      const value = saved.stages?.[i];
      if (Number.isInteger(value) && names[value]) stages[i] = value;
    });
    visual = saved.visual === true;
    for (const {id} of bank.cards) {
      const s = saved.stats?.[id];
      if (s && Number.isSafeInteger(s.n) && s.n > 0 && Number.isInteger(s.hits) &&
          s.hits >= 0 && s.hits <= s.n && Number.isFinite(s.avg) && s.avg >= 0) stats[id] = s;
    }
  } catch { /* Ignore damaged or inaccessible storage. */ }
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify({mode, stages, visual, stats})); }
    catch { warn(); }
  }

  // Keep one media element. Its first play() runs inside a tap/key event.
  const player = new Audio();
  let serial = 0, loadTimer;
  function enableAnswers() {
    if (!question || question.answered) return;
    question.start ??= performance.now();
    $('.answers').disabled = false;
  }
  function stop() {
    serial++;
    clearTimeout(loadTimer);
    player.pause();
    player.onended = player.onerror = null;
    clearTimeout(timer);
  }
  async function play(card, button) {
    if (question?.answered) return;
    const ticket = ++serial;
    clearTimeout(loadTimer);
    player.pause();
    document.querySelectorAll('.playing').forEach(el => el.classList.remove('playing'));
    button.classList.add('playing');
    $('#error').textContent = '';
    player.onended = () => button.classList.remove('playing');
    function failed() {
      if (ticket !== serial) return;
      clearTimeout(loadTimer);
      serial++;
      player.pause();
      enableAnswers();
      button.classList.remove('playing');
      if (!question?.answered) $('#error').textContent = question
        ? '没听到？点喇叭重听' : '没听到？再点一次拼音';
    }
    player.onerror = () => { if (player.error) failed(); };
    loadTimer = setTimeout(failed, 3000);
    try {
      player.src = audio.url(card.key);
      await player.play();
      if (ticket !== serial) return;
      clearTimeout(loadTimer);
      // A successful retry starts the listening clock after a blocked attempt.
      if (question && !question.answered && !question.heard) {
        if (!question.shown) question.start = performance.now();
        question.heard = true;
        enableAnswers();
      }
    } catch { failed(); }
  }

  function screen(content, page) {
    stop();
    question = null;
    main.className = page;
    main.innerHTML = content + '<div role="alert" id="error"></div>';
    $('footer').hidden = page !== 'menu';
    $('#table').hidden = page === 'map';
    window.scrollTo(0,0);
    if ($('#back')) $('#back').onclick = home;
  }
  const back = `<button id="back">${icon('back')}返回</button>`;
  const primary = label => `<button class="primary" id="start">${icon('play')}${label}</button>`;
  function home() {
    round = null;
    const descriptions = ['读一读，自己评','听音或看音，选四声','听一听，找拼音'];
    screen(`<h1>今天练什么？<svg viewBox="0 0 38 38" aria-hidden="true"><path d="M6 19 9 6m6 18L27 11m-6 21 12-3"/></svg></h1>
      <div class="modes">${modes.map((name,i) => `
        <button aria-pressed="${i===mode}" data-mode="${i}">
          <span class="tick">${icon('check')}</span>
          <svg class="art" viewBox="0 0 180 120" aria-hidden="true"><use href="#${['flash','tones','phones'][i]}"/></svg>
          <strong>${name}</strong><small>${descriptions[i]}</small>
        </button>`).join('')}</div>
      <div class="settings">
        <label>${icon('layers')}<select aria-label="训练阶段">${names.map((name,i) =>
          `<option value="${i}" ${stages[mode]===i?'selected':''}>第 ${i+1} 阶　${name}</option>`).join('')}</select>${icon('down')}</label>
        ${mode===1 ? `<div class="switch">${['听音','看音'].map((s,i)=>`<button aria-pressed="${visual===!!i}">${s}</button>`).join('')}</div>` : ''}
      </div>
      ${primary('开始练习')}
      <p class="note">每轮 10 题<span class="keys">　·　按 <kbd>Enter</kbd> 开始</span></p>`, 'menu');
    document.querySelectorAll('[data-mode]').forEach((el,i) => el.onclick = () => {
      mode = i;
      save();
      home();
    });
    $('select').onchange = e => { stages[mode] = Number(e.target.value); e.target.blur(); save(); };
    document.querySelectorAll('.switch button').forEach((el,i) => el.onclick = () => {
      visual = !!i;
      save();
      home();
    });
    $('#start').onclick = () => start(false);
  }

  const weak = c => level(stats[c.id]) === 1;
  function renderGroup(group) {
    const cells = `<div class="cells">${group.cards.map(c =>
      `<button class="py l${level(stats[c.id])}" data-card="${bank.cards.indexOf(c)}">${c.text}</button>`
    ).join('')}</div>`;
    if (group.tones) return `<details><summary>四声拼读</summary>${cells}</details>`;
    return [0,3,5].includes(group.stage) ? `<h4>${group.title}</h4>${cells}` : cells;
  }
  function example(card) {
    if (card.stage===1 || (card.stage===5 && card.text.length===1)) return '声母例音';
    if (card.stage===2 || card.stage===3 || (card.stage===0 && 'aoeiuü'.includes(card.text))) return '韵母例音';
    return '例音';
  }
  function map() {
    round = null;
    const count = bank.cards.filter(weak).length;
    screen(`<div class="bar">${back}<h2>拼音总表</h2><span></span></div>
      <div class="legend">${['未练','需加强','熟悉','条件反射'].map((s,i)=>`<span><i class="l${i}"></i>${s}</span>`).join('')}</div>
      <button id="weak" class="primary" ${count?'':'disabled'}>${icon('bolt')}专练薄弱项（${count}）</button>
      <div id="detail" aria-live="polite">点拼音，听读音</div>
      ${names.map((name,i) => `<section><h3>第 ${i+1} 阶　${name}</h3>${
        bank.groups.filter(g=>g.stage===i).map(renderGroup).join('')
      }</section>`).join('')}`, 'map');
    $('#weak').onclick = () => start(true);
    document.querySelectorAll('[data-card]').forEach(el => el.onclick = () => {
      const card = bank.cards[el.dataset.card], s = stats[card.id];
      const sound = mark(card.key);
      const note = sound===card.text ? '' : `（${example(card)} <b class="py">${sound}</b>）`;
      $('#detail').innerHTML = `<b class="py">${card.text}</b>${note}　${s ? s.hits+'/'+s.n+' 答对 · '+Math.round(s.avg)+' ms' : '还没练过'}`;
      play(card, el);
    });
  }
  function start(review) {
    round = {review, pool: review ? bank.cards.filter(weak) : bank.pool(stages[mode],mode),
      results:[], streak:0, best:0, last:null};
    next();
  }
  function next() {
    const r = round;
    if (r.results.length === length) return finish();
    const card = pick(r.pool, stats, r.last);
    r.last = card;
    const kind = r.review ? 0 : mode;
    const show = kind===0 || (kind===1 && visual);
    const hints = [
      '读完就选，点喇叭听示范',
      visual ? '看拼音，选声调' : '听读音，选声调',
      card.rule ? '听读音，选正确写法' : [2,3].includes(card.stage) ? '听读音，选韵母' : '听读音，选拼音'
    ];
    const options = kind===2 ? bank.options(card) : [];
    const answers = kind===0 ? ['秒会','犹豫','不会'].map((s,i)=>icon(['smile','unsure','retry'][i])+s) :
      kind===1 ? ['M8 12H72','M8 42L72 9','M8 30L33 46 72 8','M8 8L72 45'].map((d,i)=>
        `<svg class="curve" viewBox="0 0 80 56"><path d="${d}"/></svg>${i+1} 声`) :
      options.map(s=>`<span class="py">${s}</span>`);
    screen(`<div class="bar">${back}<b>${r.review?'薄弱项':modes[kind]}　${r.results.length+1} / 10</b>
        <span id="combo">${icon('bolt')}${r.streak}</span></div>
      <progress value="${r.results.length}" max="10"></progress>
      <h2 id="hint">${hints[kind]}</h2>
      <button id="listen" aria-label="${show ? card.text + '，' : ''}播放例音">${show ? `<span class="py">${card.text}</span>` : ''}
        <span class="speaker">${icon('sound')}</span></button>
      <div id="feedback" aria-live="polite">${kind===0 && ['eng','ong'].includes(card.text)?'听例音 '+mark(card.key)+'，读韵母':''}</div>
      <fieldset class="answers type${kind}" ${show?'':'disabled'}>
        ${answers.map((a,i)=>`<button><kbd>${i+1}</kbd>${a}</button>`).join('')}
      </fieldset>
      <p class="note keys">空格播放　·　数字键选择　·　答完按 Enter 下一题</p>`, 'practice');
    question = {card, kind, options, shown: show, start: show ? performance.now() : null};
    $('#listen').onclick = () => {
      // Self-rating measures reading up to the first example tap or direct answer.
      if (kind===0) question.elapsed ??= performance.now()-question.start;
      play(card, $('#listen'));
    };
    document.querySelectorAll('.answers button').forEach((el,i)=>el.onclick=()=>answer(i));
    if (!show) $('#listen').click();
  }

  function answer(index) {
    const q = question, r = round;
    const buttons = document.querySelectorAll('.answers button');
    if (!q || q.start == null || q.answered || !buttons[index]) return;
    $('#error').textContent = '';
    q.answered = true;
    const {card,kind,options} = q;
    const ms = Math.round(q.elapsed ?? performance.now()-q.start);
    const target = kind===1 ? card.tone-1 : options.indexOf(card.text);
    const correct = kind===0 ? index===0 : index===target;
    stats[card.id] = record(stats[card.id], correct, ms);
    save();
    r.results.push({card,correct,ms});
    r.streak = correct ? r.streak+1 : 0;
    r.best = Math.max(r.best,r.streak);
    $('#combo').innerHTML = icon('bolt') + r.streak;
    $('progress').value = r.results.length;
    $('.answers').disabled = true;
    buttons[index].classList.add(correct?'right':'wrong');
    if (kind!==0) buttons[target].classList.add('right');
    const solution = kind===1 ? card.text+' · '+card.tone+' 声' : card.text;
    $('#feedback').innerHTML = `<b class="py">${solution}</b>　${correct ? ms+' ms' : '再练练'}${kind===2 && card.rule?'<br>'+card.rule:''}`;
    // A fast answer should not cut off the example. Enter still skips it.
    const feedbackMs = kind===2 && card.rule ? 1700 : correct ? 650 : 1450;
    timer = setTimeout(() => {
      if (player.paused || player.ended) return next();
      player.onended = next;
      // Bound the wait if the connection stalls during playback.
      timer = setTimeout(next, 2000);
    }, feedbackMs);
  }
  function finish() {
    const {results, best, review} = round;
    const missed = [...new Set(results.filter(x=>!x.correct || x.ms>2500).map(x=>x.card.text))];
    const scores = [results.filter(x=>x.correct).length*10+'%', Math.round(results.reduce((a,x)=>a+x.ms,0)/length)+' ms',best];
    screen(`${back}<h1>完成 10 题！</h1>
      <div class="scores">${scores.map((s,i)=>`<div><strong>${s}</strong>${['正确率','平均反应','最高连击'][i]}</div>`).join('')}</div>
      <h3>${missed.length?'再练练':'又快又准！'}</h3>
      <p class="py">${missed.join('　')}</p>${primary('再来一轮')}`, 'result');
    $('#start').onclick = () => start(review && bank.cards.some(weak));
  }
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('select')) return;
    if (e.repeat) { e.preventDefault(); return; }
    if (e.key==='Escape') home();
    if (!question) {
      if (e.key==='Enter' && e.target===document.body) $('#start')?.click();
      return;
    }
    if (e.key===' ') { e.preventDefault(); $('#listen').click(); }
    if (/^[1-4]$/.test(e.key)) answer(Number(e.key)-1);
    if (e.key==='Enter' && question.answered && !e.target.closest('header, #back')) {
      e.preventDefault();
      next();
    }
  });
  $('#brand').onclick = home;
  $('#table').onclick = map;
  $('#reset').onclick = () => {
    if (confirm('家长确认：清空本机全部拼音闪练记录？此操作无法撤销。')) {
      stats = {};
      save();
      home();
    }
  };
  home();
})();
