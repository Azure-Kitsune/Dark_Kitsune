'use strict'
const $=s=>document.querySelector(s), T=THREE, scene=new T.Scene()
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
renderer.setClearColor(0x0b142d)
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,150)
camera.position.set(0,44,39)
camera.lookAt(0,0,0)
function resize(){
  const h=Math.max(27,36*innerHeight/innerWidth),w=h*innerWidth/innerHeight
  Object.assign(camera,{left:-w/2,right:w/2,top:h*.56,bottom:-h*.44})
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight)
}
onresize=resize
resize()
scene.add(new T.HemisphereLight(0xffeeff,0x968ccc,1.65))
const moon=new T.DirectionalLight(0xffebdd,2)
moon.position.set(-6,12,4)
scene.add(moon)
const box=new T.BoxGeometry(),ball=new T.DodecahedronGeometry(.5),cone=new T.ConeGeometry(.5,1,6)
const ring=new T.TorusGeometry(1,.045,5,32),disk=new T.CircleGeometry(.5,24)
const mats={}
function group(parent,x,y,z){
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}
function mesh(parent,geo,color,x,y,z,w,h=w,d=w){
  const lit=color.startsWith('#')
  const mat=mats[color]??=new (lit?T.MeshLambertMaterial:T.MeshBasicMaterial)({color:lit?color:'#'+color})
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z)
  m.scale.set(w,h,d)
  parent.add(m)
  return m
}
function flat(g,geo,c,x,y,z,r){
  const m=mesh(g,geo,c,x,y,z,r)
  m.rotation.x=-Math.PI/2
  return m
}
const rand=(a,b)=>a+Math.random()*(b-a)
for(let i=0;i<180;i++) mesh(scene,box,i%5?'182749':'293d67',rand(-34,34),-2,rand(-22,22),rand(.1,1.3),.025,.055)
mesh(scene,box,'#212245',0,-1,0,30,1.8,17)
mesh(scene,box,'#255255',0,-.24,0,30,.48,17)
for(let i=0;i<150;i++){
  mesh(scene,ball,i%2?'#30615c':'#23494f',rand(-14.5,14.5),0,rand(-8,8),rand(.25,1),.018,rand(.2,.6))
}
for(const r of [1.75,1.9]) flat(scene,ring,'#356769',0,.021,0,r)
function tree(x,z){
  const g=group(scene,x,0,z)
  mesh(g,box,'#412844',0,1,0,.42,2,.42)
  for(let j=-1;j<=1;j++) mesh(g,ball,j===0?'#ff83ac':j<0?'#c74480':'#e55a91',j*.85,2.5-Math.abs(j)*.6,j*.32,2.2,1.65,2)
}
function lantern(x,z){
  const g=group(scene,x,0,z)
  mesh(g,box,'#342447',0,.4,0,.35,.8,.35)
  mesh(g,box,'ffca75',0,.95,0,.48,.55,.48)
  mesh(g,cone,'#302342',0,1.42,0,1,.48,1)
}
const grove=group(scene,0,0,0)
const firstDecoration=scene.children.length
for(const s of [-1,1]){
  for(const z of [-8,-3,3,8]) tree(15.5*s,z)
  for(const x of [5,9,13]) tree(x*s,-9.4)
  for(const z of [-6,0,6]) lantern(14.7*s,z)
  for(const x of [4,11]) lantern(x*s,8.4)
  mesh(scene,box,'#df4353',s*1.9,1.55,-8.6,.38,3.1,.38)
  lantern(s*2.7,-8.2)
}
mesh(scene,box,'#ef5354',0,2.25,-8.6,5,.22,.22)
mesh(scene,box,'#ef5354',0,3,-8.6,5.8,.42,.55)
mesh(scene,box,'#291f39',0,3.35,-8.6,6.4,.3,.8)
grove.add(...scene.children.slice(firstDecoration))
const castle=group(scene,0,0,0), desert=group(scene,0,0,0), cavern=group(scene,0,0,0)
const landmarks={'Royal Castle':castle,'Sun Pyramids':desert,'Crystal Cave':cavern}
const pyramid=new T.ConeGeometry(.71,1,4)
const gem=new T.OctahedronGeometry(.5)
// Keep the landmarks beyond the race boundaries.
mesh(castle,box,'#535577',0,.25,-10,31,2.8,1)
for(let x=-15;x<=15;x++) mesh(castle,box,'#8284ad',x,1.9,-10,.6,.55,1)
mesh(castle,box,'#30223f',0,1,-9.4,3,2.5,.25)
for(let x=-1;x<=1;x+=.5) mesh(castle,box,'#be8846',x,1,-9.2,.09,2.4,.1)
function tower(x,z,h){
  const g=group(castle,x,0,z)
  mesh(g,box,'#8582a4',0,(h-2)/2,0,2,h+2,2)
  mesh(g,box,'#c5bcd2',0,h,0,2.4,.42,2.4)
  mesh(g,cone,'#5840a0',0,h+1.2,0,3.6,2.4,3.6)
  mesh(g,box,'ffd685',0,h+2.6,0,.08,1.2,.08)
  mesh(g,box,'#fb3868',.56,h+3,0,1.1,.55,.09)
  for(const dx of [-.45,.45]) mesh(g,box,'ffdf86',dx,h-.9,1.01,.25,.7,.08)
}
for(const sign of [-1,1]){
  tower(sign*2.5,-9.8,4)
  tower(sign*10,-10,3)
  mesh(castle,box,'#535577',sign*16,-.5,0,1,3,20)
  for(const z of [-9,-2,6]) tower(sign*16,z,2.6)
  for(const [x,z,size] of [[6,-12,7],[13,-11,5],[17,-2,4],[17,6,4]]){
    const g=group(desert,sign*x,0,z)
    mesh(g,pyramid,'#d78741',0,size*.28,0,size,size*.75,size).rotation.y=Math.PI/4
    mesh(g,pyramid,'ffdf73',0,size*.59,0,size*.21,size*.16,size*.21).rotation.y=Math.PI/4
  }
  for(const z of [-8,-4,1,5,8]){
    mesh(desert,box,'#ab5c35',sign*15.6,0,z,.85,3,.85)
    mesh(desert,box,'#ffcc69',sign*15.6,1.55,z,1.1,.3,1.1)
  }
}
for(const x of [-15,-10,-5,0,5,10,15]){
  const z=Math.abs(x)===15?[-10,-5,0,5,9]:[-10]
  for(const depth of z){
    const g=group(cavern,x===15?16:x===-15?-16:x,0,depth)
    mesh(g,ball,'#453576',0,-.5,0,4,3,2.8)
    for(const j of [-1,0,1]){
      mesh(g,gem,j===0?'#62faff':j<0?'#ae75ff':'#488dff',j,1.3,0,1.6,j?3.5:5,1.6).rotation.z=-j*.45
    }
  }
}
// Only recolor scenery materials. Fruit and player colors stay consistent.
const themes={
  'Royal Castle':['201638','3a285b','75467e','393456','515377','606388','484963','b69c78','c2b4dc','755bb8','9173bc','ffe497'],
  'Sun Pyramids':['522838','913e37','ce6c34','743f30','aa6941','b77948','965636','edbb6d','ffdf73','d78741','ab5c35','ffdf73'],
  'Crystal Cave':['100e30','271952','41317b','26194c','353462','433d76','292953','719fc9','62faff','ae75ff','488dff','62faff'],
  'Moonlit Grove':['0b142d','182749','293d67','212245','255255','30615c','23494f','356769','ff83ac','c74480','e55a91','ffca75'],
  'Frost Lake':['102745','214365','376385','234161','477792','50829c','406780','86c7d4','e0fbff','76b5e2','abdff7','81ffff'],
  'Ember Vale':['351426','612437','983c30','391e2a','6a3932','754335','562c32','b06936','ffca5a','f26431','ff9635','ff9345'],
  'Jade Forest':['082a29','12423a','1d5847','12342c','25523a','316445','214a35','529469','abed70','308463','65c976','d5ff79']
}
const surfaces=['182749','293d67','#212245','#255255','#30615c','#23494f','#356769','#ff83ac','#c74480','#e55a91','ffca75']
function setScenery(name){
  const active=landmarks[name]||grove
  for(const decor of [grove,castle,desert,cavern]) decor.visible=decor===active
  const palette=themes[name]
  renderer.setClearColor('#'+palette[0])
  surfaces.forEach((key,i)=>mats[key].color.set('#'+palette[i+1]))
  for(const button of $('#scenery').children)button.setAttribute('aria-pressed',button.textContent===name)
  try{sessionStorage.setItem('kitsune-background',name)}catch{}
}
for(const [name,palette] of Object.entries(themes)){
  const button=document.createElement('button')
  button.textContent=name
  if(landmarks[name]) button.dataset.landmark=name
  button.style.cssText='--sky:#'+palette[0]+';--field:#'+palette[4]+';--leaf:#'+palette[8]
  button.onclick=()=>setScenery(name)
  $('#scenery').append(button)
}
let savedTheme
try{savedTheme=sessionStorage.getItem('kitsune-background')}catch{}
setScenery(Object.hasOwn(themes,savedTheme)?savedTheme:'Moonlit Grove')
$('#preview').onclick=()=>{
  const preview=$('#choices').classList.toggle('preview')
  $('#preview').textContent=preview?'Back to menu':'Preview arena'
}
const names=['Ember','Frost'],colors=['ff9251','64e4ff']
const coats={
  Fox:['#e46a27','#fff1cd','#39212a'],
  Kitsune:['#fff6ef','#ffa4b1','#af2545'],
  Mare:['#985335','#f4d4a5','#301e26'],
  Wolf:['#6d8198','#dce7ed','#283444'],
  Panther:['#292941','#595275','#171427'],
  Tiger:['#f59532','#fff2d4','#30202a'],
  Rabbit:['#efe6d9','#ffafbe','#ae887b'],
  Panda:['#faf6ee','#f5eee0','#242639']
}
const oval=new T.SphereGeometry(.5,14,10)
function animal(parent,kind){
  const [fur,light,dark]=coats[kind]
  const root=group(parent,0,0,0), legs=[],tails=[]
  const mare=kind==='Mare', bunny=kind==='Rabbit', panda=kind==='Panda'
  const cat=kind==='Tiger'||kind==='Panther'
  const hip=mare?.91:.63, height=mare?1.55:1.06
  const part=(color,x,y,z,w,h,d)=>mesh(root,oval,color,x,y,z,w,h,d)
  part(fur,0,hip,-.1,panda?1.1:.88,.84,1.54)
  part(light,0,hip,.42,.7,.73,.56)
  if(mare){
    part(fur,0,1.25,.47,.62,1.12,.64).rotation.x=.38
    part(dark,0,1.42,.24,.35,1.08,.42).rotation.x=.38
  }
  const head=group(root,0,height,.63)
  const face=(color,x,y,z,w,h,d)=>mesh(head,oval,color,x,y,z,w,h,d)
  face(fur,0,0,0,mare?.64:1.02,.9,.89)
  face(light,0,-.15,.38,cat?.58:.5,.38,mare?.86:.46)
  face(dark,0,-.09,mare?.77:.59,.2,.14,.12)
  for(const s of [-1,1]){
    const x=s*(mare?.21:.32)
    const ear=bunny?1.07:mare?.42:.58
    const shape=bunny||panda||cat?oval:cone
    for(const inner of [false,true]){
      mesh(head,shape,inner?light:panda?dark:fur,x,.31+ear*.31,inner?.095:0,
        inner?.17:.33,ear*(inner?.69:1),inner?.11:.29).rotation.z=-s*.24
    }
    if(panda)face(dark,x*.78,.07,.355,.37,.4,.14).rotation.z=s*.5
    face(kind==='Panther'?'b8ff86':'#161427',x*.8,.075,.405,.14,.18,.1)
    face('ffffff',x*.8-.02,.11,.452,.047,.047,.03)
    if(kind==='Kitsune'||kind==='Tiger'){
      face(dark,x,.005,.36,.28,.065,.12).rotation.z=s*.45
      face(dark,x*.47,.31,.29,.065,.28,.14).rotation.z=s*.32
    }
    if(kind==='Tiger')for(const z of [-.48,-.16,.16])
      part(dark,s*.28,.88,z,.37,.2,.095).rotation.z=-s*.7
    for(const z of [-.49,.34]){
      const leg=group(root,s*.28,hip,z)
      legs.push({leg,phase:s*Math.sign(z)})
      mesh(leg,oval,panda?dark:fur,0,-hip*.35,0,mare?.23:.32,hip*.88,.34)
      mesh(leg,oval,mare||panda?dark:light,0,.13-hip,.05,.27,.27,.36)
    }
  }
  const count=kind==='Kitsune'?9:1
  for(let i=0;i<count;i++){
    const tail=group(root,0,hip,-.62)
    tail.rotation.y=(i-(count-1)/2)*.3
    const rise=mare?-.63:bunny?.48:count>1?.27+i%2*.49:.42
    const width=cat?.17:count>1?.34:.49
    const length=bunny||panda?.5:1.23
    mesh(tail,oval,mare?dark:fur,0,0,-length*.44,width,width,length)
    if(!bunny&&!panda)mesh(tail,oval,mare||cat?dark:light,0,0,-length*.9,width*.8,width*.8,.43)
    tails.push({tail,rise})
  }
  return {root,animate(t,moving){
    head.rotation.x=.045*Math.sin(t*(moving?14:3))
    for(const {leg,phase} of legs)leg.rotation.x=moving?phase*.61*Math.sin(t*13):0
    tails.forEach(({tail,rise},i)=>tail.rotation.x=rise+.1*Math.sin(t*4+i*.55))
  }}
}
function dress(p,skin){
  if(p.skin===skin)return
  p.skin=skin
  p.body.clear()
  p.model=animal(p.body,skin)
}
function animatePlayer(p,t,moving){
  p.model.animate(t,moving)
  p.body.position.y=moving?.11*Math.abs(Math.sin(t*13)):0
}
function fox(id){
  const g=group(scene,0,0,0),body=group(g,0,0,0),c='#'+colors[id]
  flat(g,disk,'163142',0,.03,0,1.65)
  flat(g,ring,colors[id],0,.04,0,.87)
  if(id<10)return {g,body,id,card:document.querySelectorAll('.card')[id]}
  mesh(body,ball,c,0,.59,0,1,1,1.4)
  mesh(body,box,c,0,1,.38,1.13,.88,.93)
  mesh(body,box,'#fff2dd',0,.83,.85,.65,.37,.26)
  mesh(body,box,'#241931',0,.95,1,.2,.15,.1)
  for(const s of [-1,1]){
    mesh(body,cone,c,s*.4,1.65,.32,.56,.77,.5)
    mesh(body,box,'#211832',s*.33,1.15,.86,.14,.22,.09)
    for(const z of [-.35,.35]) mesh(body,box,'#302442',s*.32,.22,z,.26,.38,.27)
  }
  mesh(body,ball,c,0,.79,-.86,.72,.79,1.35).rotation.x=.55
  mesh(body,ball,'#fff4df',0,1.07,-1.33,.51,.53,.6)
  return {g,body,id,card:document.querySelectorAll('.card')[id]}
}
const [mode,requested]=location.hash.slice(1).split('/')
const difficulty=race.difficulty(requested)
const choices=document.querySelectorAll('#difficulty button')
const modes=document.querySelectorAll('.modes a')
function selectDifficulty(level){
  choices.forEach(button=>button.setAttribute('aria-pressed',button.value===level))
  modes.forEach(link=>link.hash=link.hash.split('/')[0]+'/'+level)
}
choices.forEach((button,i)=>{
  button.value=Object.keys(race.durations)[i]
  button.onclick=()=>selectDifficulty(button.value)
})
selectDifficulty(difficulty)
const lan=window.kitsuneRoom===true&&mode==='multi'
const picking=!lan&&!['solo','duo'].includes(mode)
document.body.classList.toggle('picking',picking)
$('#choices').hidden=!picking
if(mode==='multi'&&!lan){
  $('#hostHelp').textContent='Run Host.cmd, open the address it prints, then choose Multiplayer.'
}
onhashchange=()=>location.reload()
$('#modes').onclick=()=>location.hash=''
names.push('Jade','Rose','Sun','Lilac','Snow','Ruby','Ocean','Lime')
colors.push('36e698','ff78cd','ffdc48','ba87ff','ffffff','ff4141','507afa','b0e647')
const players=Array.from({length:lan?10:2},(_,id)=>fox(id))
const outfits=[{skin:'Fox'},{skin:'Kitsune'}]
for(const [id,outfit] of outfits.entries()){
  const panel=document.createElement('section')
  panel.innerHTML='<canvas width="192" height="168"></canvas><small style="color:#'+colors[id]+'">'+(id?'P2 · Shared keyboard':'P1 · Solo / LAN')+'</small>'
  if(picking)$('#wardrobe').append(panel)
  const canvas=panel.querySelector('canvas')
  function portrait(){
    const stage=new T.Scene(), lens=new T.OrthographicCamera(-1.95,1.95,1.7,-1.7,.1,30)
    stage.background=new T.Color(0x10182e)
    stage.add(new T.HemisphereLight(0xffeeff,0x968ccc,1.65),moon.clone())
    lens.position.set(5,3.2,6)
    lens.lookAt(0,.92,0)
    animal(stage,outfit.skin)
    const size=renderer.getDrawingBufferSize(new T.Vector2())
    renderer.render(stage,lens)
    canvas.getContext('2d').drawImage(renderer.domElement,0,0,size.x,size.y,0,0,192,168)
  }
  const key='kitsune-'+id+'-skin'
  const options=Object.keys(coats)
  try{
    const saved=localStorage.getItem(key)
    if(options.includes(saved))outfit.skin=saved
  }catch{}
  if(picking){
    const label=document.createElement('label'),select=document.createElement('select')
    label.textContent='Skin'
    for(const name of options)select.add(new Option(name==='Kitsune'?'Nine-tail Kitsune':name,name))
    select.value=outfit.skin
    select.onchange=()=>{
      outfit.skin=select.value
      try{localStorage.setItem(key,select.value)}catch{}
      dress(players[id],outfit.skin)
      portrait()
    }
    label.append(select)
    panel.append(label)
  }
  dress(players[id],outfit.skin)
  if(picking)portrait()
}
let bots=[]
colors.push('47184e','47184e')
const thieves=[10,11].map(id=>{
  const model=fox(id)
  model.g.visible=false
  flat(model.g,ring,'ff325e',0,.06,0,1)
  mesh(model.body,box,'ff325e',0,1.16,.92,.98,.15,.06)
  return model
})
function drawThieves(states,t){
  thieves.forEach(({g,body},i)=>{
    const bot=states[i]
    g.visible=!!bot
    if(!bot)return
    g.position.set(bot.x,0,bot.z)
    body.rotation.y=bot.angle
    body.position.y=bot.wait?0:.14*Math.abs(Math.sin(t*14))
  })
}
function stolenText(states){
  return 'AI level '+states[0].level+' · Stolen fruit: '+states.reduce((sum,b)=>sum+b.stolen,0)
}
const {tiers,points,tints}=fruitRules
$('footer').innerHTML=tiers.map((name,i)=>'<span><i style="color:#'+tints[i]+'"></i>'+name+' · '+points[i]+'<small>'+fruitRules.chances[i]+'% respawn</small></span>').join('')
const fruits=[]
function spawn(type,remote){
  const g=group(scene,0,0,0)
  if(remote)g.position.set(remote.x,0,remote.z)
  else for(let i=0;i<100;i++){
    g.position.set(rand(-13.5,13.5),0,rand(-7.3,7.3))
    if([...players,...fruits].every(o=>o.g.position.distanceTo(g.position)>2)) break
  }
  flat(g,disk,'183942',0,.03,0,.95)
  flat(g,ring,tints[type],0,.05,0,.52)
  const f=group(g,0,.6,0)
  mesh(f,ball,'#'+tints[type],0,0,0,.84,.85,.84)
  mesh(f,ball,'ffffff',-.17,.24,.21,.14)
  mesh(f,box,'#503028',0,.44,0,.08,.32,.08)
  mesh(f,ball,'#91ef63',.18,.55,0,.45,.15,.26).rotation.z=.5
  if(tiers[type]==='Haker'){
    flat(f,ring,'ff304d',0,0,0,.64)
    for(const side of [-1,1]){
      mesh(f,cone,'27152e',side*.28,.45,0,.26,.54,.26).rotation.z=-side*.38
    }
  }
  if(tiers[type]==='God') for(let i=-1;i<=1;i++) mesh(f,cone,'ffe47a',i*.24,.75,0,.19,.32,.19)
  fruits.push({g,f,type,id:remote?.id,x:g.position.x,z:g.position.z})
}
const keys=new Set(),dialog=$('dialog')
let active,won,started,remaining,endsAt
function showTimer(ms,level=difficulty){
  const timer=$('#timer'),value=race.clock(ms)
  if(timer.dataset.level!==level)timer.dataset.level=level
  if(timer.textContent!==value)timer.textContent=value
  timer.classList.toggle('urgent',ms<=60000)
}
function timeout(){
  won=true
  menu()
  const id=race.winner(active)
  $('dialog h2').textContent="Time’s up!"
  $('dialog p').textContent=active.length===1
    ? 'Level '+active[0].level+' · '+active[0].score+'/'+active[0].level*50+' points'
    : id===null?'Draw!':names[id]+' wins!'
}
function update(p){
  p.card.querySelector('span').textContent='Lv '+p.level+' · '+p.score+'/'+(50*p.level)
  p.card.querySelector('.track div').style.width=Math.min(100,2*p.score/p.level)+'%'
}
function reset(){
  dialog.close()
  keys.clear()
  started=won=false
  bots=race.thieves(difficulty)
  drawThieves(bots,0)
  remaining=race.durations[difficulty]
  showTimer(remaining)
  active=players.slice(0,mode==='solo'?1:2)
  for(const p of players){
    p.g.visible=active.includes(p)
    p.card.hidden=!p.g.visible
    p.g.position.set(active.length===1?0:p.id?6:-6,0,0)
    p.body.rotation.y=0
    p.level=1
    p.score=0
    update(p)
  }
  while(fruits.length)scene.remove(fruits.pop().g)
  fruitRules.seed(22,spawn)
  $('#hint').textContent=(active.length===1?'Move with WASD or arrows':'Ember uses WASD · Frost uses arrows')+' · Collect fruit to clear all 10 levels'
}
function menu(winner){
  if(started)remaining=Math.max(0,endsAt-performance.now())
  keys.clear()
  $('h2').textContent=winner?names[winner.id]+' wins!':'Paused'
  $('p').textContent=winner?'All 10 levels cleared.':'Collect 50 more points each level. Finish level 10 to win.'
  $('#resume').hidden=won
  dialog.showModal()
}
$('#restart').onclick=reset

