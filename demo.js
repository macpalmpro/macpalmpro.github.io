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
  window.mpCount?.('edit')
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
  window.mpCount?.('tap')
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
    window.mpCount?.('gesture')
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
const video=one('#movie'), cinema=one('#demo'), steps=all('[data-chapter]'), finale=one('#finale')
const movieURL=video.src, clips=['tap','rhythm','workflow']
let clip, hideTools
function chapter(i){
  mark(steps,i)
  one('#caption').textContent=steps[i].dataset.caption
}
function revealTools(){
  clearTimeout(hideTools)
  cinema.classList.remove('immersive')
  if(!video.paused)hideTools=setTimeout(()=>cinema.classList.add('immersive'),2200)
}
cinema.onpointermove=cinema.onpointerdown=cinema.onkeydown=revealTools
video.onpause=revealTools
function playFilm(index=0){
  finale.hidden=true
  const at=index*8.4
  // Hosts without byte-range support can't seek into the single movie.
  const full=!index||video.src===movieURL&&video.seekable.length&&video.seekable.end(0)>=at
  clip=full?null:index
  if(full){
    if(video.src!==movieURL)video.src=movieURL
    video.currentTime=at
  }else video.src='media/'+lang+'-'+clips[index]+'.mp4'
  chapter(index)
  video.play().catch(()=>{}) // Native controls remain available when autoplay is restricted.
}
steps.forEach((button,i)=>button.onclick=()=>playFilm(i))
video.ontimeupdate=()=>{
  const i=clip??Math.min(2,Math.floor(video.currentTime/8.4))
  if(steps[i].getAttribute('aria-pressed')!=='true')chapter(i)
}
video.onended=()=>{
  if(clip!==null&&clip+1<steps.length&&cinema.open)playFilm(clip+1)
  else {finale.hidden=false;if(clip===null)window.mpCount?.('film_end')}
}
video.onplaying=()=>window.mpCount?.('film')
video.onplay=()=>{finale.hidden=true;revealTools()}
one('#replay').onclick=()=>playFilm()

