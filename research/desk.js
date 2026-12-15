'use strict'
const el = id => document.getElementById(id)
const key = 'liumai.desk.v2'
const stages = [
  ['提纲','采用山脉、水脉、村脉、文脉、商脉、精脉。引述母本保留原称“地脉”，区分原文与本次推论。'],
  ['文献综述','列出支持和反驳的材料、检索范围及全文核对情况。'],
  ['方法与数据','核对空间边界、统计期、分母、单位和缺失值。'],
  ['初稿','把理论、可复算结果和待检验假设分开。记录离线稿版本号。'],
  ['修改稿','按评议意见逐项写明改动、理由与证据。'],
  ['投稿准备','复查引文、图件授权、既有母本披露、作者贡献和目标期刊规范。']
].map(([title,question],i)=>({id:'paper-'+i,title,question}))

async function read(path) {
  const response = await fetch(path)
  if (!response.ok) throw Error(path)
  return response.json()
}

function start([chapters,catalog]) {
  const groups = [stages,chapters,catalog.references.map(ref=>({
    id:'ref-'+ref.id, title:ref.title, question:ref.status+' · '+(ref.note||'请查阅母本，记录原件与版本依据。'),
    url:ref.url||'../liuMai.html#'+ref.section, locator:ref.locator||'母本章节'
  }))]
  const entries = new Map(groups.flat().map(row=>[row.id,row]))
  let data, current, dirty=false
  function parse(raw) {
    const doc = JSON.parse(raw)
    if (doc?.schema!==2 || !Array.isArray(doc.versions) ||
        !doc.versions.every(v=>v && entries.has(v.id) && typeof v.note==='string' &&
          v.note.length<=20000 && Number.isInteger(v.state) && v.state>=0 && v.state<4 &&
          typeof v.time==='string' && Number.isFinite(Date.parse(v.time)))) throw Error('格式错误')
    return doc
  }
  const empty = {schema:2,versions:[]}
  let stored = localStorage.getItem(key)
  data = stored===null ? empty : parse(stored)
  function commit(doc) {
    try {
      if (localStorage.getItem(key)!==stored) throw Error('冲突')
      const raw = JSON.stringify(doc)
      localStorage.setItem(key,raw)
      stored=raw
      data=doc
      show()
      el('notice').textContent='已保存到此浏览器。'
    } catch {
      el('notice').textContent='未写入。请复制笔记，检查存储空间或其他标签页的更新后刷新。'
    }
  }
  function updateDirty(value) {
    dirty=value
    for (const id of ['kind','item','import']) el(id).disabled=value
    el('notice').textContent=value?'尚未保存，请保存或撤销后切换条目。':''
  }
  function fill(v) {
    el('note').value=v?.note||''
    el('state').selectedIndex=v?.state||0
  }
  function show() {
    const latest=new Map(data.versions.map(v=>[v.id,v]))
    groups.forEach((group,i)=>{
      el(['papers','books','sources'][i]).textContent=group.filter(r=>latest.get(r.id)?.state===3).length+' / '+group.length
    })
    current=entries.get(el('item').value)
    el('title').textContent=current.title
    el('question').textContent=current.question
    el('source').replaceChildren()
    if (current.url) {
      const link=document.createElement('a')
      link.href=current.url
      link.textContent=current.locator+' ↗'
      link.target='_blank'
      link.rel='noopener'
      el('source').append(link)
    }
    fill(latest.get(current.id))
    updateDirty(false)
    const rows=data.versions.filter(v=>v.id===current.id)
    el('history').textContent=rows.length?'':'暂无存档'
    rows.reverse().forEach((v,i)=>{
      const b=document.createElement('button')
      b.textContent='载入 v'+(rows.length-i)+' · '+new Date(v.time).toLocaleString('zh-CN')
      b.onclick=()=>{
        if (dirty) { el('notice').textContent='请先保存或撤销当前修改。'; return }
        fill(v)
        updateDirty(true)
      }
      el('history').append(b)
    })
  }
  function list() {
    el('item').replaceChildren()
    for (const row of groups[el('kind').selectedIndex]) {
      el('item').add(new Option(row.part?row.id+' '+row.part+' · '+row.title:row.title,row.id))
    }
    show()
  }
  el('kind').onchange=list
  el('item').onchange=show
  el('note').oninput=el('state').onchange=()=>updateDirty(true)
  window.onbeforeunload=e=>{if (dirty) {e.preventDefault();e.returnValue=''}}
  el('reset').onclick=show
  el('save').onclick=()=>commit({schema:2,versions:[...data.versions,{
    id:current.id,time:new Date().toISOString(),state:el('state').selectedIndex,note:el('note').value
  }]})
  el('export').onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    a.download='liumai-'+Date.now()+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  el('import').onclick=async()=>{
    try {
      const file=el('file').files[0]
      if (!file || file.size>12000000) throw Error('文件不可用')
      const next=parse(await file.text())
      if (!dirty && confirm('将用备份中的 '+next.versions.length+' 条记录替换所有本机版本，确定继续？')) commit(next)
    } catch { el('notice').textContent='请选择有效备份文件。现有记录未更改。' }
  }
  list()
  el('load').hidden=true
  el('board').hidden=false
}
Promise.all([read('chapters.json'),read('catalog.json')]).then(start).catch(()=>{
  el('load').textContent='工作台无法载入，请检查网络、本地存储权限或备份格式。原有记录未覆盖。'
})