$('#resume').onclick=resumeRace
$('#pause').onclick=()=>menu()
dialog.oncancel=e=>{e.preventDefault();if(!won)resumeRace()}
function resumeRace(){
  if(started)endsAt=performance.now()+remaining
  dialog.close()
}
onblur=()=>{keys.clear();if(started&&!dialog.open)menu()}
onkeydown=e=>{
  if(picking||dialog.open)return
  if(e.code==='Escape'&&!lan)return menu()
  if(e.code.startsWith('Arrow'))e.preventDefault()
  keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
function replaceFruit(item){
  scene.remove(item.g)
  fruits.splice(fruits.indexOf(item),1)
  spawn(fruitRules.roll())
}
function collect(p,item){
  p.score+=points[item.type]
  replaceFruit(item)
  if(p.score>=50*p.level){
    if(p.level===10){
      won=true
      menu(p)
    }else{
      p.level++
      p.score=0
    }
  }
  update(p)
}
function step(dt,t){
  for(const item of fruits)item.f.position.y=.68+.1*Math.sin(t*3+item.g.position.x)
  for(const p of active){
    const down=(key,arrow)=>Number((!p.id&&keys.has('Key'+key))||((p.id||active.length===1)&&keys.has('Arrow'+arrow)))
    const x=down('D','Right')-down('A','Left'),z=down('S','Down')-down('W','Up')
    const len=Math.hypot(x,z),pos=p.g.position
    animatePlayer(p,t,len)
    if(len){
      if(!started)endsAt=performance.now()+remaining
      started=true
      $('#hint').textContent=''
      p.body.rotation.y=Math.atan2(x,z)
      pos.x=T.MathUtils.clamp(pos.x+x*dt*race.playerSpeed/len,-13.8,13.8)
      pos.z=T.MathUtils.clamp(pos.z+z*dt*race.playerSpeed/len,-7.5,7.5)
    }
    for(const item of [...fruits]){
      if(pos.distanceTo(item.g.position)<1.12)collect(p,item)
      if(won)return
    }
  }
  if(started&&bots.length){
    race.hunt(bots,fruits,dt,active,replaceFruit)
    drawThieves(bots,t)
    $('#hint').textContent=stolenText(bots)
  }
}
if(!lan)reset()
let last=performance.now()
function frame(now){
  if(lan)window.drawRoom?.(now)
  else if(picking)for(const p of players)animatePlayer(p,now/1000,false)
  else if(!picking&&!dialog.open){
    if(started){
      remaining=endsAt-now
      showTimer(remaining)
      if(remaining<=0)timeout()
    }
    if(!won)step(Math.min(.05,(now-last)/1000),now/1000)
  }
  last=now
  renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
frame(last)




