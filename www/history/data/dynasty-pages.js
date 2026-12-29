import { CHINA_DYNASTIES } from './dynasties.js'
import { eras } from './en/meta.js'

// Keep the river's bilingual highlights as the spine of each gallery.
function timeline(id, cardIds, addition) {
  const events = CHINA_DYNASTIES.find(row => row.id === id).highlights.map(({year, title, kid}, i) => {
    const en = eras[id].highlights[i]
    return { cardId: cardIds[i], year, title, summary: kid, yearEn: en.year, titleEn: en.title, summaryEn: en.kid }
  })
  if (addition) events.splice(addition.at, 0, addition.event)
  return events
}

function insert(at, year, yearEn, title, titleEn, summary, summaryEn, cardId) {
  return { at, event: { year, yearEn, title, titleEn, summary, summaryEn, cardId } }
}

const illustration = motif => ({ illustrated: true, motif })
const photo = image => ({ image })
const figure = (name, nameEn, role, roleEn, years, yearsEn, blurb, blurbEn, visual) =>
  ({ name, nameEn, role, roleEn, years, yearsEn, blurb, blurbEn, ...visual })
const artifact = (name, nameEn, blurb, blurbEn, visual, hallId, exhibitId) =>
  ({ name, nameEn, blurb, blurbEn, ...visual, hallId, exhibitId })

