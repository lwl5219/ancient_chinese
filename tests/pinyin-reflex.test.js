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
  assert.deepEqual(B.explain(find('xuan3'))[1],['x','ü','an','xuǎn']);
  assert.deepEqual(B.explain(find('jia1'))[1],['j','i','a','jiā']);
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

test('摸底分流、提示、慢答、退盒、统计和独练上限',()=>{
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
  let solo;
  for (let i=0;i<5;i++) solo=record(solo,i,{solo:true});
  assert.ok(solo.soloOk && solo.box===2 && !solo.mastered);
  assert.deepEqual(solo.fastDays,[]);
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
    assert.ok(cards.some(c=>c.base===v&&c.tone===tone));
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

test('独练选词只有一个匹配录音，易混音可配对',()=>{
  for(const c of words) {
    const choices=B.options(c,cards);
    assert.ok(choices.includes(c));
    assert.equal(new Set(choices.map(x=>x.audioKey)).size,4);
  }
  const list=['xin1','shan1','xing1','shang4'].map(key=>({card:find(key)}));
  assert.deepEqual(B.paired(list,6).map(t=>t.card.audioKey),['xin1','xing1','shan1','shang4']);
});

test('首页保留闪练入口和读写说明',()=>{
  const html=fs.readFileSync(path.join(__dirname,'../www/index.html'),'utf8');
  assert.match(html,/href="\/pinyin\/reflex\/index.html".*见拼秒读、见字秒写/);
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