// Tap positions and timing are relative to the actual app screenshots.
const tour=[
  ['home',tr?'İki yeni yüzey':'Two new surfaces',
   tr?'Trackpad’in iki yanındaki metale birer kısayol ata.':'Give each metal palm rest beside your trackpad a shortcut.',[[39.5,42],[79,42,850]]],
  ['calibrate',tr?'Önce sol, sonra sağ':'Left first, then right',
   tr?'Kalibrasyonda her iki tarafa birer saniye arayla altışar kez vur.':'Calibrate with six taps on each side, one second apart.',[[90,76]]],
  ['library',tr?'14 hazır hareket':'14 presets',
   tr?'Bir başlangıç seç. Vuruş sayısını, tarafı ve eylemi sonradan değiştirebilirsin.':'Pick a starting point. Change the tap count, side or action at any time.',[[94,36]]],
  ['taps',tr?'İki sol vuruş':'Two left taps',
   tr?'Sol tarafa hızlıca iki kez vur. Örneğin bir önceki masaüstüne geç.':'Tap the left side twice in quick succession to switch desktops.',[[25,55],[25,55,320]]],
  ['order',tr?'Özel sıra':'Tap sequence',
   tr?'Önce sola, ardından sağa vur. Sırayı tersine çevirerek başka bir eylem ata.':'Tap left, then right. Reverse the order for a different action.',[[25,55],[75,55,440]]],
  ['rhythm',tr?'Kendi ritmin':'Your own rhythm',
   tr?'İki hızlı vuruş, kısa bir ara, bir vuruş daha. Aynı ritmi üç kez öğret.':'Tap twice, pause, then tap again. Repeat the same rhythm three times.',[[25,55],[25,55,250],[25,55,800]]],
  ['edge',tr?'Trackpad kenarı':'Trackpad edge',
   tr?'Camın kenarında tek parmağını yukarı kaydır ve kaldır. Bu özellik deneysel.':'Slide one finger up the edge of the glass and lift. This feature is experimental.',[[24.8,62]]],
  ['tap',tr?'Hareketi düzenle':'Edit a gesture',
   tr?'Bir eylem seç. Tüm uygulamalarda veya yalnızca istediğin uygulamada kullan.':'Choose an action for every app or just the one you select.',[[89,27]]],
  ['workflow-2',tr?'Tek hareket, iki uygulama':'One gesture, two apps',
   tr?'İki sağ vuruşla önce Notlar’ı, ardından Takvim’i aç.':'Two right taps open Notes, then Calendar.',[[15,74],[15,82,760]]]
]
const gallery=one('#gallery'), zoom=one('#magnify'), frame=one('.frame'), auto=one('#auto'), strip=one('#strip')
let photo=0, cycling=false, timer
const thumbs=tour.map(([file,title],i)=>{
  const button=node('button'), pic=new Image()
  pic.alt=title
  pic.loading='lazy'
  pic.src='images/'+lang+'-'+file+'.webp'
  button.append(pic)
  button.onclick=()=>show(i)
  strip.append(button)
  return button
})
function autoplay(on){
  clearTimeout(timer)
  cycling=on
  auto.setAttribute('aria-label',on?(tr?'Duraklat':'Pause'):(tr?'Slayt gösterisini oynat':'Play slideshow'))
  auto.classList.toggle('playing',on)
  if(on&&!document.hidden)timer=setTimeout(()=>show(photo+1),5800)
}
function enlarge(on){
  zoom.setAttribute('aria-pressed',String(on))
  frame.classList.toggle('enlarged',on)
  if(on){
    autoplay(false)
    const [x,y]=tour[photo][3][0]
    frame.scrollTo(frame.scrollWidth*x/100-frame.clientWidth/2,frame.scrollHeight*y/100-frame.clientHeight/2)
  }
}
function show(i){
  photo=(i+tour.length)%tour.length
  const [file,title,note,taps]=tour[photo]
  enlarge(false)
  const pic=one('#shot')
  pic.alt=title
  pic.onload=()=>{
    const markers=one('#markers')
    markers.replaceChildren()
    if(!motion.matches)pic.animate([{opacity:.4,scale:'.975'},{opacity:1,scale:'1'}],{duration:320})
    for(const [x,y,delay=0] of taps){
      const dot=node('i')
      dot.style.cssText='left:'+x+'%;top:'+y+'%;animation-delay:'+(delay+420)+'ms'
      if(file==='edge')dot.className='swiping'
      markers.append(dot)
    }
  }
  pic.src=thumbs[photo].firstChild.src
  one('#shotTitle').textContent=title
  one('#shotNote').textContent=note
  mark(thumbs,photo)
  const active=thumbs[photo]
  strip.scrollTo({left:active.offsetLeft+(active.clientWidth-strip.clientWidth)/2,behavior:motion.matches?'instant':'smooth'})
  autoplay(cycling)
}
one('#prev').onclick=()=>show(photo-1)
one('#next').onclick=()=>show(photo+1)
auto.onclick=()=>{enlarge(false);autoplay(!cycling)}
zoom.onclick=()=>enlarge(!frame.classList.contains('enlarged'))
gallery.onkeydown=e=>{
  if(e.key==='ArrowLeft')show(photo-1)
  if(e.key==='ArrowRight')show(photo+1)
}
let swipe
frame.ontouchstart=e=>{swipe=e.touches[0]}
frame.ontouchend=e=>{
  if(!swipe||frame.classList.contains('enlarged'))return
  const dx=e.changedTouches[0].clientX-swipe.clientX
  if(Math.abs(dx)>45&&Math.abs(e.changedTouches[0].clientY-swipe.clientY)<35)show(photo-Math.sign(dx))
  swipe=null
}
document.addEventListener('visibilitychange',()=>autoplay(cycling))
const plans=one('#download'), parcel=one('#parcel'), files=one('.files'), browserPane=one('.browser')
const topics=all('#guide article'), reading=topics.map(el=>el.id)
const overlays=['demo','gallery','download','premium']
let current='', basePage='intro', launchTimer, flight
function stopLaunch(){
  clearTimeout(launchTimer)
  flight?.cancel()
  parcel.hidden=true
  files.classList.remove('receiving')
}
function compare(premium){
  one('#compare').hidden=premium
  one('#premium').hidden=!premium
  plans.setAttribute('aria-labelledby',premium?'buyTitle':'planTitle')
  if(!plans.open)plans.showModal()
  else plans.querySelector('.dismiss').focus({preventScroll:true})
  plans.scrollTop=0
  window.mpCount?.(premium?'premium':'compare')
}
// This animation uses only the site icon. The ZIP belongs to the Free link alone.
function launch(from){
  if(motion.matches){compare(false);return}
  const dest=files.getBoundingClientRect(), source=from?.getBoundingClientRect()
  const x=source&&from!==files?source.left+source.width/2:innerWidth/2
  const y=source&&from!==files?source.top+source.height/2:innerHeight*.4
  const dx=dest.left+dest.width/2, dy=dest.top+dest.height/2
  const at=(x,y,k)=>'translate('+x+'px,'+y+'px) translate(-50%,-50%) scale('+k+')'
  parcel.hidden=false
  flight=parcel.animate([
    {transform:at(x,y,.32),opacity:0},
    {transform:at(x+(dx-x)*.26,Math.max(56,y-75),1.06),opacity:1,offset:.26},
    {transform:at(x+(dx-x)*.75,y+(dy-y)*.32,.92),opacity:1,offset:.63},
    {transform:at(dx,dy,.23),opacity:.7}
  ],{duration:690,easing:'cubic-bezier(.25,.63,.57,.99)',fill:'forwards'})
  files.classList.add('receiving')
  launchTimer=setTimeout(()=>{stopLaunch();compare(false)},1450)
}
function pane(page){
  const trying=page==='try', article=page==='guide'?'setup':page
  const area=trying?'intro':reading.includes(article)?'guide':page
  clear()
  resetScene()
  if(!trying)ctx?.suspend()
  stage.classList.toggle('zoomed',trying)
  demo.inert=!trying
  desktop.inert=trying
  glass.inert=false
  glass.classList.remove('asleep')
  all('.page').forEach(el=>el.hidden=el.id!==area)
  topics.forEach(el=>el.hidden=el.id!==article)
  for(const link of all('#guide aside a')){
    if(link.hash==='#'+article){
      link.setAttribute('aria-current','page')
      link.parentNode.scrollLeft=link.offsetLeft-12
    }else link.removeAttribute('aria-current')
  }
  all('.dock-item').forEach(el=>{
    if(el.dataset.open===area)el.setAttribute('aria-current','page')
    else el.removeAttribute('aria-current')
  })
  browserPane.scrollTop=0
  if(trying){
    pads[0].focus({preventScroll:true})
    window.mpCount?.('demo')
  }else if(area==='guide')window.mpCount?.('guide')
}
function route(page,from){
  const overlay=overlays.includes(page)
  const parent=overlay?history.state?.underlay||'intro':page
  const next=['intro','try','guide','faq',...reading].includes(parent)?parent:'intro'
  if(!overlay)page=next
  const switching=plans.open
  if(editor.open)editor.close()
  stopLaunch()
  if(page!=='gallery'){autoplay(false);gallery.close()}
  if(page!=='demo'){video.pause();cinema.close()}
  if(page!=='download'&&page!=='premium')plans.close()
  if(!current||basePage!==next||(!overlay&&!overlays.includes(current)))pane(next)
  current=page
  basePage=next
  if(page==='demo'){
    cinema.showModal()
    playFilm()
  }else if(page==='gallery'){
    gallery.showModal()
    cycling=!motion.matches&&!from?.dataset.photo
    show(Math.max(0,tour.findIndex(([key])=>key===from?.dataset.photo)))
  }else if(page==='premium')compare(true)
  else if(page==='download'){
    if(switching)compare(false)
    else launch(from)
  }
}
function navigate(page,from,replaceEntry=false){
  if(current==='download'&&page==='download')return
  const over=overlays.includes(page), wasOverlay=overlays.includes(current)
  const state=over?{underlay:basePage,stacked:!wasOverlay||history.state?.stacked}:null
  if(current!==page){
    const replace=replaceEntry||wasOverlay||page==='intro'&&current==='try'
    history[replace?'replaceState':'pushState'](state,'','#'+page)
  }
  route(page,from)
}
function dismiss(){
  if(history.state?.stacked)history.back()
  else navigate(basePage)
}
for(const modal of [gallery,plans,cinema]){
  modal.querySelector('.dismiss').onclick=dismiss
  modal.oncancel=e=>{e.preventDefault();dismiss()}
  modal.onclick=e=>{
    if(e.target!==modal)return
    const box=modal.getBoundingClientRect()
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dismiss()
  }
}
one('#toPlans').onclick=one('#returnPlans').onclick=()=>navigate('download')
window.addEventListener('popstate',()=>route(location.hash.slice(1)))
all('[data-open]').forEach(b=>b.onclick=()=>navigate(b.dataset.open,b))
all('[data-photo]').forEach(b=>b.onclick=()=>navigate('gallery',b))
all('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();navigate(a.hash.slice(1),a)}
}))
one('#grow').onclick=()=>glass.classList.toggle('large')
function minimize(){
  glass.classList.add('asleep')
  glass.inert=true
  one('#reopen').focus({preventScroll:true})
}
one('#hide').onclick=minimize
one('#quit').onclick=()=>{navigate('intro');minimize()}
function turn(direction){
  const pages=['intro',...reading,'faq']
  const i=pages.indexOf(current==='guide'?'setup':current)
  navigate(pages[(i+direction+pages.length)%pages.length])
}
one('#back').onclick=()=>turn(-1)
one('#forward').onclick=()=>turn(1)

