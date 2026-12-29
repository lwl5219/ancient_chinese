import { getLang, t, localizeHall } from '../i18n.js'
import { HALLS as halls } from '../data/index.js'

export function mount(root, ui, hallId, exhibitId) {
  const HALLS = halls.map(localizeHall)
  const $ = (s) => root.querySelector(s)
  const star = (e) => 'exhibit/' + e.id
  let stage,
    hall,
    exhibit,
    version = 0
  root.innerHTML = `<div class="strip hall-list"></div>
    <div class="hall-layout">
      <aside class="panel hall-info"></aside>
      <section>
        <div id="hall-frame">
          <canvas aria-label="${t("三维展品，拖动旋转，滚轮或双指缩放", "3D exhibit. Drag to rotate, scroll or pinch to zoom.")}"></canvas>
          <div id="hall-labels"></div><span id="hall-stamp"></span>
          <div id="hall-zoom"><button aria-label="${t("放大", "Zoom in")}">＋</button><button aria-label="${t("缩小", "Zoom out")}">−</button></div>
          <div id="hall-loader" role="status"><i></i><span></span></div>
        </div>
        <div class="row stage-controls"><small>${t("拖动旋转 · 滚轮或双指缩放", "Drag to turn · Scroll or pinch to zoom")}</small>
          <button class="reset">${t("重置视角", "Reset view")}</button><button class="egg" hidden></button>
        </div>
        <div class="panel"><h3>${t("厅内展品", "Exhibits in this hall")}</h3><div class="row exhibits"></div></div>
      </section>
    </div>`
  const loader = $('#hall-loader'),
    egg = $('.egg')
  const observer = new ResizeObserver(() => stage?.resize())
  observer.observe($('#hall-frame'))
  const uri = (h, e) => `#hall/${h.id}/${e.id}`
  function refreshStars() {
    $('.hall-list').innerHTML = HALLS.map(
      (h) => `<button class="${h === hall ? 'active' : ''}" data-hall="${h.id}">${h.name}
      <span>★ ${h.exhibits.filter((e) => ui.discovered.has(star(e))).length}/${h.exhibits.length}</span></button>`,
    ).join('')
    $('.exhibits').innerHTML = hall.exhibits
      .map(
        (e) =>
          `<button class="${e === exhibit ? 'active' : ''} ${ui.discovered.has(star(e)) ? 'lit' : ''}" data-exhibit="${e.id}">${ui.discovered.has(star(e)) ? '★ ' : ''}${e.name}</button>`,
      )
      .join('')
    const strip = $('.hall-list'),
      current = $('.hall-list .active')
    strip.scrollLeft = current.offsetLeft - (strip.clientWidth - current.clientWidth) / 2
  }
  function info() {
    const e = exhibit
    $('.hall-info').innerHTML = `<small style="color:${hall.color}">${hall.name} · ${hall.subtitle}</small>
      <h2>${e.name}</h2><strong>${e.years}</strong>
      <button class="locate" data-locate="${e.yearsAgo}">${t("在时间长河定位 →", "Find it on the river →")}</button>
      ${ui.hook(star(e), e.hook, e.answer ?? answers[e.id] ?? e.kidLine)}
      <p>${e.kidLine}</p><details><summary>${t("给家长", "For grown-ups")}</summary>${e.parentDetail}</details>
      <h3>${t("同一时间的中国与世界", "China and the world at this time")}</h3>${ui.contemporaryStrip(e.yearsAgo, true)}
      ${e.astroLink || hall.track === 'cosmos' || e.id === 'apollo_space' ? `<a href="/astro/index.html?lang=${getLang()}">${t("去天文馆继续探索 →","Explore the Planetarium →")}</a>` : ''}`
    $('#hall-stamp').textContent = e.name
    refreshStars()
  }
  const status = (text) => {
    $('#hall-loader span').textContent = text
  }
  async function open(id, sub) {
    const ticket = ++version
    hall = HALLS.find((h) => h.id === id || h.id === 'hall_' + id?.replaceAll('-', '_')) ?? HALLS[0]
    exhibit = hall.exhibits.find((e) => e.id === sub) ?? hall.exhibits[0]
    info()
    loader.hidden = false
    loader.classList.remove('fallback')
    egg.hidden = true
    $('.reset').disabled = true
    $('#hall-zoom').hidden = true
    status(t("正在打开", "Opening ") + hall.name + '…')
    try {
      const [{ createMuseumStage }, module] = await Promise.all([
        import('../scenes/stage.js'),
        import(new URL('../' + hall.modulePath, import.meta.url).href),
      ])
      if (ticket !== version) return
      stage ??= createMuseumStage({
        canvas: $('canvas'),
        labelLayer: $('#hall-labels'),
        onProgress: (value) => status(value === 1 ? t("展品就绪", "Ready!") : t("正在布置展品…", "Setting up the exhibit…")),
      })
      if (!stage.isWebGLAvailable()) {
        loader.classList.add('fallback')
        status(t("这里需要支持 WebGL 的浏览器来显示 3D 模型。你还可以阅读展签，点亮时间星。", "3D models need WebGL. You can still explore the stories and light up stars."))
        return
      }
      const { hasEasterEgg, easterEggHint } = await stage.loadExhibit(module, exhibit.id)
      if (ticket !== version) return
      loader.hidden = true
      $('.reset').disabled = false
      $('#hall-zoom').hidden = false
      egg.hidden = !hasEasterEgg
      egg.textContent = '✦ ' + (exhibit.easterEggLabel ?? easterEggHint ?? t("找找小彩蛋", "Find a surprise"))
    } catch (error) {
      if (ticket !== version) return
      console.error(error)
      loader.classList.add('fallback')
      status(t("展品没有加载成功。点一下下方的展品再试试。", "The model couldn’t open. Choose an exhibit below to try again."))
    }
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.hall || b.dataset.exhibit) {
      const h = HALLS.find((h) => h.id === b.dataset.hall) ?? hall
      const item = h.exhibits.find((x) => x.id === b.dataset.exhibit) ?? h.exhibits[0]
      const hash = uri(h, item)
      if (location.hash === hash) open(h.id, item.id)
      else location.hash = hash
      if ($('#hall-frame').getBoundingClientRect().top < 0) $('.hall-list').scrollIntoView()
    }
    if (b === egg) ui.toast(stage.triggerEasterEgg() || t("你发现了一个小秘密！", "You found a secret!"))
    if (b.matches('.reset')) stage.resetView()
    if (b.closest('#hall-zoom')) stage.zoom(b === $('#hall-zoom button') ? 1.3 : 1 / 1.3)
  })
  open(hallId, exhibitId)
  return {
    open,
    refreshStars,
    dispose() {
      version++
      observer.disconnect()
      stage?.dispose()
    },
  }
}

