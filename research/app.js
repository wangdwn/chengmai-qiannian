const $ = selector => document.querySelector(selector)
function add(parent, tag, value, href) {
  const node = document.createElement(tag)
  node.textContent = value
  if (href) node.href = href
  parent.append(node)
  return node
}

const sections = [...document.querySelectorAll('main section')]
sections.forEach(({id, firstElementChild}, i) =>
  add($('nav'), 'a', '0' + (i+1) + '　' + firstElementChild.textContent, '#' + id))
function highlight() {
  const current = sections.filter(s => s.getBoundingClientRect().top <= 100).pop() || sections[0]
  for (const link of $('nav').children) link.classList.toggle('active', link.hash === '#' + current.id)
}
addEventListener('scroll', highlight)
highlight()

// Six bundles of contour lines, decorative only.
for (let i = 0; i < 66; i++) {
  const path = document.createElementNS('http://www.w3.org/2000/svg','path')
  const y = 48 * Math.floor(i/11) + i%11 * 3
  path.setAttribute('d', `M0 ${y+100} C220 ${y+80} 190 ${300-y} 350 ${y} S510 ${y+130} 700 ${y-120}`)
  path.setAttribute('stroke', i%11 ? '#82bbae' : '#ffce86')
  $('svg').append(path)
}

const chapters = [
  ['山脉','城市的骨架与硬底座','地质遗迹按级别管控，廊道周边划分核心保护圈、协调圈和利用圈。'],
  ['水脉','城市的筋络与发动机','以防洪排涝能力约束开发容量，把岸线公共可达率写进出让合同。'],
  ['村脉','城市的脏腑与滋养','分类处理传统村落、城乡结合部村落和城中村，依村民集体意愿经法定程序形成方案。'],
  ['文脉','城市的品质与记忆','先普查建库，再确定留改拆名单。以容积率转移补偿保护责任。'],
  ['商脉','城市的血液与活力','将新增供应与空置率、去化周期挂钩，为街巷经济留出空间。'],
  ['精脉','城市的魂魄与秉性','为革命史迹周边设定品质标准，用步道与绿道串联记忆场所。']
]
chapters.forEach(([name,title,summary],i) => {
  const item = add($('#chapters'),'details','')
  add(item,'summary', name + '　' + title)
  add(item,'p',summary)
  add(item,'a',i === 0 ? '阅读母本第一章「地脉」 ↗' : '阅读第 ' + (i+1) + ' 章 ↗','../liuMai.html#s'+(i+1))
  item.open = !i
})

