'use strict'
const one = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const lang = document.documentElement.lang
const tr = lang === 'tr'
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const actions = [
  [[tr?'Sol masaüstü':'Previous desktop','⌃ ←'],[tr?'Sağ masaüstü':'Next desktop','⌃ →']],
  [[tr?'Önceki parça':'Previous track','◀◀'],[tr?'Sonraki parça':'Next track','▶▶']],
  [[tr?'Notlar’ı aç':'Open Notes',tr?'Notlar':'Notes'],[tr?'Günümü planla':'Plan my day',tr?'Notlar → Takvim':'Notes → Calendar']]
]
const stage=one('#stage'), desktop=one('#desktop'), glass=one('.glass'), demo=one('#try')
const hud=one('#hud'), result=one('.result'), spaces=one('.spaces'), hint=one('.prompt strong')
const pads=all('.tap'), binds=all('.binding'), sound=one('#sound'), editor=one('#editor')
const choose=one('#choice'), pattern=one('#pattern')
const side=tr?['Sol','Sağ']:['Left','Right']
const effects=actions.flat()
const preset=i=>({seq:[i,i],action:i})
const rules=[preset(0),preset(1)]
let editing,draft,progress=[],timeout,ctx,space=1,track=0,notice
const spaceName=()=> (tr?'Masaüstü ':'Desktop ')+(space+1)
const node=(tag,text='')=>{
  const el=document.createElement(tag)
  el.textContent=text
  return el
}
function mark(group,index){
  group.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
}
const clock=new Intl.DateTimeFormat(tr?'tr-TR':'en-GB',{hour:'2-digit',minute:'2-digit'})
function refreshClock(){one('time').textContent=clock.format(new Date())}
refreshClock()
setInterval(refreshClock,15000)