// The exhibit's kidLine is an observation prompt. Give the child a separate
// answer after they have had a chance to look at the model.
const answers = {
  bigbang: '在这个点阵里，换一个点当中心，远处的点也在远离。变大的是点与点之间的空间。',
  cmb: '是冷热！把很小的温度差放大，才看得出这幅花花的图。',
  milky_way: '银河的星盘像一张薄饼，和它的宽度相比，厚度小得多，中央却鼓了起来。',
  solar_nebula: '气体聚到中间，越挤越热，年轻的太阳就在那里发光。',
  earth_moon_impact: '飞得太快的会逃走，另一些落回地球。留在轨道上的碎片可能聚成了月亮。',
  primordial_ocean: '晶体里的氧留下了线索，地球很年轻时，地表可能就有液态水了。',
  hydrothermal_life: '有！喷口附近的微生物可以从化学反应中获得能量。',
  great_oxidation: '海水里溶解的铁等物质先消耗了许多氧气，后来氧气才在大气里慢慢积累。',
  cambrian: '是奇虾！大眼睛伸到头的两侧，帮它在水里寻找猎物。',
  land_colonization: '一些浅水鱼用结实的鳍撑起身子，头也跟着抬高了。',
  mass_extinctions: '沉积岩一层层留下记录。大灭绝之后，有些种类再也没有出现。',
  trex: '两根！和你的一只手比一比，少了三根。',
  triceratops: '鼻子上那根短，眼睛上方的两根长。',
  stegosaurus: '快到尾尖时，宽宽的骨板换成了尖刺。',
  dino_china: '云南有禄丰龙，四川有马门溪龙，辽宁有中华龙鸟。',
  dino_not_dinos: '翼龙和蛇颈龙都不是恐龙。要看它们在演化家谱上属于哪一支。',
  dino_size_compare: '这里的霸王龙比三角龙长约 3.3 米。',
  dino_impact: '鸟类！窗外的小鸟就是今天还活着的恐龙。',
  out_of_africa: '有些水道在海平面降低时露出了陆桥，另一些地方，先民得设法渡海。',
  human_lineup: '露西更早。她生活在约 320 万年前，比北京人早了几百万年。',
  cave_fire: '可以。顺着鼓起的石面画一条线，动物的背就有了立体感。',
  oracle_bone: '刻字往往排成行，受热产生的裂纹会向旁边分叉。',
  tripod_ding: '三条腿分开站，撑住了圆圆的鼎身。',
  bronze_ding: '成对的大眼睛拼出一张对称的兽面，叫饕餮纹。',
  bo_bell: '钟顶的立体装饰是一只小兽。',
  terracotta_archer: '一边的膝盖着地，另一边高高抬起。',
  winged_beast: '背上的翅膀让走兽也有了鸟的本领。',
  silk_road: '沙漠边上有绿洲。人和骆驼都要喝水，走远路也得沿途补给。',
  great_wall_scan: '敌楼高出城墙，守卫能从那里向远处瞭望。',
  zhaozhou_bridge: '一共五个拱！四个小拱能分流洪水，还能减轻桥身的重量。',
  changan_grid: '朱雀大街。它沿着城市中轴线，把长安分为东西两边。',
  four_inventions: '纸能写，活字能印，磁针能辨方向，火药燃烧会迅速放出气体。',
  qingming_river: '桥洞不够高时，船工要赶紧放倒桅杆，才能安全过桥。',
  forbidden_city: '沿中轴线走，一道门后又是一重院落。试着数一数模型里经过了几道门。',
  giza_pyramid: '有，旁边还有几座小金字塔。',
  ziggurat: '高台一层层升高，长阶梯把地面和上面的平台连在一起。',
  king_list: '转一转泥棱柱，四个侧面都写满了字。',
  shabti: '他们盼着小俑在来世替墓主人干活。',
  greek_kylix: '杯子的两边各有一个像耳朵的把手。',
  eye_cup: '杯壁上画着一双大眼睛，举起来就像戴上了面具。',
  parthenon: '整座神庙立在雅典卫城的岩丘顶上。',
  colosseum: '看台围成一个长长的椭圆。',
  roman_bust: '人物从一块石板上凸出来，这就是浮雕。',
  caesar_rome: '卢比孔河。凯撒带军队跨过这条边界，罗马内战爆发了。',
  galileo_telescope: '物镜在朝向天空的那头，目镜就在眼睛前面。',
  newton_prism: '常说七色，仔细看，颜色之间其实连续变化，没有清楚的分界。',
  gutenberg_press: '压板把纸均匀地压向涂了墨的活字。',
  steam_engine: '一根连杆把来回的运动传给大轮子，让它转起来。',
  davenport_motor: '电流让线圈变成磁铁，磁力推动转轴。',
  wright_flyer: '从左翼尖到右翼尖，比从机头到机尾更长。',
  apollo_space: '三位宇航员乘哥伦比亚号指令舱返回地球。',
  internet_earth: '消息可以变成光信号，顺着海底光缆穿越大洋。',
}
