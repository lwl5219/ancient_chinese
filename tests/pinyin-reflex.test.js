const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const audio=require('../www/shared/pinyin-audio').LuccaPinyinAudio;
const rules=require('../www/shared/pinyin-rules').LuccaPinyinRules;
const B=require('../www/pinyin/reflex/bank').Reflex;
const cards=B.build(audio);
const words=cards.filter(c=>c.word);
const find=key=>words.find(c=>c.audioKey===key);

test('标调位置、去掉 i 的点、保留 ü',()=>{
  for (const [key,text] of Object.entries({
    yi1:'yī',bi2:'bí',mi3:'mǐ',di4:'dì',liu3:'liǔ',dui4:'duì',ou3:'ǒu',
    lve4:'lüè',nv3:'nǚ',lv4:'lǜ',qiao2:'qiáo',xue2:'xué',jue2:'jué',xuan3:'xuǎn',yu3:'yǔ'
  })) assert.equal(B.mark(key),text);
  assert.equal(B.position('liu'),2);
  assert.equal(B.position('dui'),2);
  assert.equal(B.position('qiao'),2);
  assert.equal(B.accent('liu',1,3),'lǐu');
  assert.equal(B.accent('dui',1,4),'dùi');
});

test('拆拼示范按音节类型处理介母和小 ü',()=>{
  assert.deepEqual(B.explain(find('xuan3'))[1],['x','ü','ǎn','xuǎn']);
  assert.deepEqual(B.explain(find('jia1'))[1],['j','i','ā','jiā']);
  assert.deepEqual(B.explain(find('ju4'))[1],['j','ü','jù']);
  assert.deepEqual(B.explain(find('nv3'))[1],['n','ü','nǚ']);
  assert.equal(B.explain(find('a1'))[0],'单韵母直读');
  assert.equal(B.whole.length,16);
  for (const base of B.whole)
    assert.equal(B.explain(words.find(c=>c.base===base))[0],'整体直读，不拼');
});

test('错因诊断、优先级及对应口诀',()=>{
  function check(key,base,pos,tone,expected,split=false) {
    const [reason,tip]=B.diagnose(find(key),{base,pos,tone,split});
    assert.equal(reason,expected,key);
    assert.ok(tip.length>4);
  }
  check('liu3','liu',1,3,'标调位置错');
  check('dui4','dui',1,4,'标调位置错');
  check('ma3','ma',1,1,'声调错');
  check('ma3','ba',1,3,'声母错');
  check('ma3','mu',1,3,'韵母错');
  check('ma3','pi',1,3,'综合错');
  check('zhi1','zhi',2,1,'整体认读拆开写',true);
  check('zhi1','zi',1,1,'整体认读音节错');
  check('yu3','yu',1,2,'声调错');
  for (const [key,base] of Object.entries({ju4:'jü',qu4:'qü',xu3:'xü',yu3:'yü',xuan3:'xüan',
    xue2:'xüe',jun1:'jün',nv3:'nu',lv4:'lu',lve4:'lue'}))
    check(key,base,B.position(base),+key.at(-1),'ü 两点规则错');
});

test('整体选错、拆开写、键盘连续输入和标调分别判定',()=>{
  assert.deepEqual([...B.whole].sort(),'zhi chi shi ri zi ci si yi wu yu ye yue yuan yin yun ying'.split(' ').sort());
  for (const base of B.whole) {
    const card=words.find(c=>c.base===base);
    const answer={base,pos:B.position(base),tone:card.tone};
    const reason=changes=>B.diagnose(card,{...answer,...changes})[0];
    assert.equal(reason({}),undefined,base);
    assert.equal(reason({split:true}),'整体认读拆开写',base);
    assert.equal(reason({tone:card.tone%4+1}),'声调错',base);
    for (const other of B.whole.filter(v=>v!==base))
      assert.equal(reason({base:other}),'整体认读音节错',base);
    if (base.startsWith('yu'))
      assert.equal(reason({base:base.replace('u','ü')}),'ü 两点规则错');
    if (['yue','yuan'].includes(base)) assert.equal(reason({pos:1}),'标调位置错');
  }
});