function render({references,datasets,version,revision,haizhu}) {
  const source = section => '../liuMai.html#' + section
  const query = $('input[type=search]')
  const status = $('select')
  function search() {
    $('#results').replaceChildren()
    const terms = query.value.trim().toLowerCase().split(/\s+/)
    for (const ref of references) {
      if (status.value && ref.status !== status.value) continue
      if (!terms.every(t => Object.values(ref).join(' ').toLowerCase().includes(t))) continue
      const row = add($('#results'),'article','')
      add(row,'a',ref.title + ' ↗',ref.url || source(ref.section))
      add(row,'div',[ref.id,ref.author,ref.year,ref.type,ref.topic,ref.status].filter(Boolean).join(' · '))
      if (ref.note) {
        add(row,'p',ref.note)
        add(row,'div',ref.locator+' · 核对日 '+ref.checked)
      }
    }
    $('#count').textContent = $('#results').childElementCount + ' 条记录 · 点击题名查阅母本或外部来源'
  }
  query.oninput = status.onchange = search
  search()
  for (const data of datasets) {
    const panel = add($('#charts'),'article','')
    const total = data.rows.reduce((n,r) => n+r.count,0)
    add(panel,'h3',data.title + ' · ' + total + data.unit)
    const toggle = add(panel,'button','显示占比')
    const bars = add(panel,'div','')
    function draw(percent) {
      bars.replaceChildren()
      for (const {level,count} of data.rows) {
        const line = add(bars,'label',level)
        const bar = add(line,'progress','')
        bar.max = total
        bar.value = count
        line.append(percent ? (100*count/total).toFixed(1)+'%' : count+data.unit)
      }
      toggle.textContent = percent ? '显示数量' : '显示占比'
      toggle.onclick = () => draw(!percent)
    }
    draw(false)
    add(panel,'p',data.definition)
    add(panel,'a',data.source+' · '+data.locator+' ↗',source(data.section))
  }
  if (haizhu) {
    const box = $('#economy')
    add(box,'small','HAIZHU  /  '+haizhu.period)
    add(box,'h3','法人单位与从业人员怎样变化？')
    const sectors = add(box,'select','')
    sectors.setAttribute('aria-label','海珠区产业范围')
    for (const row of haizhu.rows) add(sectors,'option',row.sector)
    const figures = add(box,'div','')
    figures.setAttribute('aria-live','polite')
    function compare() {
      figures.replaceChildren()
      const r = haizhu.rows[sectors.selectedIndex]
      const rate = 100 * (r.workerGrowth-r.unitGrowth)/(100+r.unitGrowth)
      for (const [title,value] of [['法人单位数',r.unitGrowth],['从业人员数',r.workerGrowth],['平均每单位从业人数',rate.toFixed(2)]]) {
        const line = add(figures,'div',title)
        add(line,'strong',(value>0?'+':'')+value+'%')
        const track = add(line,'div','')
        track.className = 'track'
        const bar = add(track,'span','')
        bar.style.width = Math.abs(value)*1.25+'%'
        bar.style.left = 50+Math.min(value,0)*1.25+'%'
        if (value<0) bar.style.background = '#ffbd83'
      }
      add(figures,'p','2023 年末 · '+r.units.toFixed(2)+' 万个法人单位，'+r.workers.toFixed(2)+' 万名从业人员。')
    }
    sectors.onchange = compare
    compare()
    add(box,'p','中线为零，左右各为 40%。平均人数变化按两项增长倍数相除后减一估算。区级数据无法反映具体地块的就业密度。')
    add(box,'a','海珠区统计局 · 第五次全国经济普查公报解读 ↗',references.find(x=>x.id===haizhu.source).url)
  }
  $('#version').textContent = '目录 v'+version+' · '
  add($('#version'),'a','母本快照 ↗','https://github.com/wangdwn/chengmai-qiannian/blob/'+revision+'/liuMai.html')
}
fetch('catalog.json').then(r => r.json()).then(render).catch(() => {
  for (const id of ['#charts','#results']) $(id).textContent = '目录加载失败，请刷新或下载 JSON。'
})

const form = $('form')
form.oninput = () => {
  const [l,a] = [...form.querySelectorAll('input')].map(n => n.valueAsNumber)
  const valid = l>0 && a>=0 && a<=l
  const ratio = valid ? a/l*100 : 0
  $('output').value = valid ? 'R = A / L × 100% = '+ratio.toFixed(2)+'%' : '请输入 L > 0 且 0 ≤ A ≤ L 的长度'
  $('form progress').value = ratio
}
form.onreset = () => { $('form progress').value = 0 }
form.onsubmit = e => e.preventDefault()

for (const section of sections.slice(3,6)) {
  const group = add($('#tasks'),'fieldset','')
  add(group,'legend',section.querySelector('h2').textContent)
  for (const step of ['确定口径','收集材料','复核来源','整理成果']) {
    const key = 'liumai.v1.'+section.id+step
    const label = add(group,'label','')
    const box = add(label,'input','')
    box.type = 'checkbox'
    label.append(step)
    function sync(read) {
      try {
        if (read) box.checked = localStorage.getItem(key)==='1'
        else localStorage.setItem(key,box.checked?'1':'0')
      } catch { $('#saved').textContent = '存储不可用，进度仅在本页有效。' }
    }
    sync(true)
    box.onchange = () => sync(false)
  }
}
