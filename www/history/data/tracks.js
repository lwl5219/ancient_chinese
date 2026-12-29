export const TRACKS = [
  { id: 'cosmos', name: '宇宙与地球', color: '#3b5b8c', bg: '#eef3fa' },
  { id: 'life', name: '生命演化', color: '#2f7256', bg: '#ecf6f1' },
  { id: 'china', name: '中国', color: '#a33a2b', bg: '#fbf0ed' },
  { id: 'west', name: '西方', color: '#6b4e8d', bg: '#f4effa' },
  { id: 'other', name: '其他文明', color: '#b87a24', bg: '#fcf5e8' },
]

// 长过程用一个代表刻度，展项是可继续探索的相关实物或场景。
function point(id, title, years, yearsAgo, track, hook, summary, parentNote, disciplines, hall, exhibitId) {
  return { id, title, years, yearsAgo, track, hook, summary, parentNote, disciplines,
    hallId: 'hall_' + hall, exhibitId }
}

export const TURNING_POINTS = [
  point('tp_bang', '大爆炸', '约138亿年前', 13.8e9, 'cosmos',
    '最早的宇宙有多热？', '空间一边膨胀，滚烫的宇宙一边降温。', '模型描述早期热密状态及其演化，尚不能解释最初一刻的全部物理。', ['physics', 'astronomy'], 'cosmos', 'bigbang'),
  point('tp_stars', '第一代恒星', '约136亿年前', 13.6e9, 'cosmos',
    '黑暗里是谁点亮了第一盏灯？', '引力把气体聚成团，星星亮了。', '第一代恒星的形成时间取模型估计值，恒星内部逐步合成了碳、氧等元素。', ['astronomy', 'chemistry'], 'cosmos', 'milky_way'),
  point('tp_earth', '太阳与地球诞生', '约45.4亿年前', 4.54e9, 'cosmos',
    '地球小时候也是一粒尘埃吗？', '太阳身边，尘粒慢慢聚成了行星。', '太阳系最早固体约有45.67亿年历史，地球的吸积持续了数千万年。', ['astronomy', 'geography'], 'cosmos', 'solar_nebula'),
  { ...point('tp_life', '生命起源', '约37亿年前？', 3.7e9, 'life',
    '最早的生命住在海底吗？', '科学家在找会复制自己的小分子怎样出现的线索。', '这里以有争议的早期生命痕迹作刻度。热液喷口和RNA世界均属待检验的假说。', ['biology', 'chemistry'], 'life', 'hydrothermal_life'), status: 'hypothesis' },
  point('tp_cambrian', '寒武纪大爆发', '约5.38亿年前', 5.38e8, 'life',
    '海底怎么一下子热闹了？', '长着眼睛、硬壳和关节的动物纷纷登场。', '化石记录中的快速分化仍以百万年计，保存条件也影响我们看到的多样性。', ['biology', 'geography'], 'life', 'cambrian'),
  point('tp_language', '认知革命与语言', '约7万年前', 7e4, 'life',
    '怎样告诉朋友山那边有水？', '人们靠语言、符号和共同记忆一起想办法。', '“认知革命”是一种叙事框架。象征行为有更早证据，口语起源无法直接定年。', ['language', 'art'], 'humans', 'cave_fire'),
  point('tp_farms', '农业革命', '约1.1万年前', 1.1e4, 'life',
    '要是把种子留到明年呢？', '人们开始照料庄稼和牲畜，许多村子渐渐长大。', '不同地区独立驯化了不同物种，一些采集者在农业之前已经定居。', ['biology', 'economics'], 'humans', 'out_of_africa'),
  point('tp_cities', '文字·货币·法律与帝国', '约5200年前起', 5200, 'other',
    '一座城的粮食账谁记得住？', '文字帮大家记账，后来钱币和成文规则把更多陌生人连在一起。', '刻度取乌鲁克早期书写。称量金属、铸币、法典和帝国各有不同的时序。', ['language', 'economics', 'history'], 'egypt', 'ziggurat'),
  point('tp_axial', '轴心时代', '约2500年前', 2500, 'china',
    '远隔千里的人也会问同一个问题吗？', '从中国到印度和希腊，老师们和学生讨论怎样过好一生。', '雅斯贝尔斯提出这一比较框架，范围与各地思想变化的同步性常受讨论。', ['philosophy', 'history'], 'shang_zhou', 'bronze_ding'),
  point('tp_science', '科学革命', '约480年前起', 480, 'west',
    '亲眼看过，怎样让别人也能检查？', '人们用仪器观察，把计算的结果和天空对一对。', '以16至17世纪欧洲为焦点，数学和天文传统也来自跨地区的交流。', ['math', 'physics', 'astronomy'], 'renaissance', 'galileo_telescope'),
  point('tp_industry', '工业革命', '约260年前起', 260, 'west',
    '一锅水怎么能拉动一列车？', '蒸汽带动机器，工厂和铁路改变了城市。', '英国率先工业化，煤炭利用、全球贸易、劳工处境与环境成本需要合看。', ['engineering', 'economics'], 'modern', 'davenport_motor'),
  point('tp_space', '信息与太空时代', '约60年前', 60, 'west',
    '信号能从月亮传回客厅吗？', '宇航员走上月球，电脑也开始连成网。', '以20世纪60年代末为代表，航天、电子计算和通信都有更早的积累。', ['engineering', 'physics'], 'modern', 'apollo_space'),
  point('tp_ai', '人工智能与未来', '近10年', 10, 'west',
    '电脑讲的故事，每句都可信吗？', '机器从许多例子里学规律，我们还得学会查证。', '人工智能作为学科可追溯至20世纪中叶。此处标记深度学习在全球的普及。', ['math', 'language', 'philosophy'], 'modern', 'internet_earth'),
]