test('谁的两种读音都可提交，仍需标对位置和声调',()=>{
  const card=find('shei2');
  for (const [base,pos] of [['shei',2],['shui',3]]) {
    assert.deepEqual(B.diagnose(card,{base,pos,tone:2}),[]);
    assert.equal(B.diagnose(card,{base,pos:5-pos,tone:2})[0],'标调位置错');
    assert.equal(B.diagnose(card,{base,pos,tone:3})[0],'声调错');
  }
});

test('每个词组均可用点选盘拼写，正确答案不报错',()=>{
  assert.equal(B.initials.length,23);
  assert.equal(B.finals.length,24);
  for (const f of ['u','ü','ue','üe','un','ün','uan','üan']) assert.ok(B.endings.includes(f));
  for (const c of words) {
    const {i,f}=rules.split(c.base);
    assert.ok(!i||B.initials.includes(i));
    assert.ok(B.endings.includes(f),c.base);
    const pos=B.position(c.base);
    assert.equal(B.accent(c.base,pos,c.tone),c.text);
    assert.deepEqual(B.diagnose(c,{base:c.base,pos,tone:c.tone,split:!!i&&!rules.isWhole(c.base)}),[]);
  }
});

const fast={ms:2000,limit:2000};
const date=n=>new Date(2026,11,29+n,23,58);
function record(s,n=0,changes={}) {return B.record(s,{...fast,...changes},date(n));}
test('分盒、跨年、本地自然日去重，须在三号盒积累三天',()=>{
  let s=record();
  assert.equal(s.box,2);
  assert.equal(s.nextDue,'2026-12-31');
  assert.deepEqual(s.fastDays,[]);
  s=record(s);
  assert.equal(s.box,3);
  assert.equal(s.nextDue,'2027-01-05');
  for(let i=0;i<5;i++) s=record(s);
  assert.deepEqual(s.fastDays,['2026-12-29']);
  s=record(s,1);
  assert.equal(s.mastered,false);
  s=record(s,3);
  assert.equal(s.mastered,true);
  assert.deepEqual(s.fastDays,['2026-12-29','2026-12-30','2027-01-01']);
  assert.equal(record(s,4,{ms:3000}).mastered,true);
  for (const failure of [{ms:3001},{error:'声调错'}]) {
    const dropped=record(s,4,failure);
    assert.equal(dropped.box,2);
    assert.equal(dropped.mastered,false);
    assert.equal(record(dropped,5).mastered,false);
  }
});

test('摸底分流、提示、慢答、退盒、统计',()=>{
  const placed=record(undefined,0,{placement:true});
  assert.equal(placed.box,3);
  assert.equal(placed.fastDays.length,1);
  for (const penalty of [{hint:true},{ms:2001},{error:'错'}]) {
    assert.equal(record(undefined,0,{placement:true,...penalty}).box,1);
  }
  assert.equal(record(placed,1,{hint:true}).box,3);
  assert.deepEqual(record(placed,1,{ms:2001}).fastDays,placed.fastDays);
  const wrong=record(placed,1,{error:'声调错',ms:1000});
  assert.equal(wrong.box,1);
  assert.equal(wrong.nextDue,'2026-12-31');
  assert.deepEqual([wrong.attempts,wrong.hits,wrong.avgMs,wrong.lastMs,wrong.lastError],[2,1,1500,1000,'声调错']);
  assert.equal(record(undefined,0,{limit:Infinity,ms:45000}).box,2);
});

test('今日到期优先一号盒，同时复习少量二、三号盒',()=>{
  const items=Array.from({length:14},(_,i)=>({stat:{box:i<12?1:i-10,nextDue:'2026-12-29'}}));
  assert.deepEqual(B.review(items,'2026-12-28'),[]);
  assert.deepEqual(B.review(items,'2026-12-29').map(t=>t.stat.box),[1,1,1,1,1,1,1,1,2,3]);
});