export const DYNASTY_PAGES = {
  legend: {
    events: timeline("legend", [null, null, null], insert(1, "传说中", "In legend", "尧让位给舜", "Yao chooses Shun", "故事里，尧先请舜试着管理大事。", "In the story, Yao gives Shun a chance to lead.", "yao_shun")),
    figures: [
      figure("神农", "Shennong", "农耕始祖", "First farmer", "传说时代", "Legend", "相传他教人播种五谷。", "Stories say he taught people to sow grain.", illustration("leaf")),
      figure("黄帝", "Yellow Emperor", "部落首领", "Leader", "传说时代", "Legend", "传说把许多发明都记在他名下。", "Legends credit him with many inventions.", illustration("crown")),
      figure("舜", "Shun", "首领", "Leader", "传说时代", "Legend", "故事说尧选他来管理部落。", "In legend, Yao chose him to lead.", illustration("scholar")),
    ],
    artifacts: [
      artifact("良渚玉琮", "Liangzhu jade cong", "外面方方，里面有个圆孔。", "A round hole runs through a square body.", illustration("cong")),
      artifact("彩陶罐", "Painted jar", "陶工用一道道弧线装饰罐子。", "Potters painted curving lines around the jar.", illustration("jar")),
    ],
  },
  xia: {
    events: timeline("xia", ["yu_flood", "qi_xia", "erlitou"], insert(3, "约前17世纪", "c. 17th century BCE", "绿松石龙", "A turquoise dragon", "工匠用一片片绿松石拼出长龙。", "Makers fit tiny turquoise pieces into a long dragon.", "turquoise_dragon")),
    figures: [
      figure("大禹", "Yu the Great", "治水者", "Flood tamer", "传说时代", "Legend", "相传他带大家疏通河道。", "In legend, he cleared channels for floods to flow away.", illustration("scholar")),
      figure("启", "Qi", "夏王", "King", "夏初传说", "Early Xia tradition", "古书说他接过父亲禹的王位。", "Old stories say he took the throne after his father Yu.", illustration("crown")),
      figure("少康", "Shao Kang", "夏王", "King", "夏代传说", "Xia tradition", "相传他让夏重新兴盛。", "Stories say he helped Xia thrive again.", illustration("warrior")),
    ],
    artifacts: [
      artifact("二里头绿松石龙", "Erlitou dragon", "许多小石片排成弯弯的龙身。", "Tiny turquoise pieces form a winding body.", illustration("dragon")),
      artifact("二里头铜爵", "Erlitou bronze jue", "三条细腿托起长长的流口。", "Three slim legs hold up a long pouring spout.", illustration("jue")),
    ],
  },
  shang: {
    events: timeline("shang", [null, "fu_hao", "muye"], insert(1, "约前13世纪", "Around 1300 BCE", "盘庚迁殷", "A move to Yin", "古书记载，盘庚带人迁到殷。", "Old books tell how Pan Geng led his people to Yin.", "pan_geng")),
    figures: [
      figure("商汤", "Tang of Shang", "商王", "King", "约前16世纪", "c. 16th century BCE", "古书记载他打败夏桀，建立商朝。", "Tradition says he defeated Jie and founded Shang.", illustration("crown")),
      figure("盘庚", "Pan Geng", "商王", "King", "约前13世纪", "Around 1300 BCE", "相传他带领族人搬到殷。", "Tradition credits him with the move to Yin.", illustration("scholar")),
      figure("妇好", "Fu Hao", "将领", "General", "约前13世纪", "c. 13th century BCE", "甲骨上记着她带兵出征的事。", "Oracle bones tell of her leading armies.", illustration("warrior")),
    ],
    artifacts: [
      artifact("甲骨", "Oracle bone", "找找骨头上刻的小字。", "Spot the tiny words carved into bone.", photo("oracle_bone"), "hall_shang_zhou", "oracle_bone"),
      artifact("后母戊鼎", "Houmuwu ding", "这件大鼎有四只脚，展厅里还有三足鼎。", "Count four feet here and three on the ding in the hall.", photo("houmuwu_ding"), "hall_shang_zhou", "tripod_ding"),
      artifact("妇好鸮尊", "Fu Hao’s owl vessel", "这只铜猫头鹰的背上藏着盖子。", "A lid hides on the bronze owl’s back.", photo("fuhao_owl")),
      artifact("青铜爵", "Bronze jue", "看看杯口竖起的两根小柱子。", "Look for two little posts on the rim.", photo("erlitou_jue")),
    ],
  },
  zhou_w: {
    events: timeline("zhou_w", ["zhou_gong", null, "zhou_beacons"], insert(0, "约前1046年", "c. 1046 BCE", "利簋记事", "Words in bronze", "工匠把武王伐商的事铸在铜器里。", "A bronze bowl records King Wu’s victory over Shang.", "li_gui")),
    figures: [
      figure("周武王", "King Wu", "周王", "King", "约前11世纪", "c. 11th century BCE", "他在牧野击败了商军。", "He defeated the Shang army at Muye.", illustration("crown")),
      figure("周公旦", "Duke of Zhou", "辅政大臣", "Regent", "约前11世纪", "c. 11th century BCE", "他帮助年幼的成王治理国家。", "He helped young King Cheng govern.", illustration("scholar")),
      figure("姜子牙", "Jiang Ziya", "谋士", "Adviser", "约前11世纪", "c. 11th century BCE", "相传他为周武王出谋划策。", "Stories tell how he advised King Wu.", illustration("warrior")),
    ],
    artifacts: [
      artifact("利簋", "Li gui", "铜器里的文字记着一场大战。", "Words inside the bowl record a great battle.", illustration("gui")),
      artifact("青铜方彝", "Bronze fangyi", "礼器的盖子像一座小屋顶。", "The lid looks like a little roof.", illustration("box"), "hall_shang_zhou", "bronze_ding"),
    ],
  },
  spring_autumn: {
    events: timeline("spring_autumn", [null, "qi_huan", "confucius"], insert(3, "前494年", "494 BCE", "越国战败", "Yue loses a battle", "勾践战败后，回到越国重整力量。", "After defeat, Goujian worked to rebuild Yue.", "goujian")),
    figures: [
      figure("孔子", "Confucius", "老师", "Teacher", "前551–前479年", "551–479 BCE", "他带学生周游列国。", "He travelled from state to state with his students.", photo("confucius")),
      figure("老子", "Laozi", "思想家", "Thinker", "年代有争议", "Dates debated", "相传《道德经》里有他的智慧。", "Tradition links him to the wisdom of the Dao De Jing.", illustration("scholar")),
      figure("孙子", "Sunzi", "军事家", "Strategist", "相传春秋末期", "Traditionally late Spring and Autumn", "相传他写下了《孙子兵法》。", "Tradition credits him with The Art of War.", illustration("warrior")),
      figure("齐桓公", "Duke Huan of Qi", "国君", "Ruler", "前685–前643年在位", "Ruled 685–643 BCE", "他多次召集诸侯开会。", "He brought rulers together for meetings.", illustration("crown")),
    ],
    artifacts: [
      artifact("青铜镈钟", "Bronze bo bell", "敲一敲，钟身就会振动发声。", "The bell vibrates when struck.", illustration("bell"), "hall_shang_zhou", "bo_bell"),
      artifact("竹简", "Bamboo slips", "把一片片竹简编在一起就能读了。", "Tied strips of bamboo make a book.", illustration("book")),
    ],
  },
  warring: {
    events: timeline("warring", [null, "shang_yang", "dujiangyan"], insert(2, "前260年", "260 BCE", "长平之战", "Battle of Changping", "秦军切断了赵军运粮的路。", "Qin soldiers cut off the route bringing food to Zhao.", "changping")),
    figures: [
      figure("屈原", "Qu Yuan", "诗人", "Poet", "约前340–前278年", "c. 340–278 BCE", "他的诗里有香草和飞龙。", "Fragrant herbs and flying dragons fill his poems.", photo("qu_yuan")),
      figure("商鞅", "Shang Yang", "改革家", "Reformer", "卒于前338年", "Died 338 BCE", "他帮助秦国改变法令。", "He helped Qin change its laws.", illustration("crown")),
      figure("李冰", "Li Bing", "蜀郡太守", "Governor", "前3世纪", "3rd century BCE", "他带人引岷江水灌溉田地。", "He helped guide Min River water to fields.", illustration("warrior")),
      figure("墨子", "Mozi", "思想家", "Thinker", "约前5–前4世纪", "c. 5th–4th centuries BCE", "他主张大家彼此关爱。", "He taught people to care for one another.", illustration("scholar")),
    ],
    artifacts: [
      artifact("曾侯乙编钟", "Bells of Marquis Yi", "大小不同的钟能奏出许多音。", "Bells of different sizes make many notes.", photo("bianzhong"), "hall_shang_zhou", "bo_bell"),
      artifact("都江堰", "Dujiangyan", "江水在这里分成两路。", "The river splits into two channels here.", photo("dujiangyan")),
    ],
  },
  qin: {
    events: timeline("qin", ["qin_emperor", null, "dazexiang"], insert(1, "约前214年", "c. 214 BCE", "灵渠通航", "Lingqu Canal", "船可以在湘江和漓江之间穿行了。", "Boats could travel between the Xiang and Li rivers.", "lingqu")),
    figures: [
      figure("秦始皇", "Qin Shi Huang", "皇帝", "Emperor", "前259–前210年", "259–210 BCE", "他统一六国后使用了皇帝这个称号。", "He took the title of emperor after conquering six states.", photo("qinshihuang")),
      figure("李斯", "Li Si", "丞相", "Chancellor", "卒于前208年", "Died 208 BCE", "他帮助推行统一的字形。", "He helped spread a common way to write characters.", illustration("scholar")),
      figure("蒙恬", "Meng Tian", "将领", "General", "卒于前210年", "Died 210 BCE", "他率军在北方修筑长城。", "He led troops building walls in the north.", illustration("warrior")),
    ],
    artifacts: [
      artifact("兵马俑", "Terracotta Army", "走进展厅，看看跪射俑鞋底的花纹。", "Look under the kneeling archer’s shoes in the hall.", photo("terracotta"), "hall_qin_han", "terracotta_archer"),
      artifact("秦长城", "Qin frontier walls", "秦人连接旧城墙，展厅展示后世的砖墙。", "Qin joined older walls. The hall shows later brickwork.", illustration("wall"), "hall_qin_han", "great_wall_scan"),
    ],
  },
  han_w: {
    events: timeline("han_w", ["liu_bang", "silk_road", "han_yuandi"], insert(2, "约前1世纪初", "Early 1st century BCE", "司马迁写《史记》", "Writing the Records", "司马迁把旅行见闻和古书里的故事写在一起。", "Sima Qian wove his travels and old tales into a history.", "sima_qian")),
    figures: [
      figure("刘邦", "Liu Bang", "开国皇帝", "Founder", "卒于前195年", "Died 195 BCE", "他建立汉朝，定都长安。", "He founded Han and made Chang’an its capital.", photo("han_gaozu")),
      figure("汉武帝", "Emperor Wu", "皇帝", "Emperor", "前156–前87年", "156–87 BCE", "他派张骞出使西域。", "He sent Zhang Qian west as an envoy.", photo("han_wudi")),
      figure("张骞", "Zhang Qian", "使者", "Envoy", "卒于前114年", "Died 114 BCE", "他带回了中亚各地的消息。", "He brought home news of Central Asia.", illustration("warrior")),
      figure("司马迁", "Sima Qian", "史学家", "Historian", "约前145–前90年", "c. 145–90 BCE", "他把许多人的故事写进《史记》。", "He gathered life stories in the Records of the Grand Historian.", photo("sima_qian")),
    ],
    artifacts: [
      artifact("丝路绿洲", "Silk Road oasis", "商队在沙漠里的水边停下来休息。", "Caravans rested by water in the desert.", illustration("hills"), "hall_qin_han", "silk_road"),
      artifact("马王堆帛书", "Mawangdui silk texts", "丝绸上也能写下一本书。", "A whole book could be written on silk.", illustration("book")),
    ],
  },
  xin: {
    events: timeline("xin", ["wang_mang", null, "kunyang"], insert(1, "9年", "9 CE", "铸造嘉量", "Five measures in one", "五个量器连在一起，方便核对容量。", "Five joined cups helped people check how much each held.", "xin_measure")),
    figures: [
      figure("王莽", "Wang Mang", "皇帝", "Emperor", "前45–23年", "45 BCE–23 CE", "他几次改变钱币的样子。", "He changed the design of money several times.", illustration("crown")),
      figure("班彪", "Ban Biao", "史学家", "Historian", "3–54年", "3–54 CE", "他在新朝长大，后来续写汉代历史。", "He grew up under Xin and later wrote Han history.", illustration("scholar")),
      figure("刘秀", "Liu Xiu", "起义军将领", "Rebel leader", "前5–57年", "5 BCE–57 CE", "他在昆阳击败新军，后来建立东汉。", "He helped defeat Xin at Kunyang and later founded Eastern Han.", photo("han_guangwu")),
    ],
    artifacts: [
      artifact("货泉", "Huoquan coin", "圆钱中间的小方孔可以穿绳。", "A cord fits through the square hole.", illustration("coin")),
      artifact("嘉量", "Standard measure", "五个量器合成一件工具。", "Five measures fit together in one tool.", illustration("measure")),
    ],
  },
  han_e: {
    events: timeline("han_e", ["ban_chao", "cai_lun", "yellow_turban"], insert(0, "25年", "25 CE", "刘秀称帝", "Liu Xiu becomes emperor", "新都洛阳在长安的东边。", "The new capital, Luoyang, lay east of Chang’an.", "liu_xiu")),
    figures: [
      figure("刘秀", "Liu Xiu", "开国皇帝", "Founder", "前5–57年", "5 BCE–57 CE", "他把都城设在洛阳。", "He made Luoyang his capital.", photo("han_guangwu")),
      figure("蔡伦", "Cai Lun", "宫廷官员", "Court official", "卒于121年", "Died 121 CE", "他向皇帝报告了改进的造纸方法。", "He told the emperor about a better way to make paper.", illustration("scholar")),
      figure("张衡", "Zhang Heng", "天文学家", "Astronomer", "78–139年", "78–139 CE", "他观察星空，还设计了地动仪。", "He studied stars and designed a device to detect earthquakes.", photo("zhang_heng")),
      figure("华佗", "Hua Tuo", "医生", "Physician", "东汉末年", "Late Eastern Han", "相传他教人模仿动物做运动。", "Stories say he taught exercises based on animal movements.", illustration("leaf")),
    ],
    artifacts: [
      artifact("铜奔马", "Flying horse", "只有一只马蹄踩在飞鸟上。", "Just one hoof rests on a bird.", photo("flying_horse")),
      artifact("造纸", "Making paper", "一层湿纸浆晾干后变成纸。", "A thin layer of pulp dries into paper.", illustration("book"), "hall_tang_song", "four_inventions"),
    ],
  },
  three_kingdoms: {
    events: timeline("three_kingdoms", ["cao_pi", "liu_bei", "sun_quan"], insert(3, "263年", "263 CE", "刘徽算圆", "Liu Hui measures a circle", "他让圆里的多边形越来越像圆。", "He added sides to a shape until it nearly filled a circle.", "liu_hui")),
    figures: [
      figure("诸葛亮", "Zhuge Liang", "蜀汉丞相", "Shu chancellor", "181–234年", "181–234", "他为蜀军想办法运送粮食。", "He planned ways to carry grain to Shu armies.", photo("zhuge_liang")),
      figure("曹操", "Cao Cao", "东汉末年将领", "Late Han general", "155–220年", "155–220", "他为儿子曹丕建立魏国打下基础。", "His work helped his son Cao Pi found Wei.", photo("cao_cao")),
      figure("刘备", "Liu Bei", "蜀汉皇帝", "Shu emperor", "161–223年", "161–223", "他在成都称帝。", "He became emperor in Chengdu.", illustration("crown")),
      figure("孙权", "Sun Quan", "吴国皇帝", "Wu emperor", "182–252年", "182–252", "他的军队擅长在江上作战。", "His forces were skilled at fighting on rivers.", illustration("warrior")),
    ],
    artifacts: [
      artifact("汉魏石刻翼兽", "Han–Wei winged beast", "找找石兽身上的翅膀。", "Spot the wings on a stone beast.", illustration("beast"), "hall_qin_han", "winged_beast"),
      artifact("吴简", "Wooden slips of Wu", "小木片上记着田地和粮食的账。", "Wooden slips kept track of land and grain.", illustration("book")),
    ],
  },
  jin_w: {
    events: timeline("jin_w", ["sima_yan", "jin_unification", "yongjia"], insert(1, "西晋初年", "Early Western Jin", "裴秀绘地图", "Pei Xiu’s maps", "他提醒画地图的人标清方向和比例。", "He showed mapmakers how to use direction and scale.", "pei_xiu")),
    figures: [
      figure("司马炎", "Sima Yan", "皇帝", "Emperor", "236–290年", "236–290", "他建立晋朝，后来统一三国故地。", "He founded Jin and united the lands of the Three Kingdoms.", illustration("crown")),
      figure("裴秀", "Pei Xiu", "地图学家", "Cartographer", "224–271年", "224–271", "他研究怎样把山川画进地图。", "He studied how to fit mountains and rivers onto maps.", illustration("scholar")),
      figure("陆机", "Lu Ji", "文学家", "Writer", "261–303年", "261–303", "他写《文赋》讲怎样写文章。", "He wrote a poem about the art of writing.", illustration("poet")),
    ],
    artifacts: [
      artifact("青瓷罐", "Celadon jar", "青绿色的釉像一层薄冰。", "The pale green glaze looks like thin ice.", illustration("jar")),
      artifact("《禹贡地域图》", "Pei Xiu’s atlas", "古书记下了这套已经失传的地图。", "Old books tell us about these lost maps.", illustration("hills")),
    ],
  },
  jin_e: {
    events: timeline("jin_e", [null, "wang_xizhi", "feishui"], insert(3, "399年", "399 CE", "法显西行", "Faxian sets out", "法显从长安出发，去远方寻找佛经。", "Faxian left Chang’an in search of Buddhist texts.", "fa_xian")),
    figures: [
      figure("王羲之", "Wang Xizhi", "书法家", "Calligrapher", "4世纪", "4th century", "他在兰亭为朋友们的诗写序。", "He wrote a preface for his friends’ poems.", illustration("scholar")),
      figure("顾恺之", "Gu Kaizhi", "画家", "Painter", "约345–406年", "c. 345–406", "他特别看重画中人的眼神。", "He paid special attention to the eyes in a portrait.", photo("luoshenfu")),
      figure("陶渊明", "Tao Yuanming", "诗人", "Poet", "约365–427年", "c. 365–427", "他把田园生活写进诗里。", "He wrote poems about country life.", illustration("poet")),
      figure("法显", "Faxian", "僧人", "Monk", "约337–422年", "c. 337–422", "他陆路西行，又坐船回家。", "He travelled west by land and sailed home.", illustration("monk")),
    ],
    artifacts: [
      artifact("《兰亭序》摹本", "Orchid Pavilion copy", "找找写法不同的“之”字。", "Look for different shapes of the same character.", photo("lantingxu")),
      artifact("青瓷鸡首壶", "Chicken-head ewer", "壶嘴做成了小鸡头的样子。", "A tiny chicken head forms the spout.", illustration("ewer")),
    ],
  },
  north_south: {
    events: timeline("north_south", [null, "zu_chongzhi", "xiaowen"], insert(3, "约6世纪中叶", "Mid-6th century", "《齐民要术》", "A book for farmers", "贾思勰记下种田、养羊和做酱的方法。", "Jia Sixie wrote how to grow crops, raise sheep and make sauces.", "qi_min")),
    figures: [
      figure("祖冲之", "Zu Chongzhi", "数学家", "Mathematician", "429–500年", "429–500", "他把圆周率算得非常精确。", "He calculated pi with great accuracy.", illustration("scholar")),
      figure("北魏孝文帝", "Emperor Xiaowen", "北魏皇帝", "Northern Wei ruler", "467–499年", "467–499", "他把都城从平城迁到洛阳。", "He moved the capital from Pingcheng to Luoyang.", illustration("crown")),
      figure("贾思勰", "Jia Sixie", "农学家", "Farming expert", "6世纪", "6th century", "他收集农民种田的小窍门。", "He collected practical tips from farmers.", illustration("leaf")),
      figure("郦道元", "Li Daoyuan", "地理学家", "Geographer", "卒于527年", "Died 527", "他的《水经注》沿着河流讲各地故事。", "His book follows rivers and tells local stories.", illustration("poet")),
    ],
    artifacts: [
      artifact("龙门石窟", "Longmen caves", "从北魏开始，人们在山崖上开窟造像。", "Carvers began shaping these cliffs in Northern Wei times.", photo("longmen")),
      artifact("《齐民要术》", "Essential Skills for Farmers", "书里还教人怎样腌菜。", "The book even explains how to pickle vegetables.", illustration("book")),
    ],
  },
  sui: {
    events: timeline("sui", ["sui_wendi", null, "grand_canal"], insert(2, "约595–605年", "c. 595–605", "建赵州桥", "Zhaozhou Bridge", "石桥的大拱肩上还托着四个小拱。", "Four little arches sit on the shoulders of a big one.", "zhaozhou_bridge")),
    figures: [
      figure("隋文帝", "Emperor Wen", "开国皇帝", "Founder", "541–604年", "541–604", "他结束了南北长期分立的局面。", "He reunited north and south.", photo("sui_wendi")),
      figure("李春", "Li Chun", "匠师", "Builder", "隋代", "Sui period", "他主持修建了赵州桥。", "He led the building of Zhaozhou Bridge.", illustration("scholar")),
      figure("隋炀帝", "Emperor Yang", "皇帝", "Emperor", "569–618年", "569–618", "他征调许多人开凿运河。", "He ordered huge numbers of people to dig canals.", illustration("crown")),
    ],
    artifacts: [
      artifact("赵州桥", "Zhaozhou Bridge", "涨水时小拱也能让水通过。", "Even the little arches let floodwater through.", photo("zhaozhou"), "hall_tang_song", "zhaozhou_bridge"),
      artifact("大运河", "Grand Canal", "一条条水道连起南北。", "A chain of waterways linked north and south.", illustration("boat")),
    ],
  },
  tang: {
    events: timeline("tang", ["li_shimin", "wu_zetian", "an_shi"], insert(1, "645年", "645 CE", "玄奘归来", "Xuanzang returns", "玄奘带着佛经回到长安。", "Xuanzang brought Buddhist texts back to Chang’an.", "xuanzang")),
    figures: [
      figure("李世民", "Li Shimin", "唐太宗", "Emperor Taizong", "598–649年", "598–649", "他常听魏征指出自己的过失。", "He listened when Wei Zheng pointed out his mistakes.", photo("tang_taizong")),
      figure("武则天", "Wu Zetian", "皇帝", "Emperor", "624–705年", "624–705", "她称帝后把国号改为周。", "She named her dynasty Zhou.", photo("wu_zetian")),
      figure("李白", "Li Bai", "诗人", "Poet", "701–762年", "701–762", "他望着明月写下思乡的诗。", "The moonlit sky inspired his poems of home.", photo("libai")),
      figure("玄奘", "Xuanzang", "僧人", "Monk", "约602–664年", "c. 602–664", "他和伙伴一起翻译带回来的佛经。", "He and his team translated the texts he brought back.", photo("xuanzang")),
      figure("杜甫", "Du Fu", "诗人", "Poet", "712–770年", "712–770", "他用诗记下战乱中普通人的生活。", "His poems tell of everyday lives in wartime.", illustration("poet")),
    ],
    artifacts: [
      artifact("三彩骆驼", "Glazed camel", "看看釉色怎样顺着驼峰流下来。", "Follow the colours down the humps.", photo("sancai_camel"), "hall_qin_han", "silk_road"),
      artifact("长安里坊", "Chang’an city blocks", "笔直的大街把城市分成一个个方块。", "Straight streets cut the city into blocks.", illustration("grid"), "hall_tang_song", "changan_grid"),
    ],
  },
  five_dynasties: {
    events: timeline("five_dynasties", ["five_states", "nine_classics", "zhao_kuangyin"], insert(2, "954年", "954 CE", "柴荣即位", "Chai Rong takes the throne", "他后来下令扩建开封城。", "He later ordered new walls around a growing Kaifeng.", "chai_rong")),
    figures: [
      figure("柴荣", "Chai Rong", "后周世宗", "Later Zhou ruler", "921–959年", "921–959", "他让人在开封修建新城墙。", "He ordered new city walls for Kaifeng.", illustration("warrior")),
      figure("李煜", "Li Yu", "南唐后主", "Southern Tang ruler", "937–978年", "937–978", "他用词写下对故乡的思念。", "He wrote lyrics about missing his homeland.", illustration("poet")),
      figure("顾闳中", "Gu Hongzhong", "画家", "Painter", "10世纪", "10th century", "《韩熙载夜宴图》相传出自他手。", "Tradition credits him with Night Revels of Han Xizai.", illustration("scholar")),
    ],
    artifacts: [
      artifact("《韩熙载夜宴图》摹本", "Night Revels, later copy", "在画里找找听音乐的人。", "Look for people listening to music.", photo("han_xizai")),
      artifact("雕版九经", "Nine Classics", "工匠把整页文字反刻在木板上。", "Carvers cut a whole page backwards into wood.", illustration("book")),
    ],
  },
  song_n: {
    events: timeline("song_n", ["chanyuan", "bi_sheng", "song_reforms"], insert(1, "1023年", "1023", "设交子务", "An office for paper money", "四川有了专管纸币的官署。", "Sichuan got an office to manage paper money.", "jiaozi")),
    figures: [
      figure("赵匡胤", "Zhao Kuangyin", "宋太祖", "Emperor Taizu", "927–976年", "927–976", "他在陈桥兵变后建立宋朝。", "He founded Song after the mutiny at Chenqiao.", photo("song_taizu")),
      figure("苏轼", "Su Shi", "文学家", "Writer", "1037–1101年", "1037–1101", "他把月亮和对弟弟的思念写进词里。", "He wrote of the moon and missing his brother.", photo("su_shi")),
      figure("毕昇", "Bi Sheng", "工匠", "Craftsman", "11世纪", "11th century", "他用泥做出一个个可以移动的字。", "He made movable type from clay.", illustration("poet")),
      figure("沈括", "Shen Kuo", "学者", "Scholar", "1031–1095年", "1031–1095", "他把毕昇印书的办法记了下来。", "He wrote down how Bi Sheng printed books.", illustration("leaf")),
      figure("张择端", "Zhang Zeduan", "画家", "Painter", "约12世纪初", "Early 12th century", "他画下虹桥上来往的人群。", "He painted crowds crossing Rainbow Bridge.", illustration("scholar")),
    ],
    artifacts: [
      artifact("《清明上河图》", "Along the River", "大船就要穿过虹桥了。", "A large boat is about to pass under Rainbow Bridge.", photo("qingming"), "hall_tang_song", "qingming_river"),
      artifact("泥活字", "Clay type", "排好一页字，印完还能重新排。", "After printing a page, you can rearrange the pieces.", illustration("grid"), "hall_tang_song", "four_inventions"),
    ],
  },
  song_s: {
    events: timeline("song_s", ["jingkang", null, null], insert(3, "1279年", "1279", "崖山海战", "Battle of Yashan", "南宋船队在海上战败，南宋结束。", "The Southern Song ended with a defeat at sea.", "yashan")),
    figures: [
      figure("岳飞", "Yue Fei", "将领", "General", "1103–1142年", "1103–1142", "他率领宋军抵抗金军。", "He led Song soldiers against the Jin army.", photo("yue_fei")),
      figure("李清照", "Li Qingzhao", "词人", "Poet", "1084–约1155年", "1084–c. 1155", "她把雨声和花影写进词里。", "Her poems capture rain and the shadows of flowers.", photo("li_qingzhao")),
      figure("辛弃疾", "Xin Qiji", "词人", "Poet", "1140–1207年", "1140–1207", "他在词里写稻花香和一片蛙声。", "His verses ring with frogs among fragrant rice fields.", illustration("warrior")),
      figure("朱熹", "Zhu Xi", "学者", "Scholar", "1130–1200年", "1130–1200", "他为《论语》等古书写了注解。", "He wrote notes to help readers understand old books.", illustration("scholar")),
    ],
    artifacts: [
      artifact("指南针", "Compass", "水手在看不见星星时也能辨方向。", "Sailors could find their way even without stars.", illustration("compass"), "hall_tang_song", "four_inventions"),
      artifact("龙泉青瓷", "Longquan celadon", "青釉让瓷器看起来像玉。", "Green glaze makes porcelain look like jade.", illustration("jar")),
    ],
  },
  yuan: {
    events: timeline("yuan", ["mongols", "yashan", "guo_shoujing"], insert(3, "1351年", "1351", "青花瓶上的日期", "A date in blue", "一对瓷瓶上写着至正十一年。", "Writing on a pair of vases tells us their year.", "yuan_porcelain")),
    figures: [
      figure("忽必烈", "Kublai Khan", "皇帝", "Emperor", "1215–1294年", "1215–1294", "他把国号定为大元。", "He named his dynasty Great Yuan.", photo("kublai")),
      figure("郭守敬", "Guo Shoujing", "天文学家", "Astronomer", "1231–1316年", "1231–1316", "他观测日影，参与编制《授时历》。", "He studied shadows to help make a new calendar.", illustration("scholar")),
      figure("关汉卿", "Guan Hanqing", "剧作家", "Playwright", "13世纪", "13th century", "他为戏台上的人物写故事和唱词。", "He wrote stories and songs for the stage.", illustration("poet")),
      figure("黄道婆", "Huang Daopo", "纺织家", "Weaver", "宋末元初", "Late Song to early Yuan", "相传她把海南学来的纺织本领带回家乡。", "Tradition says she brought weaving skills home from Hainan.", illustration("weaver")),
    ],
    artifacts: [
      artifact("青花瓷瓶", "David Vases", "蓝色花纹藏在透明的釉下面。", "Blue patterns sit under clear glaze.", photo("yuan_porcelain")),
      artifact("驿站牌符", "Travel tablet", "使者用牌符表明身份。", "A tablet showed an envoy’s authority.", illustration("tablet")),
    ],
  },
  ming: {
    events: timeline("ming", ["zhu_yuanzhang", "zhenghe_ship", "forbidden_city"], insert(3, "约1578年", "c. 1578", "《本草纲目》初稿", "A book of medicines", "李时珍把多年的观察整理成书。", "Li Shizhen gathered years of observations into a book.", "li_shizhen")),
    figures: [
      figure("朱元璋", "Zhu Yuanzhang", "明太祖", "Emperor Hongwu", "1328–1398年", "1328–1398", "他在南京建立明朝。", "He founded Ming in Nanjing.", photo("zhu_yuanzhang")),
      figure("郑和", "Zheng He", "航海家", "Navigator", "约1371–1433年", "c. 1371–1433", "他率领船队七下西洋。", "He led fleets on seven great voyages.", photo("zheng_he")),
      figure("李时珍", "Li Shizhen", "医生", "Physician", "1518–1593年", "1518–1593", "他把书里的药草和眼前的植物仔细比较。", "He compared plants with descriptions in books.", illustration("leaf")),
      figure("宋应星", "Song Yingxing", "学者", "Scholar", "1587–约1666年", "1587–c. 1666", "他用图文讲解工匠怎样制作东西。", "His book shows how craftspeople made things.", illustration("scholar")),
    ],
    artifacts: [
      artifact("紫禁城", "Forbidden City", "沿着中轴线可以穿过一道道宫门。", "Follow a straight line through gate after gate.", photo("forbidden_city"), "hall_ming_qing", "forbidden_city"),
      artifact("明长城", "Ming Great Wall", "顺着山脊找一找敌楼。", "Trace the ridge to spot watchtowers.", illustration("wall"), "hall_qin_han", "great_wall_scan"),
      artifact("郑和船队", "Zheng He’s fleet", "帆船跟着季风远航。", "Sailing ships followed seasonal winds.", illustration("boat")),
    ],
  },
  qing: {
    events: timeline("qing", [null, null, "opium_war", "xinhai"]),
    figures: [
      figure("康熙", "Kangxi", "皇帝", "Emperor", "1654–1722年", "1654–1722", "他派人测量山川，绘制地图。", "He sent teams to survey and map the land.", photo("kangxi")),
      figure("乾隆", "Qianlong", "皇帝", "Emperor", "1711–1799年", "1711–1799", "他下令编修《四库全书》。", "He ordered a great collection of books to be compiled.", photo("qianlong")),
      figure("曹雪芹", "Cao Xueqin", "小说家", "Novelist", "18世纪", "18th century", "他笔下的大观园住着许多爱写诗的年轻人。", "Young poets fill the garden in his novel.", illustration("poet")),
      figure("林则徐", "Lin Zexu", "官员", "Official", "1785–1850年", "1785–1850", "他在虎门主持销毁鸦片。", "He oversaw the destruction of opium at Humen.", illustration("scholar")),
    ],
    artifacts: [
      artifact("太和殿", "Hall of Supreme Harmony", "今天看到的大殿是清代重建的。", "The hall we see today was rebuilt under Qing rule.", photo("forbidden_city"), "hall_ming_qing", "forbidden_city"),
      artifact("《红楼梦》", "Dream of the Red Chamber", "翻开书，跟着宝玉走进大观园。", "Follow Baoyu into Grand View Garden.", illustration("book")),
    ],
  },
  roc: {
    events: timeline("roc", ["republic_china", "may_fourth", "resistance_war", null]),
    figures: [
      figure("孙中山", "Sun Yat-sen", "临时大总统", "Provisional president", "1866–1925年", "1866–1925", "他在南京就任临时大总统。", "He took office in Nanjing.", photo("sun_yatsen")),
      figure("鲁迅", "Lu Xun", "作家", "Writer", "1881–1936年", "1881–1936", "他用白话写了许多短篇小说。", "He wrote short stories in everyday language.", photo("lu_xun")),
      figure("蔡元培", "Cai Yuanpei", "教育家", "Educator", "1868–1940年", "1868–1940", "他鼓励北京大学的师生讨论不同想法。", "He encouraged debate at Peking University.", illustration("modern")),
    ],
    artifacts: [
      artifact("《新青年》", "New Youth", "这本杂志刊登用白话写的文章。", "This magazine printed writing in everyday language.", illustration("book")),
      artifact("民国银元", "Silver dollar", "银币上常常铸着人物侧脸。", "Many coins show a face in profile.", illustration("dollar")),
    ],
  },
  prc: {
    events: timeline("prc", ["founding_prc", "dongfanghong", "reform_opening", "china_space"]),
    figures: [
      figure("钱学森", "Qian Xuesen", "科学家", "Scientist", "1911–2009年", "1911–2009", "他和团队一起研究火箭怎样飞行。", "He and his team studied how rockets fly.", illustration("modern")),
      figure("袁隆平", "Yuan Longping", "农学家", "Crop scientist", "1930–2021年", "1930–2021", "他和伙伴培育出高产的杂交水稻。", "His team bred hybrid rice that grew more grain.", illustration("farmer")),
      figure("屠呦呦", "Tu Youyou", "药学家", "Researcher", "1930年出生", "Born 1930", "她和团队从青蒿中找到抗疟疾的青蒿素。", "Her team found artemisinin in sweet wormwood to fight malaria.", illustration("scientist")),
    ],
    artifacts: [
      artifact("东方红一号", "Dong Fang Hong 1", "中国第一颗人造卫星飞上了天。", "China’s first satellite went into orbit.", photo("dongfanghong")),
      artifact("杂交水稻", "Hybrid rice", "饱满的稻穗弯下了腰。", "Heads of rice bend under the weight of grain.", illustration("rice")),
    ],
  },
}