// The hinge is the common edge of the scaled desktop and the palm-rest photograph.
function layout(){
  const w=stage.clientWidth,h=stage.clientHeight
  const stacked=w<880||w<h*1.42
  stage.classList.toggle('stacked',stacked)
  const lid=Math.min(w*(stacked ? .81 : .61),(h-(stacked?249:144))/1.16,930)
  const top=stacked?Math.max(78,(h-1.13*lid-110)*.5):Math.max(24,(h-1.13*lid-90)*.5)
  const vars={lid:lid+'px',top:top+'px',sx:lid/w,sy:lid*.6/h,ratio:h/(w*.6),vh:w*.6+'px'}
  for(const [key,val] of Object.entries(vars))stage.style.setProperty('--'+key,val)
}
layout()
new ResizeObserver(layout).observe(stage)
function backdrop(i){
  const bg=node('div')
  bg.className='space'
  bg.dataset.desk=i
  return bg
}
function resetScene(){
  space=1
  result.replaceChildren()
  spaces.replaceChildren(backdrop(space))
  stage.classList.remove('changed')
}
function showSpace(direction){
  const before=spaces.lastElementChild
  space=(space+direction+3)%3
  const after=backdrop(space)
  const win=space===1?glass:result
  spaces.replaceChildren(before,after)
  stage.classList.toggle('changed',space!==1)
  if(space!==1){
    const preview=node('img')
    preview.src='images/'+lang+(space===0?'-presets.webp':'-workflow-2.webp')
    preview.alt=''
    result.append(preview)
  }
  if(!motion.matches){
    const opts={duration:590,easing:'cubic-bezier(.23,.86,.2,1)'}
    before.animate([{translate:'0'},{translate:-direction*100+'%'}],opts)
    after.animate([{translate:direction*100+'%'},{translate:'0'}],opts)
    win.animate([{translate:direction*100+'%'},{translate:'0'}],opts)
  }
}
function run(index){
  result.replaceChildren()
  if(index<2){
    showSpace(index===0?-1:1)
    return spaceName()
  }
  stage.classList.add('changed')
  if(index<4){
    track=(track+(index===2?2:1))%3
    const record=node('div'),title=node('b',['Afterglow','Daybreak','Drift'][track])
    title.append(node('small',tr?'Müzik · Parça '+(track+1):'Music · Track '+(track+1)))
    record.className='record'
    record.append(node('i'),title)
    result.append(record)
  }else{
    const window=node('div'),notes=node('article')
    window.className='workspace'
    notes.append(node('h3',tr?'Notlar':'Notes'),node('p',tr?'Günün planı':'Today’s plan'),node('p','☑  MacPalm Pro'),node('p',tr?'○  Tasarım':'○  Design'))
    window.append(notes)
    if(index===5){
      const cal=node('article')
      cal.className='calendar'
      cal.append(node('h3',tr?'Takvim':'Calendar'),node('b',new Date().getDate()))
      window.append(cal)
    }
    result.append(window)
  }
  return effects[index][1]
}
function order(seq){
  return seq.every(n=>n===seq[0])?seq.length+' × '+side[seq[0]]:seq.map(i=>side[i]).join(' → ')
}
function refreshRules(){
  rules.forEach(({seq,action},i)=>{
    const label=order(seq),title=effects[action][0]
    binds[i].querySelector('span').textContent=seq.every(n=>n===i)?label:side[i]+' · '+seq.length+(tr?' vuruş':' taps')
    binds[i].querySelector('strong').textContent=title
    binds[i].setAttribute('aria-label',(tr?'Düzenle, ':'Edit, ')+label+', '+title)
    binds[i].title=label
    pads[i].setAttribute('aria-label',side[i]+', '+label+', '+title)
  })
  hint.textContent=rules.every((r,i)=>r.seq.length===2&&r.seq.every(n=>n===i))?
    (tr?'Ekrandaki mor ya da turkuaz ışığa iki kez dokun.':'Double-tap the purple or turquoise glow on screen.'):
    order(rules[editing??0].seq)
}
effects.forEach(([name],i)=>choose.add(new Option(name,i)))
function renderPattern(){
  one('#count').textContent=draft.length
  one('#less').disabled=draft.length===1
  one('#more').disabled=draft.length===8
  pattern.replaceChildren(...draft.map((s,k)=>{
    const b=node('button',side[s])
    b.type='button'
    b.classList.toggle('blue',s===1)
    b.disabled=k===0
    b.setAttribute('aria-label',(k+1)+'. '+side[s])
    b.onclick=()=>{draft[k]=1-s;renderPattern();pattern.children[k].focus()}
    return b
  }))
}
function edit(i){
  clear()
  editing=i
  draft=rules[i].seq.slice()
  choose.selectedIndex=rules[i].action
  renderPattern()
  editor.showModal()
}
binds.forEach((b,i)=>b.onclick=()=>edit(i))
one('#less').onclick=()=>{if(draft.length>1)draft.pop();renderPattern()}
one('#more').onclick=()=>{if(draft.length<8)draft.push(editing);renderPattern()}
one('#cancel').onclick=()=>editor.close()
one('#reset').onclick=()=>{draft=preset(editing).seq;choose.selectedIndex=editing;renderPattern()}
editor.querySelector('form').onsubmit=event=>{
  event.preventDefault()
  rules[editing]={seq:draft.slice(),action:choose.selectedIndex}
  refreshRules()
  editor.close()
  display(tr?'Hazır':'Ready',order(draft),2300)
  pads[editing].focus({preventScroll:true})
}
function clear(){
  clearTimeout(timeout)
  progress=[]
  hud.classList.remove('show')
}
function display(title,sub,ms){
  clearTimeout(timeout)
  hud.replaceChildren(document.createTextNode(title),node('small',sub))
  hud.classList.add('show')
  timeout=setTimeout(clear,ms)
}
function note(i){
  if(!ctx||sound.getAttribute('aria-pressed')!=='true')return
  if(ctx.state==='suspended')ctx.resume()
  const tone=ctx.createOscillator(),vol=ctx.createGain(),t=ctx.currentTime
  tone.frequency.setValueAtTime(i?536:380,t)
  tone.frequency.exponentialRampToValueAtTime(i?320:205,t+.045)
  vol.gain.setValueAtTime(.12,t)
  vol.gain.exponentialRampToValueAtTime(.0001,t+.19)
  tone.connect(vol).connect(ctx.destination)
  tone.start(t);tone.stop(t+.21)
}
const Audio=window.AudioContext||window.webkitAudioContext
sound.hidden=!Audio
sound.onclick=()=>{
  ctx??=new Audio()
  const active=sound.getAttribute('aria-pressed')!=='true'
  sound.setAttribute('aria-pressed',String(active))
  if(active)note(0)
  else ctx.suspend()
}
function tap(i){
  if(demo.inert||editor.open)return
  note(i)
  if(!motion.matches){
    const ring=pads[i].querySelector('i')
    ring.getAnimations().forEach(a=>a.cancel())
    ring.animate([{transform:'scale(.58)'},{transform:'scale(1.65)'},{transform:'scale(1)'}],{duration:470,easing:'ease-out'})
  }
  if(progress.length&&rules[progress[0]].seq[progress.length]!==i)progress=[]
  progress.push(i)
  const {seq,action}=rules[progress[0]]
  if(progress.length===seq.length){
    progress=[]
    display(effects[action][0],run(action),2300)
  }else{
    const next=seq[progress.length]
    display(next===i?(tr?'Bir kez daha':'Tap again'):(tr?'Şimdi '+side[next]:side[next]+' next'),progress.length+' / '+seq.length,1300)
  }
}
pads.forEach((b,i)=>b.onclick=()=>tap(i))
document.addEventListener('keydown',e=>{
  if(editor.open||demo.inert||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
  if(e.key==='Escape')navigate('intro')
  const i=['f','j'].indexOf(e.key.toLowerCase())
  if(i!==-1){e.preventDefault();tap(i)}
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clear();video.pause();ctx?.suspend()}
})
refreshRules()
resetScene()
const video=one('#movie'), steps=all('.steps button'), big=one('#bigPlay')
const clips=['tap','rhythm','workflow']
let touring=true
function playAt(i){
  // Standalone clips also work on connections without HTTP byte ranges.
  touring=i===undefined
  const file='media/'+lang+'-'+(touring?'tour':clips[i])+'.mp4'
  if(video.getAttribute('src')!==file){
    video.poster='media/'+lang+'-'+clips[i??0]+'.jpg'
    video.src=file
  }else video.currentTime=0
  mark(steps,i??0)
  video.play().catch(()=>{if(video.paused) big.hidden=false})
}
steps.forEach((s,i)=>s.onclick=()=>playAt(i))
video.addEventListener('timeupdate',()=>{if(touring)mark(steps,Math.min(2,Math.floor(video.currentTime/8.4)))})
video.onplay=()=>{big.hidden=true}
video.onpause=()=>{big.hidden=false}
video.onended=()=>{big.hidden=false}
big.onclick=()=>video.play().catch(()=>{big.hidden=false})
one('#watch').onclick=()=>playAt()
const prints=[['presets','14 presets','14 hazır hareket'],['taps','Tap guide','Vuruş rehberi'],['order','Tap sequence','Vuruş sırası'],['rhythm','Rhythm practice','Ritim provası'],['tap','Edit a gesture','Hareketi düzenle'],['workflow-2','Two-step workflow','İki adımlı iş akışı']]
const gallery = one('#gallery')
let photo=0
function show(i){
  photo = (i+prints.length)%prints.length
  const row = prints[photo]
  one('#shot').src='images/'+lang+'-'+row[0]+'.webp'
  one('#shot').alt=row[tr?2:1]
  one('#shotTitle').textContent=one('#shot').alt+' · '+(photo+1)+' / '+prints.length
}
one('[data-photo]').onclick=()=>{video.pause();show(0);gallery.showModal()}
one('#prev').onclick=()=>show(photo-1)
one('#next').onclick=()=>show(photo+1)
one('#close').onclick=()=>gallery.close()
gallery.onkeydown=e=>{if(e.key==='ArrowLeft')show(photo-1);if(e.key==='ArrowRight')show(photo+1)}
gallery.addEventListener('click',e=>{
  const r=gallery.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) gallery.close()
})
const pages=['intro','try','demo','faq','download']
let current='intro'
function showPage(page){
  if(!pages.includes(page))page='intro'
  current=page
  const trying=page==='try', pane=trying?'intro':page==='download'?'faq':page
  clear()
  resetScene()
  if(!trying)ctx?.suspend()
  if(pane!=='demo')video.pause()
  stage.classList.toggle('zoomed',trying)
  demo.inert=!trying
  desktop.inert=trying
  glass.inert=false
  glass.classList.remove('asleep')
  all('.page').forEach(el=>el.hidden=el.id!==pane)
  all('.dock-item').forEach(el=>{
    if(el.dataset.open===page)el.setAttribute('aria-current','page')
    else el.removeAttribute('aria-current')
  })
  one('.browser').scrollTop=0
  if(page==='faq'&&innerWidth<800)one('.browser').scrollTop=one('.faqitems').offsetTop-one('#faq').offsetTop
  if(trying)pads[0].focus({preventScroll:true})
}
function navigate(page){
  if(location.hash==='#'+page)showPage(page)
  else location.hash=page
}
window.addEventListener('hashchange',()=>showPage(location.hash.slice(1)))
all('[data-open]').forEach(b=>b.onclick=()=>navigate(b.dataset.open))
all('.macbar a[href^="#"], .story-actions a').forEach(a=>a.addEventListener('click',e=>{
  if(!e.metaKey&&!e.ctrlKey){e.preventDefault();navigate(a.hash.slice(1))}
}))
one('[data-guide]').onclick=()=>{location.href=tr?'guide-tr.html':'guide.html'}
one('[data-gallery]').onclick=()=>{video.pause();show(0);gallery.showModal()}
one('#grow').onclick=()=>glass.classList.toggle('large')
function minimize(){
  glass.classList.add('asleep')
  glass.inert=true
  video.pause()
  one('#reopen').focus({preventScroll:true})
}
one('#hide').onclick=minimize
one('#quit').onclick=()=>{showPage('intro');minimize()}
one('#back').onclick=()=>navigate(pages[(pages.indexOf(current)+pages.length-1)%pages.length])
one('#forward').onclick=()=>navigate(pages[(pages.indexOf(current)+1)%pages.length])
one('#share').onclick=async()=>{
  const text=location.href
  try{
    await navigator.clipboard.writeText(text)
    one('#toast').textContent=tr?'Bağlantı kopyalandı':'Link copied'
  }catch{one('#toast').textContent=text}
  clearTimeout(notice)
  notice=setTimeout(()=>{one('#toast').textContent=''},2600)
}
showPage(location.hash.slice(1))
