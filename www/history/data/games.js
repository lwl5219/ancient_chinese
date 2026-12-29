// 公元前年份取负数，与时间轴统一按 2026 - year 定位。深时题直接用距今年数。
function item(label, years, yearsAgo) {
  return { label, years, yearsAgo }
}

function year(label, value, approx = false) {
  return item(label, (approx ? '约' : '') + (value < 0 ? '公元前' : '公元') + Math.abs(value) + '年', 2026 - value)
}

function pair(id, first, second, explain) {
  return {
    id, a: first.label, b: second.label,
    yearsA: first.years, yearsB: second.years, yearsAgoA: first.yearsAgo, yearsAgoB: second.yearsAgo,
    answer: first.yearsAgo > second.yearsAgo ? 'A' : 'B', explain,
  }
}

const pyramid = year('吉萨胡夫金字塔', -2560, true)
const confucius = year('孔子出生', -551)
const caesar = year('凯撒出生', -100)
const paper = year('蔡伦奏报造纸术', 105)
const steam = year('瓦特获得蒸汽机改进专利', 1769)
const zheng = year('郑和第一次下西洋', 1405)
const print = year('毕昇用泥活字印书', 1045, true)
const press = year('古腾堡印出大部头书', 1455, true)
const flight = year('莱特兄弟首次动力飞行', 1903)
const moon = year('阿波罗11号登月', 1969)
const lucy = item('露西', '约320万年前', 3.2e6)
const beijing = item('北京人', '约50万年前的代表', 5e5)
const trilobite = item('寒武纪三叶虫', '约5.2亿年前', 5.2e8)
const rex = item('霸王龙', '约6800万年前', 68e6)

export const WHICH_FIRST_PAIRS = [
  pair('walls', pyramid, year('战国各国修长城', -300, true), '金字塔先。战国人修长城时，胡夫金字塔已经站了两千多年。'),
  pair('people', caesar, confucius, '孔子比凯撒早出生约450年。公元前的年份数字越大，离我们越远。'),
  pair('giants', item('梁龙', '约1.52亿年前', 152e6), rex, '梁龙在侏罗纪，霸王龙在白垩纪，隔着八千多万年呢！'),
  pair('workshops', steam, paper, '蔡伦在东汉改进造纸，过了一千六百多年，瓦特才拿到这项专利。'),
  pair('sailing', zheng, year('哥伦布横渡大西洋', 1492), '郑和先出发，相差87年。两支船队驶向不同的大洋。'),
  pair('writing', year('殷墟甲骨文', -1250, true), year('早期楔形文字', -3200, true), '两河的泥板记号更早。殷墟甲骨上已经有很成熟的汉字。'),
  pair('empire', year('秦兵马俑', -210, true), year('罗马斗兽场揭幕', 80), '兵马俑先排好队，过了将近三百年，斗兽场才开门。'),
  pair('water', year('赵州桥建成', 605, true), year('李冰修都江堰', -256, true), '战国先分岷江水，隋朝再架大石桥。'),
  pair('type', print, press, '毕昇的泥活字早约四百年。两人用的材料和排印办法不同。'),
  pair('sky', moon, flight, '先在沙丘上空飞了12秒，66年后人类走上月球。'),
  pair('fossils', trilobite, item('早期恐龙', '约2.3亿年前', 230e6), '三叶虫先在海里爬。第一批恐龙出现时，三叶虫已经灭绝了。'),
  pair('family', beijing, lucy, '露西更早。她生活在非洲，北京人生活在东亚。'),
]

// items 是打乱的起始队列，按 yearsAgo 递减即从早到晚。
export const SORT_CHALLENGES = [
  { id: 'bronze', title: '给早期王朝排队（按传统纪年）', items: [year('商', -1600), year('西周', -1046), year('夏', -2070)] },
  { id: 'capitals', title: '从咸阳走到长安', items: [year('西汉建立', -202), year('唐建立', 618), year('秦统一六国', -221)] },
  { id: 'late', title: '这些朝代谁先登场？', items: [year('清军入关', 1644), year('北宋建立', 960), year('明建立', 1368)] },
  { id: 'sea_land', title: '从古海洋到陆地', items: [rex, lucy, trilobite] },
  { id: 'ancient', title: '石塔、老师和将军', items: [confucius, pyramid, caesar] },
  { id: 'books', title: '一本书的旅行', items: [press, paper, print] },
  { id: 'travel', title: '从木帆船到月球', items: [flight, moon, zheng] },
  { id: 'power', title: '蒸汽、电和网络', items: [year('万维网提案', 1989), steam, year('法拉第发现电磁感应', 1831)] },
]

// answer 是从 0 开始的选项下标。
function quiz(id, track, question, options, answer, explain) {
  return { id, track, question, options, answer, explain }
}