// Ignore horizontal trackpad movement, pinch, and ordinary scroll inside a document.
let distance=0,lastWheel=0,startTouch
function cameraAllowed(){
  return (current==='intro'||current==='try')&&!glass.inert&&!editor.open
}
function moveCamera(dy){
  if(!cameraAllowed())return
  if(current==='intro'&&dy>0){
    if(browserPane.scrollTop+browserPane.clientHeight<browserPane.scrollHeight-2)return
    navigate('try',null,true)
  }else if(current==='try'&&dy<0)navigate('intro',null,true)
}
stage.addEventListener('wheel',e=>{
  if(!cameraAllowed()||e.ctrlKey||e.shiftKey||Math.abs(e.deltaY)<=Math.abs(e.deltaX))return
  const now=performance.now()
  if(now-lastWheel>170||distance*e.deltaY<0)distance=0
  lastWheel=now
  distance+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
  if(Math.abs(distance)>=32){moveCamera(distance);distance=0}
},{passive:true})
stage.addEventListener('touchstart',e=>{
  startTouch=e.touches.length===1&&cameraAllowed()?e.touches[0]:null
},{passive:true})
stage.addEventListener('touchend',e=>{
  if(!startTouch)return
  const touch=e.changedTouches[0],dy=startTouch.clientY-touch.clientY
  if(Math.abs(dy)>50&&Math.abs(dy)>Math.abs(startTouch.clientX-touch.clientX))moveCamera(dy)
  startTouch=null
},{passive:true})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&current==='download'&&!plans.open)dismiss()
  if(e.key==='PageDown')moveCamera(innerHeight)
  if(e.key==='PageUp')moveCamera(-innerHeight)
})
one('#share').onclick=async()=>{
  const text=location.href
  try{
    await navigator.clipboard.writeText(text)
    one('#toast').textContent=tr?'Bağlantı kopyalandı':'Link copied'
  }catch{one('#toast').textContent=text}
  clearTimeout(notice)
  notice=setTimeout(()=>{one('#toast').textContent=''},2600)
}
route(location.hash.slice(1))