test('字表、词组、多音字、教材八阶、读写音频完整',()=>{
  assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
  assert.equal(words.length,368);
  const chars=new Set(words.map(c=>c.char));
  assert.ok(chars.size>=220);
  for (const c of '一二三上口耳目手日火田禾六七八十九王午下四去年了子大人可叶东西竹马牙用几小鸟是天五女开关先云雨虫山水力男土木心尺本刀不少中风立正工厂门卫月儿头里见在我左右和也又才爸妈比巴长公只多石出来半你有牛羊果白') assert.ok(chars.has(c),c);
  // 上册识字表去掉常用轻声「们、么」。
  for (const c of '天人你我他一二三四五上下口耳目手足站坐日月山川水火田禾六七八九十爸妈大马路土本学校班级姓名王哥弟画花打棋积木词句子桌纸读书鱼鸭乌鸦午星期数会白菜西瓜果小桥流柳开雪夜色美蓝云草原冰自行车晚昨今明这去年秋气了树叶黄片从来飞江南可采莲戏间东北的家鸡竹牙用几步没参加鸟说是春青蛙夏着皮就冬男女关正反先后内外对歌雨风虫清绿桃红力尖尘众双林森不条心金包尺作业笔刀宝贝少课早升国旗中声起多向立老师工厂医院生门卫船弯儿两头在里看见闪影前常黑狗左右它好朋友件有和做也办到又才能爷奶叔姐妹比尾巴谁长短把伞兔最公喝只处找许石出法放进高点彩半空问回答方久更牛羊爪旦拼音') assert.ok(chars.has(c),c);
  for (const c of words) {
    assert.match(c.word,/^[\u4e00-\u9fff]{2,}$/);
    assert.ok(c.word.includes(c.char));
    assert.equal(c.audioKey,c.base.replace('ü','v')+c.tone);
    assert.equal(c.text,B.mark(c.audioKey));
    assert.match(c.text.normalize('NFD').replace(/\u0308/g,''),/^[a-z]+[\u0304\u0301\u030c\u0300][a-z]*$/);
    assert.doesNotMatch(c.base,/^[jqxy]ü/);
  }
  for (const [word,key] of Object.entries({元旦:'dan4',拼音:'pin1',长大:'zhang3',长短:'chang2',
    银行:'hang2',行走:'xing2',少年:'shao4',减少:'shao3',音乐:'yue4',快乐:'le4',
    只有:'zhi3',一只鸡:'zhi1',了解:'liao3',数学:'shu4',数星星:'shu3',爱好:'hao4',
    好人:'hao3',着火:'zhao2',目的地:'di4',没有:'mei2',淹没:'mo4',中间:'jian1',击中:'zhong4',
    正在:'zheng4',正月:'zheng1',重量:'zhong4',重新:'chong2',远处:'chu4',背书包:'bei1',
    天空:'kong1',空位:'kong4',看书:'kan4',看家:'kan1',发芽:'fa1',理发:'fa4'}))
    assert.ok(words.some(c=>c.word===word&&c.audioKey===key),word);
  for(let n=1;n<=8;n++) assert.ok(words.some(c=>c.stages.includes(n)));
  for(const v of 'aoeiuü') for(const tone of [1,2,3,4])
    assert.equal(cards.some(c=>c.base===v&&c.tone===tone),v!=='o'||tone!==3);
  for (const i of B.initials) assert.ok(cards.some(c=>c.stages.includes(2)&&rules.split(c.base).i===i),i);
  for(const base of 'jia gua huo qiao kuai bian xuan jiang zhuang qiong'.split(' '))
    assert.ok(words.some(c=>c.base===base&&c.stage===3),base);
  for (const {audioKey} of cards) {
    assert.match(audioKey,/^[a-z]+[1-4]$/);
    assert.ok(audio.has(audioKey),audioKey);
    const url=audio.url(audioKey);
    assert.match(url,/^\/(pinyin|shared)\/audio\/[\w.-]+\.mp3$/);
    const file=fs.statSync(path.join(__dirname,'../www',url));
    assert.ok(file.isFile() && file.size>0,audioKey);
  }
});