export const QUIZ_QUESTIONS = [
  quiz('glow', 'cosmos', '宇宙的“婴儿照”来自哪种光？', ['彩虹', '宇宙微波背景', '手电筒的光'], 1, '大爆炸约38万年后能自由远行的光，今天变成了微波。'),
  quiz('stars', 'cosmos', '我们的太阳系住在哪儿？', ['银河系', '月球背面', '土星环里'], 0, '银河系里有许许多多恒星，太阳是其中一颗。'),
  quiz('moon', 'cosmos', '地月大撞击假说在解释谁的诞生？', ['北极星', '银河系', '月球'], 2, '一种解释是碰撞产生的碎片绕着地球聚成了月球。'),
  quiz('sky_subject', 'cosmos', '天天研究星系和行星，最接近哪门学科？', ['经济学', '天文学', '语言学'], 1, '天文学家从光等信号里找星球的故事。'),
  quiz('oxygen', 'life', '谁在很早以前给地球添了很多氧气？', ['蓝细菌', '三角龙', '北京人'], 0, '蓝细菌利用阳光制造养分，释放氧气。'),
  quiz('shell', 'life', '哪一位在寒武纪的海底生活过？', ['露西', '剑龙', '三叶虫'], 2, '三叶虫是很早就在海里生活的节肢动物。'),
  quiz('wings', 'life', '下面谁属于翼龙，和恐龙是近亲？', ['梁龙', '无齿翼龙', '霸王龙'], 1, '无齿翼龙靠加长的第四指撑起翼膜。'),
  quiz('birds', 'life', '今天还能在树上见到哪一支恐龙？', ['鸟类', '松鼠', '树蛙'], 0, '鸟类从一支带羽毛的兽脚类恐龙演化而来。'),
  quiz('roots', 'life', '智人早期的家园在哪个大洲？', ['南极洲', '南美洲', '非洲'], 2, '非洲多个地方都发现了早期智人的线索。'),
  quiz('evidence', 'china', '哪一项属于传说时代？', ['西汉', '三皇五帝', '北宋'], 1, '传说可以和考古发现一起读，但不能把每个故事都当成实录。'),
  quiz('bones', 'china', '商代人常把占卜记录刻在哪里？', ['龟甲和兽骨', '玻璃窗', '报纸'], 0, '安阳殷墟出土了许多刻字的甲骨。'),
  quiz('qin', 'china', '谁在公元前221年统一了六国？', ['刘邦', '李世民', '嬴政'], 2, '嬴政统一六国后称始皇帝。'),
  quiz('han', 'china', '张骞向西出发时，谁在位？', ['唐太宗', '汉武帝', '元世祖'], 1, '汉武帝派张骞去联络大月氏。'),
  quiz('tang', 'china', '李白和杜甫在哪个朝代见过面？', ['唐', '明', '清'], 0, '两位诗人曾在洛阳相遇。'),
  quiz('song', 'china', '北宋的毕昇给印书想了什么办法？', ['雕整座石塔', '用指南针', '拆开重排泥活字'], 2, '每个字单独做，就能换位置重复使用。'),
  quiz('bridge', 'china', '想设计一座能承重的桥，最直接用到哪门学科？', ['文学', '工程学', '历史学'], 1, '工程师要考虑材料、形状和桥上的重量。'),
  quiz('ocean', 'china', '郑和的船队从哪个朝代出发？', ['明', '秦', '西周'], 0, '郑和第一次下西洋是在1405年。'),
  quiz('clay', 'other', '两河流域的书写者常用什么当纸？', ['贝壳', '丝巾', '湿泥板'], 2, '芦苇笔在泥板上压出一个个记号。'),
  quiz('river', 'other', '吉萨金字塔靠近哪条河？', ['长江', '尼罗河', '亚马孙河'], 1, '尼罗河是古埃及重要的水源和运输通道。'),
  quiz('count', 'other', '玛雅数字里一横算五，一横加两点是几？', ['七', '三', '十二'], 0, '每点是一，五加一再加一，正好是七。'),
  quiz('rome', 'west', '凯撒带兵跨过哪条河引发了内战？', ['黄河', '恒河', '卢比孔河'], 2, '这条小河曾是罗马意大利与北方行省的界线。'),
  quiz('gravity', 'west', '牛顿用什么解释月亮绕地球走？', ['风力', '万有引力', '浮力'], 1, '地球的引力不断改变月亮运动的方向。'),
  quiz('doctor', 'west', '研究青霉素怎样帮助病人，最接近哪门学科？', ['医学', '地理学', '艺术'], 0, '医学研究怎样预防和治疗疾病。'),
  quiz('orbit', 'west', '阿波罗11号有几个人踏上了月面？', ['三人', '一人', '两人'], 2, '两人走上月面，柯林斯留在绕月的指令舱里。'),
]