export const DYNASTY_IMAGE_CREDITS = {
  bianzhong: {"title": "File:湖北博物館曾侯乙編鐘.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:%E6%B9%96%E5%8C%97%E5%8D%9A%E7%89%A9%E9%A4%A8%E6%9B%BE%E4%BE%AF%E4%B9%99%E7%B7%A8%E9%90%98.jpg", "license": "CC BY-SA 4.0", "artist": "YouTable"},
  cao_cao: {"title": "File:Cao Cao scth.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Cao_Cao_scth.jpg", "license": "Public domain", "artist": "Wang Qi"},
  confucius: {"title": "File:Confucius, fresco from a Western Han tomb of Dongping County, Shandong province, China (cropped).jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Confucius,_fresco_from_a_Western_Han_tomb_of_Dongping_County,_Shandong_province,_China_(cropped).jpg", "license": "Public domain", "artist": "Anonymous Chinese painter of the Western Han period"},
  dongfanghong: {"title": "File:Dongfanghong-1.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Dongfanghong-1.jpg", "license": "Public domain", "artist": "新华社 1970"},
  dujiangyan: {"title": "File:Dujiang Weir.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Dujiang_Weir.jpg", "license": "CC BY-SA 4.0", "artist": "星星"},
  erlitou_jue: {"title": "File:Clevelandart 1960.42.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Clevelandart_1960.42.jpg", "license": "CC0", "artist": "Unknown"},
  flying_horse: {"title": "File:Bronze running horse02.JPG", "pageUrl": "https://commons.wikimedia.org/wiki/File:Bronze_running_horse02.JPG", "license": "CC BY-SA 1.0", "artist": "Unknown"},
  forbidden_city: {"title": "File:Hall of Supreme Harmony.JPG", "pageUrl": "https://commons.wikimedia.org/wiki/File:Hall_of_Supreme_Harmony.JPG", "license": "CC BY 3.0", "artist": "Gisling"},
  fuhao_owl: {"title": "File:Fuhao Owl Zun front.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Fuhao_Owl_Zun_front.jpg", "license": "CC BY-SA 4.0", "artist": "Cangminzho"},
  han_gaozu: {"title": "File:三才圖會 漢高祖劉邦相.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:%E4%B8%89%E6%89%8D%E5%9C%96%E6%9C%83_%E6%BC%A2%E9%AB%98%E7%A5%96%E5%8A%89%E9%82%A6%E7%9B%B8.jpg", "license": "Public domain", "artist": "WangQi"},
  han_guangwu: {"title": "File:Han Guangwu Di.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Han_Guangwu_Di.jpg", "license": "Public domain", "artist": "Yan Li-pen"},
  han_wudi: {"title": "File:漢武帝.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:%E6%BC%A2%E6%AD%A6%E5%B8%9D.jpg", "license": "Public domain", "artist": "Unknown authorUnknown author"},
  han_xizai: {"title": "File:Gu Hongzhong's Night Revels, Detail 2.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Gu_Hongzhong%27s_Night_Revels,_Detail_2.jpg", "license": "Public domain", "artist": "Anonymous Song Chinese artist after the original by Gu Hongzhong"},
  houmuwu_ding: {"title": "File:HouMuWuDingFullView.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:HouMuWuDingFullView.jpg", "license": "CC BY-SA 3.0", "artist": "Mlogic"},
  kangxi: {"title": "File:清圣祖康熙皇帝朝服像.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:%E6%B8%85%E5%9C%A3%E7%A5%96%E5%BA%B7%E7%86%99%E7%9A%87%E5%B8%9D%E6%9C%9D%E6%9C%8D%E5%83%8F.jpg", "license": "Public domain", "artist": "AnonymousUnknown author Qing Dynasty Court Painter"},
  kublai: {"title": "File:YuanEmperorAlbumKhubilaiPortrait.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:YuanEmperorAlbumKhubilaiPortrait.jpg", "license": "Public domain", "artist": "Araniko"},
  lantingxu: {"title": "File:XingshuLantingxv.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:XingshuLantingxv.jpg", "license": "Public domain", "artist": "Unknown"},
  li_qingzhao: {"title": "File:李清照塑像.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:%E6%9D%8E%E6%B8%85%E7%85%A7%E5%A1%91%E5%83%8F.jpg", "license": "CC0", "artist": "Vitsuha"},
  libai: {"title": "File:LiBai.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:LiBai.jpg", "license": "Public domain", "artist": "Liang Kai"},
  longmen: {"title": "File:27427-Luoyang (49067744628).jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:27427-Luoyang_(49067744628).jpg", "license": "CC BY 2.0", "artist": "xiquinhosilva"},
  lu_xun: {"title": "File:LuXun1930.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:LuXun1930.jpg", "license": "Public domain", "artist": "Unknown authorUnknown author"},
  luoshenfu: {"title": "File:Gu Kaizhi.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Gu_Kaizhi.jpg", "license": "Public domain", "artist": "Unknown"},
  oracle_bone: {"title": "File:Shang Inscribed Ox Scapula (for divination).jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Shang_Inscribed_Ox_Scapula_(for_divination).jpg", "license": "CC0", "artist": "Unknown"},
  qianlong: {"title": "File:乾隆皇帝朝服像轴.png", "pageUrl": "https://commons.wikimedia.org/wiki/File:%E4%B9%BE%E9%9A%86%E7%9A%87%E5%B8%9D%E6%9C%9D%E6%9C%8D%E5%83%8F%E8%BD%B4.png", "license": "Public domain", "artist": "Giuseppe Castiglione"},
  qingming: {"title": "File:Along the River During the Qingming Festival (detail of original).jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Along_the_River_During_the_Qingming_Festival_(detail_of_original).jpg", "license": "Public domain", "artist": "Zhang Zeduan"},
  qinshihuang: {"title": "File:QinShiHuang19century.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:QinShiHuang19century.jpg", "license": "Public domain", "artist": "Unknown (18??–18??)"},
  qu_yuan: {"title": "File:Qu Yuan Chen Hongshou 2.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Qu_Yuan_Chen_Hongshou_2.jpg", "license": "Public domain", "artist": "Chen Hongshou"},
  sancai_camel: {"title": "File:Tang Sancai Camel.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Tang_Sancai_Camel.jpg", "license": "CC0", "artist": "Gary Todd"},
  sima_qian: {"title": "File:Si maqian.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Si_maqian.jpg", "license": "Public domain", "artist": "Unknown"},
  song_taizu: {"title": "File:Song Taizu.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Song_Taizu.jpg", "license": "Public domain", "artist": "AnonymousUnknown author"},
  su_shi: {"title": "File:最可靠的苏轼画像.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:%E6%9C%80%E5%8F%AF%E9%9D%A0%E7%9A%84%E8%8B%8F%E8%BD%BC%E7%94%BB%E5%83%8F.jpg", "license": "Public domain", "artist": "李公麟作、朱鹤年摹"},
  sui_wendi: {"title": "File:Sui Wendi Tang.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Sui_Wendi_Tang.jpg", "license": "Public domain", "artist": "Yan Li-pen"},
  sun_yatsen: {"title": "File:孙中山肖像.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:%E5%AD%99%E4%B8%AD%E5%B1%B1%E8%82%96%E5%83%8F.jpg", "license": "Public domain", "artist": "上海波尔照相馆"},
  tang_taizong: {"title": "File:Emperor Taizong Receiving the Tibetan Envoy crop.png", "pageUrl": "https://commons.wikimedia.org/wiki/File:Emperor_Taizong_Receiving_the_Tibetan_Envoy_crop.png", "license": "Public domain", "artist": "Yan Liben"},
  terracotta: {"title": "File:51714-Terracota-Army.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:51714-Terracota-Army.jpg", "license": "CC BY 2.0", "artist": "xiquinhosilva"},
  wu_zetian: {"title": "File:A Tang Dynasty Empress Wu Zetian.JPG", "pageUrl": "https://commons.wikimedia.org/wiki/File:A_Tang_Dynasty_Empress_Wu_Zetian.JPG", "license": "Public domain", "artist": "Unknown authorUnknown author"},
  xuanzang: {"title": "File:Xuanzang w.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Xuanzang_w.jpg", "license": "Public domain", "artist": "Unknown authorUnknown author"},
  yuan_porcelain: {"title": "File:The David Vases.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:The_David_Vases.jpg", "license": "Public domain", "artist": "Unknown authorUnknown author"},
  yue_fei: {"title": "File:明人《岳飞像》轴.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:%E6%98%8E%E4%BA%BA%E3%80%8A%E5%B2%B3%E9%A3%9E%E5%83%8F%E3%80%8B%E8%BD%B4.jpg", "license": "Public domain", "artist": "Unknown authorUnknown author"},
  zhang_heng: {"title": "File:20251004 Tomb of Zhang Heng 03.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:20251004_Tomb_of_Zhang_Heng_03.jpg", "license": "CC BY-SA 4.0", "artist": "Windmemories"},
  zhaozhou: {"title": "File:Zhaozhou Bridge.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Zhaozhou_Bridge.jpg", "license": "Public domain", "artist": "English Wikipedia user Zhao 1974"},
  zheng_he: {"title": "File:2016 Malakka, Stadhuys (09).jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:2016_Malakka,_Stadhuys_(09).jpg", "license": "CC BY-SA 4.0", "artist": "Marcin Konsek"},
  zhu_yuanzhang: {"title": "File:A Seated Portrait of Ming Emperor Taizu.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:A_Seated_Portrait_of_Ming_Emperor_Taizu.jpg", "license": "Public domain", "artist": "Unknown artistUnknown artist"},
  zhuge_liang: {"title": "File:Zhuge Liang.jpg", "pageUrl": "https://commons.wikimedia.org/wiki/File:Zhuge_Liang.jpg", "license": "Public domain", "artist": "Unknown"},
}