test('页面和脚本只提供自动判题',()=>{
  const dir=path.join(__dirname,'../www/pinyin/reflex');
  for (const name of fs.readdirSync(dir).filter(n=>/\.(html|js)$/.test(n))) {
    const source=fs.readFileSync(path.join(dir,name),'utf8');
    assert.doesNotMatch(source,/家长|独练|见拼秒读|solo|arrowleft|arrowright|(?:data-act=|btn\(|case )['"](?:right|wrong|solo)['"]/i);
  }
});

test('听音秒选从首次快答累计，跨三个自然日点亮，选错退回一号盒',()=>{
  const listen=(s,n,changes)=>record(s,n,{kind:'read',...changes});
  let s=listen(undefined,0);
  assert.equal(s.box,2);
  for(let i=0;i<6;i++) s=listen(s,0);
  assert.deepEqual(s.fastDays,['2026-12-29']);
  assert.equal(s.mastered,false);
  assert.deepEqual(listen(s,1,{hint:true}).fastDays,s.fastDays);
  s=listen(s,1);
  assert.equal(s.box,3);
  assert.equal(listen(s,1).mastered,false);
  s=listen(s,2);
  assert.ok(s.mastered);
  s=listen(s,3,{error:'选错'});
  assert.equal(s.box,1);
  assert.deepEqual(s.fastDays,[]);
});

test('听音卡与录音严格对应，随机四选一排除同音和谁的另一读法',()=>{
  const pool=B.choicePool(audio,cards);
  const key=c=>({i:'yi',u:'wu',ü:'yu'}[c.base]||c.base.replace('ü','v'))+c.tone;
  const sound=c=>key(c)==='shei2'?'shui2':key(c);
  assert.ok(find('wo3'));
  for (const c of [...pool,...cards]) {
    assert.notEqual(c.text,'ǒ');
    assert.equal(c.audioKey,key(c));
    assert.equal(c.text,rules.mark(c.base,c.tone));
    assert.ok(audio.has(c.audioKey));
  }
  for (const {card} of B.makeTasks(cards).filter(t=>t.kind==='read')) {
    const file=fs.statSync(path.join(__dirname,'../www',audio.url(card.audioKey)));
    assert.ok(file.isFile() && file.size>0,card.audioKey);
    for (let n=0;n<5;n++) {
      const choices=B.options(card,pool);
      assert.equal(choices.length,4);
      assert.equal(new Set(choices.map(x=>x.text)).size,4);
      assert.ok(choices.includes(card));
      assert.equal(new Set(choices.map(sound)).size,4);
    }
  }
  for (const [a,b] of [['xin1','xing1'],['zi3','zhi3'],['ba1','pa1'],['nan2','lan2']]) {
    const card=pool.find(c=>c.audioKey===a);
    assert.ok(B.options(card,pool).some(c=>c.audioKey===b),a);
  }
});

test('易混音可配对',()=>{
  const list=['xin1','shan1','xing1','shang4'].map(key=>({card:find(key)}));
  assert.deepEqual(B.paired(list,6).map(t=>t.card.audioKey),['xin1','xing1','shan1','shang4']);
});

test('首页保留闪练入口和读写说明',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../www/index.html'),'utf8');
  assert.deepEqual([...html.matchAll(/href=["'](\/pinyin[^"']*)["']/g)].map(m=>m[1]),['/pinyin/reflex/index.html']);
  assert.match(html,/拼音闪练.*听音秒选、见字秒写/);
});

test('同音合并读卡，写卡独立；摸底八阶各读写一次，避免先读后抄',()=>{
  const tasks=B.makeTasks(cards);
  const read=tasks.filter(t=>t.kind==='read');
  assert.equal(read.length,new Set(cards.map(c=>c.text)).size);
  assert.equal(tasks.length-read.length,words.length);
  for (let i=0;i<50;i++) {
    const list=B.sample(tasks);
    assert.equal(list.length,16);
    assert.equal(new Set(list.map(t=>t.card.audioKey)).size,16);
    list.forEach(({card,kind},n)=>{
      assert.ok(card.stages.includes(1+n%8));
      assert.equal(kind,n<8?'read':'write');
    });
  }
});

test('三拼专项覆盖全部三拼听音卡，拆读保留声调且只用准确的录音',()=>{
  const pool=B.choicePool(audio,cards), tasks=B.makeTasks(cards);
  const list=B.specialty(tasks,pool,'sanpin');
  assert.deepEqual(list,tasks.filter(({kind,card})=>{
    const {i,f}=rules.split(card.base);
    return kind==='read' && rules.isSanpin(i,f);
  }));
  for (const [key,parts] of Object.entries({
    xiao3:['x','i','ǎo','xiǎo'],gua1:['g','u','ā','guā'],
    juan4:['j','ü','àn','juàn'],quan2:['q','ü','án','quán'],xuan3:['x','ü','ǎn','xuǎn']
  })) assert.deepEqual(B.explain(pool.find(c=>c.audioKey===key))[1],parts);
  assert.deepEqual(B.slowKeys(find('xuan3'),audio),[null,'yu1','an3','xuan3']);
  assert.deepEqual(B.slowKeys(find('huo3'),audio),[null,'wu1',null,'huo3']);
  for (const {card} of list) {
    const choices=B.options(card,pool,'sanpin');
    assert.ok(choices.every(B.isSanpin));
    assert.equal(new Set(choices.map(c=>c.audioKey)).size,4);
    assert.ok(choices.includes(card));
    if (pool.some(c=>c.base===card.base && c.tone!==card.tone))
      assert.ok(choices.some(c=>c.base===card.base && c.tone!==card.tone));
  }
});

test('声调专项优先四声，三声齐备时只补一个异音，所有备选均有录音',()=>{
  const pool=B.choicePool(audio,cards);
  for (const c of pool) {
    assert.match(c.audioKey,/^[a-z]+[1-4]$/);
    assert.match(c.text.normalize('NFD').replace(/\u0308/g,''),/^[a-z]+[\u0304\u0301\u030c\u0300][a-z]*$/);
    assert.ok(fs.statSync(path.join(__dirname,'../www',audio.url(c.audioKey))).size>0);
  }
  const list=B.specialty(B.makeTasks(cards),pool,'tones');
  assert.ok(list.some(t=>t.card.base==='ma'));
  assert.ok(list.some(t=>t.card.base==='gua'));
  let previous=4;
  for (const {card,kind} of list) {
    assert.equal(kind,'read');
    const tones=pool.filter(c=>c.base===card.base).map(c=>c.tone).sort();
    assert.ok(tones.length>=3 && tones.length<=previous);
    previous=tones.length;
    const choices=B.options(card,pool,'tones');
    assert.ok(choices.includes(card));
    assert.equal(new Set(choices.map(c=>c.text)).size,4);
    assert.equal(new Set(choices.map(c=>c.audioKey)).size,4);
    assert.deepEqual(choices.filter(c=>c.base===card.base).map(c=>c.tone).sort(),tones);
  }
});

test('练习首页两个专项可进入，播放被拒、加载出错、无结束事件均可作答，再听不重计',async()=>{
  const source=fs.readFileSync(path.join(__dirname,'../www/pinyin/reflex/app.js'),'utf8');
  for (const failure of ['blocked','error','timeout','ended']) {
    const buttons=Array.from({length:4},(_,i)=>({dataset:{val:String(i)},classList:{add(){}}}));
    const nodes={main:{querySelectorAll:()=>buttons},dialog:{close(){}},'#meter':{style:{}}};
    let now=10,clip,timeout,click,saved;
    const document={
      querySelector:s=>s==='#typing' || s.startsWith('.') || s.includes(' ')?null:(nodes[s]??={}),
      addEventListener(type,fn){if(type==='click') click=act=>fn({target:{closest:()=>({dataset:{act,val:'0'}})}});}
    };
    class Audio {
      constructor(){clip=this;}
      pause(){}
      play(){if (failure==='blocked') return Promise.reject(Error());}
    }
    require('node:vm').runInNewContext(source,{
      window:{Reflex:B,LuccaPinyinAudio:audio,scrollTo(){}},document,Audio,
      localStorage:{getItem:()=>null,setItem:(k,v)=>{saved=JSON.parse(v);}},
      performance:{now:()=>now},setInterval(){},clearTimeout(){},
      setTimeout(fn,ms){if(ms===4000) timeout=fn;}
    });
    assert.match(nodes.main.innerHTML,/data-act="sanpin".*三拼专项/);
    assert.match(nodes.main.innerHTML,/data-act="tones".*声调专项/);
    click(failure==='error'?'sanpin':'tones');
    assert.match(nodes.main.innerHTML,/<div id="split"><\/div>/);
    assert.ok(buttons.every(b=>b.disabled));
    if (failure==='error') clip.onerror();
    if (failure==='timeout') timeout();
    if (failure==='ended') clip.onended();
    await Promise.resolve();
    assert.ok(buttons.every(b=>!b.disabled));
    if (failure!=='ended') assert.match(nodes['#notice'].textContent,/再听一遍/);
    now+=1000;
    click('hear');
    clip.onended();
    now+=500;
    click('choice');
    assert.equal(Object.values(saved.stats)[0].read.lastMs,1500);
  }
});

const drills=B.drills(B.choicePool(audio,cards),B.makeTasks(cards));
function checkClip(c) {
  assert.ok(audio.has(c.audioKey),c.audioKey);
  assert.equal(c.audioKey,c.base.replace('ü','v')+c.tone);
  assert.equal(c.text,rules.mark(c.base,c.tone));
  assert.ok(fs.statSync(path.join(__dirname,'../www',audio.url(c.audioKey))).size>0);
}

test('标调专项只用多元音录音，按共享规则标调，练得少的优先，同次数先出重点',()=>{
  for (const [base,letter] of Object.entries({
    hao:'a',gou:'o',shui:'i',liu:'u',xue:'e',zhuang:'a',gui:'i',juan:'a',duo:'o',lüe:'e'
  })) {
    assert.equal(base[B.position(base)],letter);
    assert.ok(B.markTip(base).endsWith(letter+' 上。'));
  }
  const core='hao3 shui3 liu4 qiu2 xue2 zhuang4 hua1 xiao3 tian2 niu2 gui4 juan3'.split(' ');
  for (const key of [...core,'gou3','jue2','dui4','lve4'])
    assert.ok(drills.mark.some(t=>t.card.audioKey===key),key);
  for (const {card,kind} of drills.mark) {
    assert.equal(kind,'mark');
    checkClip(card);
    assert.ok(card.base.match(/[aeiouü]/g).length>=2);
    assert.equal(B.accent(card.base,B.position(card.base),card.tone),card.text);
  }
  const first=B.drillRound(drills,'mark');
  assert.equal(new Set(first.map(t=>t.card.audioKey)).size,10);
  assert.ok(first.every(t=>core.includes(t.card.audioKey)));
  const mark=Object.fromEntries(first.map(t=>[t.card.audioKey,1]));
  assert.ok(B.drillRound(drills,'mark',{mark}).every(t=>!mark[t.card.audioKey]));
});

test('弱项冲刺每轮四类各三题，首轮覆盖摸底错音，轮换不重复',()=>{
  const counts={};
  for (let i=0;i<40;i++) {
    const list=B.drillRound(drills,'focus',counts);
    const keys=new Set(list.map(t=>t.card.audioKey));
    assert.equal(keys.size,12);
    if (!i) for (const key of ['hua1','tian2','xuan3','nv3','lv4','yin1','ming2']) assert.ok(keys.has(key));
    for (const group of ['medial','umlaut','nasal','mark']) {
      assert.equal(list.filter(t=>t.group===group).length,3);
      counts[group]??={};
    }
    for (const {card,group} of list) counts[group][card.audioKey]=i+1;
  }
  for (const t of drills.groups.flat()) assert.ok(counts[t.group][t.card.audioKey]);
});

test('弱项听音四选一均有不同录音，保留丢音、两点和鼻音对照',()=>{
  const contrasts={
    hua1:'hu1 ha1',tian2:'ti2 tan2',xuan3:'xu3 an3',gua1:'gu1 ga1',zhuang1:'zhu1 zhang1',
    quan1:'qu1 an1',duo1:'du1 o1',shuo1:'shu1 o1',huo3:'hu3 wo3',xiao3:'xi3 ao3',
    jia1:'ji1 a1',zuo4:'zu3 o4',nian2:'ni2 nan2',liang2:'li2 lang2',huan1:'hu1 han1',
    nv3:'nu3 nu2',lv4:'lu4 lu2',nu3:'nv3',lu4:'lv4',zhu2:'ju2',qu4:'ku4',xue2:'hu2',
    ju1:'zhu1',xu1:'shu1',yu3:'wu3'
  };
  const all=drills.groups.flat();
  for (const key of Object.keys(contrasts)) assert.ok(all.some(t=>t.card.audioKey===key),key);
  for (const {group,card,options,tip} of all) {
    assert.ok(tip);
    assert.equal(options.length,4);
    assert.ok(options.includes(card));
    assert.equal(new Set(options.map(c=>c.text)).size,4);
    assert.equal(new Set(options.map(c=>audio.url(c.audioKey))).size,4);
    options.forEach(checkClip);
    if (group==='medial') assert.ok(B.isSanpin(card));
    const other=card.base.endsWith('g')?card.base.slice(0,-1):card.base+'g';
    const expected=group==='nasal'?[other+card.tone]:contrasts[card.audioKey].split(' ');
    for (const key of expected) assert.ok(options.some(c=>c.audioKey===key),card.audioKey+' / '+key);
  }
});

function drillApp(stats,drillRound) {
  const source=fs.readFileSync(path.join(__dirname,'../www/pinyin/reflex/app.js'),'utf8');
  const nodes={main:{querySelectorAll:()=>[]},dialog:{close(){}},'#meter':{style:{}}};
  let click,clip,saved;
  const document={
    querySelector:s=>s==='#typing'||s.startsWith('.')||s.includes(' ')?null:(nodes[s]??={}),
    addEventListener(type,fn) {
      if (type==='click') click=(act,val)=>fn({target:{closest:()=>({dataset:{act,val:String(val)}})}});
    }
  };
  class Audio {
    constructor(url){this.url=url;clip=this;}
    pause(){}
    play(){}
  }
  require('node:vm').runInNewContext(source,{
    window:{Reflex:{...B,drillRound},LuccaPinyinAudio:audio,scrollTo(){}},document,Audio,
    localStorage:{getItem:()=>JSON.stringify({stats,read:4,write:6}),setItem:(k,v)=>{saved=JSON.parse(v);}},
    performance:{now:()=>100},setInterval(){},clearTimeout(){},setTimeout(){}
  });
  return {click,nodes,get clip(){return clip;},get saved(){return saved;}};
}

test('旧进度进入标调专项，播完才判题，错题只补一次且不影响原盒子',()=>{
  const stats={[find('hao3').id]:{read:record(),write:record()}};
  const app=drillApp(stats,()=>drills.mark.slice(0,2));
  const {click,nodes}=app;
  click('mark');
  assert.equal(app.clip.url,audio.url('hao3'));
  click('letter',2);
  assert.equal(app.saved,undefined);
  app.clip.onended();
  assert.match(nodes['#clock'].textContent,/4 秒/);
  click('letter',2);
  assert.match(nodes['#controls'].innerHTML,/hǎo.*有 a 不放过/s);
  assert.equal(app.clip.url,audio.url('hao3'));
  click('next');
  app.clip.onended();
  click('letter',3);
  assert.match(nodes['#controls'].innerHTML,/shuǐ/);
  click('next');
  assert.match(nodes.main.innerHTML,/再练一次/);
  app.clip.onended();
  click('letter',2);
  click('next');
  assert.match(nodes.main.innerHTML,/本轮战报/);
  const {saved}=app;
  assert.deepEqual(saved.stats,stats);
  assert.deepEqual(saved.attempts.mark,{hao3:2,shui3:1});
  assert.deepEqual([saved.today.count,saved.today.hits,saved.today.drops],[3,1,[]]);
});

for (const [mode,title] of [['focus','弱项冲刺'],['mark','标调专项']]) {
  test(title+'战报主按钮按最新练习次数重新出题',()=>{
    const task=mode==='focus'?drills.groups.flat().find(t=>t.card.id===undefined):drills.mark[0];
    const {card,group}=task;
    const stats={[find('hao3').id]:{read:{box:1}}};
    const calls=[];
    const app=drillApp(stats,(bank,selected,attempts)=>{
      calls.push([selected,attempts[group]?.[card.audioKey]]);
      return [task];
    });
    app.click(mode);
    app.clip.onended();
    if (mode==='focus') {
      const choices=[...app.nodes.main.innerHTML.matchAll(/data-act="choice" data-val="(\d+)"><b class="py">([^<]+)/g)];
      app.click('choice',choices.find(m=>m[2]===card.text)[1]);
    } else app.click('letter',B.position(card.base));
    app.click('next');
    assert.deepEqual(app.saved.stats,stats);
    const report=app.nodes.main.innerHTML;
    assert.match(report,/本轮战报/);
    const [,action,label]=report.match(/class="primary" data-act="([^"]+)" data-val="">([^<]+)/);
    assert.equal(label,'再来一轮'+title+' →');
    app.click(action);
    assert.deepEqual(calls,[[mode,undefined],[mode,1]]);
    assert.ok(app.nodes.main.innerHTML.includes(title+' · 1/1'));
  });
}
