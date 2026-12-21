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
scene.add(new T.HemisphereLight(0xddeaff,0x988293,1.36))
const moon=new T.DirectionalLight(0xffebcd,2.28)
moon.position.set(-10,15,-6)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
moon.castShadow=true
moon.shadow.mapSize.set(1536,1536)
Object.assign(moon.shadow.camera,{left:-21,right:21,top:18,bottom:-18,near:.1,far:48})
moon.shadow.camera.updateProjectionMatrix()
moon.shadow.normalBias=.035
moon.shadow.autoUpdate=false
scene.add(new T.DirectionalLight(0xbddfff,.56).translateZ(5))
scene.add(moon)
const box=new T.BoxGeometry(),ball=new T.DodecahedronGeometry(.5),cone=new T.ConeGeometry(.5,1,6)
const ring=new T.TorusGeometry(1,.045,5,32)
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
// Paint surface detail once, outside the animation loop.
function texture(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  return map
}
const shade=texture(64,64,ctx=>{
  const fade=ctx.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'rgba(9,5,18,.84)')
  fade.addColorStop(.5,'rgba(10,8,24,.46)')
  fade.addColorStop(1,'rgba(10,8,24,0)')
  ctx.fillStyle=fade
  ctx.fillRect(0,0,64,64)
})
const shadowMat=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
const plane=new T.PlaneGeometry()
function contact(parent,width,depth){
  const m=new T.Mesh(plane,shadowMat)
  m.rotation.x=-Math.PI/2
  m.scale.set(width,depth,1)
  m.position.set(.14,.024,.08)
  parent.add(m)
}
function grain(kind){
  return texture(1536,864,(ctx,w,h)=>{
    ctx.fillStyle='#c7c7c7'
    ctx.fillRect(0,0,w,h)
    for(let i=0;i<430;i++){
      const x=rand(0,w),y=rand(0,h),r=rand(20,185)
      const cloud=ctx.createRadialGradient(x,y,0,x,y,r)
      cloud.addColorStop(0,i%2?'#ffffff55':'#00000024')
      cloud.addColorStop(1,'#88888800')
      ctx.fillStyle=cloud
      ctx.fillRect(x-r,y-r,2*r,2*r)
    }
    if(kind==='stone'){
      for(let y=0;y<h;y+=48)for(let x=y%96?-48:0;x<w;x+=96){
        ctx.strokeStyle='#00000040'
        ctx.strokeRect(x,y,96,48)
        ctx.fillStyle='rgba(255,255,255,'+Math.random()*.25+')'
        ctx.fillRect(x+1,y+1,94,46)
      }
    }
    for(let i=0;i<45000;i++){
      const x=rand(0,w),y=rand(0,h)
      ctx.strokeStyle=i%2?'#ffffff68':'#00000038'
      ctx.beginPath()
      ctx.moveTo(x,y)
      if(kind==='water')ctx.lineTo(x+rand(2,29),y+rand(-1,1))
      else ctx.lineTo(x+rand(-2,2),y-(kind==='grass'?rand(2,9):1))
      ctx.stroke()
    }
    const edge=ctx.createRadialGradient(w/2,h/2,220,w/2,h/2,w*.58)
    edge.addColorStop(0,'#00000000')
    edge.addColorStop(1,'#00000077')
    ctx.fillStyle=edge
    ctx.fillRect(0,0,w,h)
  })
}
const terrain={}
const water=mesh(scene,plane,'182749',0,-1.25,0,84,52,1)
water.rotation.x=-Math.PI/2
water.material.map=grain('water')
water.material.map.wrapS=T.RepeatWrapping
water.receiveShadow=true
mesh(scene,box,'#212245',0,-1,0,30,1.8,17)
const ground=mesh(scene,box,'#255255',0,-.24,0,30,.48,17)
ground.receiveShadow=true
for(const r of [1.75,1.9]) flat(scene,ring,'#356769',0,.021,0,r)
const trunk=new T.CylinderGeometry(.13,.24,1,9)
const crown=new T.IcosahedronGeometry(.5,1)
// Batch the shoreline and blossom clusters to keep draw calls low.
function scatter(parent,geometry,material,count,place){
  const batch=new T.InstancedMesh(geometry,material,count)
  const point=new T.Object3D()
  for(let i=0;i<count;i++){
    place(point,i)
    point.updateMatrix()
    batch.setMatrixAt(i,point.matrix)
    batch.setColorAt(i,new T.Color().setScalar(rand(.59,1.32)))
  }
  batch.receiveShadow=true
  parent.add(batch)
}
const rock=new T.MeshLambertMaterial({color:0x655e70,flatShading:true})
scatter(scene,ball,rock,210,(point,i)=>{
  const sign=i%2?1:-1
  const edge=rand(0,47)
  const offset=rand(.08,.66)
  point.position.set(edge<30?edge-15:sign*(15+offset),rand(-.98,-.58),edge<30?sign*(8.5+offset):edge-38.5)
  point.rotation.y=rand(0,6)
  point.scale.set(rand(.8,2),rand(1.12,1.86),rand(.82,1.68))
})
const haloMaterial=new T.SpriteMaterial({color:0xffffff,blending:T.AdditiveBlending,depthWrite:false})
haloMaterial.map=texture(64,64,ctx=>{
  const fade=ctx.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'#ffffffcc')
  fade.addColorStop(.35,'#fff6da48')
  fade.addColorStop(1,'#ffcc7700')
  ctx.fillStyle=fade
  ctx.fillRect(0,0,64,64)
})
function tree(x,z){
  const g=group(scene,x,0,z)
  g.rotation.y=rand(-.75,.75)
  g.scale.setScalar(rand(.87,1.14))
  mesh(g,trunk,'#51313c',0,.48,0,1,3.3,1)
  for(const s of [-1,1])mesh(g,trunk,'#51313c',s*.46,1.5,0,.56,1.48,.56).rotation.z=-s*.82
  for(let j=0;j<12;j++){
    const a=j*2.4,r=Math.sqrt(j/12)*1.23
    mesh(g,crown,j<3?'#ff83ac':j>8?'#c74480':'#e55a91',r*Math.cos(a),3-r*.86,r*Math.sin(a),rand(1.3,2),1.28,1.65)
  }
  scatter(g,ball,mats['#ff83ac'],190,point=>{
    const a=rand(0,Math.PI*2),r=Math.sqrt(Math.random())*1.86
    point.position.set(r*Math.cos(a),3.61-.42*r*r+rand(-.22,.19),r*Math.sin(a))
    point.scale.setScalar(rand(.12,.48))
    point.rotation.y=a
  })
}
function lantern(x,z){
  const g=group(scene,x,0,z)
  mesh(g,box,'#342447',0,.4,0,.35,.8,.35)
  mesh(g,box,'ffca75',0,.95,0,.48,.55,.48)
  const glow=new T.Sprite(haloMaterial)
  glow.position.set(0,.99,.22)
  glow.scale.set(2.6,2.6,1)
  g.add(glow)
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
for(const decor of [grove,castle,desert,cavern])decor.traverse(m=>{
  if(m.isMesh&&!m.isInstancedMesh)m.castShadow=m.receiveShadow=true
})
const surfaces=['182749','293d67','#212245','#255255','#30615c','#23494f','#356769','#ff83ac','#c74480','#e55a91','ffca75']
function setScenery(name){
  const active=landmarks[name]||grove
  for(const decor of [grove,castle,desert,cavern]) decor.visible=decor===active
  const palette=themes[name]
  renderer.setClearColor('#'+palette[0])
  surfaces.forEach((key,i)=>mats[key]?.color.set('#'+palette[i+1]))
  const surface=active===castle?'stone':name==='Frost Lake'?'water':active===grove?'grass':'sand'
  ground.material.map=terrain[surface]??=grain(surface)
  moon.color.set(active===desert?0xffd394:active===cavern||name==='Frost Lake'?0xc1ddff:0xffebcd)
  moon.shadow.needsUpdate=true
  haloMaterial.color.set('#'+palette[11])
  rock.color.set(active===desert?'#a75b39':active===cavern?'#544580':name==='Frost Lake'?'#97b3c7':'#655e70')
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
const names=[...race.defaultNames],colors=['ff9251','64e4ff']
const coats={
  Fox:['#e46a27','#fff1cd','#39212a'],
  Kitsune:['#fff6ef','#ffa4b1','#af2545'],
  'Azure Kitsune':['#1761cf','#b6faff','4ffaff'],
  'Dark Kitsune':['#221939','#8748c9','f784ff'],
  'Rainbow Kitsune':['#fff3eb','#97dfff','ff509a'],
  Mare:['#985335','#f4d4a5','#301e26'],
  Wolf:['#6d8198','#dce7ed','#283444'],
  Panther:['#292941','#595275','#171427'],
  Tiger:['#f59532','#fff2d4','#30202a'],
  Rabbit:['#efe6d9','#ffafbe','#ae887b'],
  Panda:['#faf6ee','#f5eee0','#242639']
}
const skinDetails={
  Fox:'Orange coat and a white-tipped tail',
  Kitsune:'Nine pink-tipped tails and red face markings',
  'Azure Kitsune':'Nine blue tails with glowing cyan tips',
  'Dark Kitsune':'Nine violet tails and bright pink eyes',
  'Rainbow Kitsune':'Nine tails, each a different color',
  Mare:'Chestnut coat, dark mane and long legs',
  Wolf:'Silver-gray coat and a long muzzle',
  Panther:'Midnight coat and green eyes',
  Tiger:'Orange coat with dark stripes',
  Rabbit:'Long ears and a hopping stride',
  Panda:'Round ears, black paws and eye patches'
}
const rainbow=['ff354f','ff8529','ffe339','99ed35','12e495','25dfff','478aff','9e57ff','ff50cb']
const oval=new T.SphereGeometry(.5,14,10)
function animal(parent,kind){
  const kitsune=kind.endsWith('Kitsune')
  const glowing=kitsune&&kind!=='Kitsune'
  const [fur,light,dark]=kind==='Thief'?['#412149','#311933','#201326']:coats[kind]
  const root=group(parent,0,0,0), legs=[],tails=[]
  const mare=kind==='Mare', bunny=kind==='Rabbit', panda=kind==='Panda'
  const cat=kind==='Tiger'||kind==='Panther'
  const hip=mare?.91:.63, height=mare?1.55:1.06
  const part=(color,x,y,z,w,h,d)=>mesh(root,oval,color,x,y,z,w,h,d)
  const slim=cat||kind==='Wolf'||kind==='Fox'
  part(fur,0,hip,-.1,panda?1.1:slim?.72:.88,slim?.72:.84,bunny?1.22:1.54)
  part(fur,0,hip+.035,-.49,bunny?.94:.81,.79,.8)
  part(light,0,hip,.42,.7,.73,.56)
  if(mare){
    part(fur,0,1.25,.47,.62,1.12,.64).rotation.x=.38
    part(dark,0,1.42,.24,.35,1.08,.42).rotation.x=.38
    for(let j=0;j<6;j++)part(dark,0,1.07+j*.14,.02+j*.065,.25,.44,.22).rotation.x=.74
  }
  const head=group(root,0,height,.63)
  if(slim)head.scale.set(.84,.86,1.08)
  if(bunny)head.scale.setScalar(.89)
  const face=(color,x,y,z,w,h,d)=>mesh(head,oval,color,x,y,z,w,h,d)
  face(fur,0,0,0,mare?.64:1.02,.9,.89)
  const muzzle=mare?.86:slim&&!cat?.64:.46
  face(light,0,-.15,.38,cat?.58:.5,.38,muzzle)
  face(dark,0,-.09,.35+muzzle/2,.2,.14,.12)
  if(mare)face(light,0,.105,.41,.11,.56,.08)
  for(const s of [-1,1]){
    const x=s*(mare?.21:.32)
    const ear=bunny?1.07:mare?.42:.58
    const shape=bunny||panda||cat?oval:cone
    for(const inner of [false,true]){
      mesh(head,shape,inner?light:panda?dark:fur,x,.31+ear*.31,inner?.095:0,
        inner?.17:.33,ear*(inner?.69:1),inner?.11:.29).rotation.z=-s*.24
    }
    if(panda)face(dark,x*.78,.07,.355,.37,.4,.14).rotation.z=s*.5
    face(glowing?dark:kind==='Thief'?'ff325e':cat?'#99c95a':'#874726',x*.8,.075,.405,.16,.17,.1)
    face('#161427',x*.8,.075,.438,cat?.05:.105,.14,.06)
    face('ffffff',x*.8-.02,.11,.468,.04,.04,.03)
    if(slim&&!cat)face(light,s*.29,-.12,.28,.38,.32,.23).rotation.z=s*.41
    if(kitsune||kind==='Tiger'){
      face(dark,x,.005,.36,.28,.065,.12).rotation.z=s*.45
      face(dark,x*.47,.31,.29,.065,.28,.14).rotation.z=s*.32
    }
    if(kind==='Tiger')for(const z of [-.48,-.16,.16])
      part(dark,s*.28,.88,z,.37,.2,.095).rotation.z=-s*.7
    for(const z of [-.49,.34]){
      const leg=group(root,s*.28,hip,z)
      const back=z<0, knee=group(leg,0,-hip*.5,back?.065:-.045)
      legs.push({leg,knee,phase:bunny?Math.sign(z):s*Math.sign(z),back})
      mesh(leg,oval,panda?dark:fur,0,-hip*.22,0,mare?.24:back?.38:.31,hip*.84,back?.48:.33)
      mesh(knee,oval,mare||panda?dark:fur,0,-hip*.18,0,.19,hip*.54,.21)
      mesh(knee,oval,mare||panda?dark:light,0,.105-hip*.5,.055,.24,.21,bunny&&back?.5:.32)
    }
  }
  if(glowing){
    mesh(head,gem,dark,0,.3,.34,.17,.33,.12).rotation.x=-.55
    for(const s of [-1,1])part(light,s*.19,hip+.39,-.22,.13,.09,.59).rotation.y=-s*.45
  }
  const count=kitsune?9:1
  for(let i=0;i<count;i++){
    const tail=group(root,0,hip,-.62)
    tail.rotation.y=(i-(count-1)/2)*.3
    const rise=mare?-.63:bunny?.48:count>1?.27+i%2*.49:.42
    const width=cat?.17:count>1?.34:.49
    const length=bunny||panda?.5:1.23
    const hue=kind==='Rainbow Kitsune'?rainbow[i]:null
    mesh(tail,oval,hue?'#'+hue:mare?dark:fur,0,0,-length*.44,width,width,length)
    if(glowing)mesh(tail,oval,hue||light,0,0,-length*.78,width*.94,width*.94,.42)
    const tip=hue||(mare||cat||glowing?dark:light)
    if(!bunny&&!panda)mesh(tail,oval,tip,0,0,-length*(glowing?1:.9),width*.8,width*.8,.43)
    tails.push({tail,rise,spread:tail.rotation.y})
  }
  return {root,animate(t,moving){
    const stride=t*16
    head.rotation.x=moving?.12+.055*Math.sin(stride*2):.035*Math.sin(t*2.6)
    root.scale.y=moving?1:1+.014*Math.sin(t*2.6)
    for(const {leg,knee,phase,back} of legs){
      leg.rotation.x=moving?phase*.69*Math.sin(stride):0
      knee.rotation.x=moving?(back?-1:1)*.78*Math.max(0,-phase*Math.cos(stride)):0
    }
    tails.forEach(({tail,rise,spread},i)=>{
      tail.rotation.x=rise+.09*Math.sin(t*(moving?8:3)+i*.55)
      tail.rotation.y=spread+.13*Math.sin(t*3+i*.21)
    })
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
  p.body.position.y=moving?.085*Math.cos(t*16)**2:0
  const turn=p.heading-p.body.rotation.y
  const delta=Math.atan2(Math.sin(turn),Math.cos(turn))
  p.body.rotation.y+=delta*(1-Math.exp(-22*frameSeconds))
  p.body.rotation.z=moving?-.1*Math.sin(delta):0
}
function fox(id){
  const g=group(scene,0,0,0),body=group(g,0,0,0)
  contact(g,2.25,2)
  flat(g,ring,colors[id],0,.04,0,.87)
  return {g,body,id,card:document.querySelectorAll('.card')[id],get x(){return g.position.x},get z(){return g.position.z}}
}
const [mode,requested]=location.hash.slice(1).split('/')
const difficulty=race.difficulty(requested)
const choices=document.querySelectorAll('#difficulty button')
const modes=document.querySelectorAll('.modes a')
const difficulties=Object.keys(race.durations)
function loadRun(group,id){
  const key='kitsune-run-'+group+'-'+id
  let done=new Set()
  let health=race.maxHealth
  try{
    const saved=JSON.parse(sessionStorage.getItem(key)||'[]')
    const completed=Array.isArray(saved)?saved:saved.done
    done=new Set(difficulties.filter(name=>completed.includes(name)))
    health=race.runHealth(saved.health)
  }catch{}
  return {done,health,save(){
    try{sessionStorage.setItem(key,JSON.stringify({done:[...done],health:this.health}))}catch{}
  },forget(){
    try{sessionStorage.removeItem(key)}catch{}
  },clear(){
    done.clear()
    this.health=race.maxHealth
    this.forget()
  }}
}
const runs=[loadRun(mode||'solo',0),loadRun(mode||'solo',1)]
const nextRound=run=>difficulties.find(name=>!run.done.has(name))
function finishRound(run,name){
  run.done.add(name)
  run.save()
}
function checklist(run){
  const list=document.createElement('div')
  list.className='checks'
  for(const name of difficulties){
    const badge=document.createElement('span')
    const done=run.done.has(name)
    badge.className=done?'done':''
    badge.textContent=name+(done?' ✓ Done':'')
    list.append(badge)
  }
  return list
}
function selectDifficulty(level){
  choices.forEach(button=>button.setAttribute('aria-pressed',button.value===level))
  modes.forEach(link=>link.hash=link.hash.split('/')[0]+'/'+level)
}
choices.forEach((button,i)=>{
  button.value=difficulties[i]
  if(runs[0].done.has(button.value)){
    const badge=document.createElement('span')
    badge.className='done'
    badge.textContent='✓ Done'
    button.append(badge)
  }
  button.onclick=()=>selectDifficulty(button.value)
})
selectDifficulty(!mode?nextRound(runs[0])||'Easy':difficulty)
if(!mode&&runs[0].done.size)$('#runTip').textContent='Solo · '+runs[0].done.size+' / 5 rounds done · Clear all five to win.'
const lan=window.kitsuneRoom===true&&mode==='multi'
const picking=!lan&&!['solo','duo'].includes(mode)
document.body.classList.toggle('picking',picking)
$('#choices').hidden=!picking
if(mode==='multi'&&!lan){
  $('#hostHelp').textContent='Run Host.cmd, open the address it prints, then choose Multiplayer.'
}
onhashchange=()=>location.reload()
$('#modes').onclick=()=>location.hash=''
colors.push('36e698','ff78cd','ffdc48','ba87ff','ffffff','ff4141','507afa','b0e647')
const players=Array.from({length:lan?10:2},(_,id)=>fox(id))
const outfits=[{skin:'Fox'},{skin:'Kitsune'}]
for(const [id,outfit] of outfits.entries()){
  try{
    outfit.name=race.nickname(localStorage.getItem('kitsune-'+id+'-name'))
    const saved=localStorage.getItem('kitsune-'+id+'-skin')
    if(Object.hasOwn(coats,saved))outfit.skin=saved
  }catch{}
  if(!lan&&outfit.name)names[id]=outfit.name
  dress(players[id],outfit.skin)
}
if(picking)setupSkinScreen()
function setupSkinScreen(){
  const screen=$('#skins'), grid=$('#wardrobe'), tabs=document.querySelectorAll('#skinPlayers button')
  let destination, current=0
  const fields=document.querySelectorAll('#nameFields input')
  fields.forEach((input,id)=>{
    input.value=outfits[id].name||''
    input.onfocus=()=>selectPlayer(id)
    input.oninput=()=>{
      outfits[id].name=race.nickname(input.value)
      try{localStorage.setItem('kitsune-'+id+'-name',outfits[id].name)}catch{}
    }
  })
  function selectPlayer(id){
    current=id
    screen.style.setProperty('--player','#'+colors[id])
    tabs.forEach((tab,i)=>{
      tab.textContent='P'+(i+1)+' · '+outfits[i].skin
      tab.setAttribute('aria-pressed',i===id)
    })
    for(const button of grid.children)button.setAttribute('aria-pressed',button.value===outfits[id].skin)
  }
  function buildGallery(){
    const stage=new T.Scene(), lens=new T.OrthographicCamera(-1.97,1.97,1.6,-1.6,.1,30)
    stage.background=new T.Color(0x10182e)
    const keyLight=new T.DirectionalLight(0xffebcd,2.28)
    keyLight.position.set(4,8,5)
    stage.add(new T.HemisphereLight(0xffeeff,0x968ccc,1.65),keyLight)
    const size=renderer.getDrawingBufferSize(new T.Vector2())
    renderer.setViewport(0,0,320/renderer.getPixelRatio(),260/renderer.getPixelRatio())
    for(const name of Object.keys(coats)){
      const button=document.createElement('button'),canvas=document.createElement('canvas')
      canvas.width=320
      canvas.height=260
      lens.position.set(5,name.endsWith('Kitsune')?8:3.2,6)
      lens.lookAt(0,.85,0)
      const model=animal(stage,name)
      renderer.render(stage,lens)
      canvas.getContext('2d').drawImage(renderer.domElement,0,size.y-260,320,260,0,0,320,260)
      stage.remove(model.root)
      button.value=name
      const detail=document.createElement('span')
      detail.textContent=race.abilities[name]
      button.title=skinDetails[name]
      button.append(canvas,name==='Kitsune'?'Nine-tail Kitsune':name,detail)
      button.onclick=()=>{
        outfits[current].skin=name
        dress(players[current],name)
        try{localStorage.setItem('kitsune-'+current+'-skin',name)}catch{}
        selectPlayer(current)
      }
      grid.append(button)
    }
    renderer.setViewport(0,0,innerWidth,innerHeight)
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>selectPlayer(i))
  for(const link of modes)link.onclick=event=>{
    event.preventDefault()
    destination=link
    const [target,level]=link.hash.split('/')
    tabs[1].hidden=target!=='#duo'
    fields[1].parentElement.hidden=tabs[1].hidden
    $('#nameFields span').textContent=target==='#duo'?'P1 name':target==='#multi'?'LAN nickname':'Your name'
    fields[0].placeholder=target==='#multi'?'Auto-assign':'Ember'
    $('#skinMode').textContent=link.querySelector('b').textContent+' · '+level
    const run=loadRun(target.slice(1),0)
    $('#skinMode').textContent+=' · '+run.health+' HP · No healing'
    if(race.aiSpeed[level])$('#skinMode').textContent+=' · −'+race.touchDamage+' HP per AI touch'
    $('#playSkin').textContent=target==='#multi'?'Join lobby →':'Start race →'
    if(!grid.children.length)buildGallery()
    selectPlayer(0)
    $('#choices').hidden=true
    screen.hidden=false
    screen.scrollTop=0
    tabs[0].focus({preventScroll:true})
  }
  $('#skinBack').onclick=()=>{
    screen.hidden=true
    $('#choices').hidden=false
    destination.focus()
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!screen.hidden)$('#skinBack').click()
  })
  $('#playSkin').onclick=()=>location.hash=destination.hash
}
let bots=[]
colors.push('47184e','47184e')
const thieves=[10,11].map(id=>{
  const model=fox(id)
  model.g.visible=false
  flat(model.g,ring,'ff325e',0,.06,0,1)
  dress(model,'Thief')
  return model
})
function drawThieves(states,t){
  thieves.forEach(({g,body},i)=>{
    const bot=states[i]
    g.visible=!!bot
    if(!bot)return
    g.position.set(bot.x,0,bot.z)
    thieves[i].model.animate(t,!bot.wait)
    body.rotation.y=bot.angle
    body.position.y=bot.wait?0:.14*Math.abs(Math.sin(t*14))
  })
}
function stolenText(states){
  return 'AI level '+states[0].level+' · Stolen fruit: '+states.reduce((sum,b)=>sum+b.stolen,0)
}
const {tiers,points,tints}=fruitRules
const best=points.indexOf(Math.max(...points))
$('#raceTip').innerHTML='Each skin has an automatic ability. Base speed is '+race.playerSpeed+' units per second.<br>'+
  'Look for <strong style="color:#'+tints[best]+'">'+tiers[best]+' fruit</strong> for '+points[best]+' points.'
$('footer').innerHTML=tiers.map((name,i)=>'<span><i style="color:#'+tints[i]+'"></i>'+name+' · '+points[i]+'<small>'+fruitRules.chances[i]+'% respawn</small></span>').join('')
const fruits=[]
const apple=new T.LatheGeometry([[0,-.32],[.14,-.37],[.27,-.33],[.38,-.17],[.43,.05],[.41,.21],[.34,.32],[.21,.36],[.09,.31],[0,.24]].map(([r,y])=>new T.Vector2(r,y)),24)
const pear=new T.LatheGeometry([[0,-.41],[.17,-.41],[.32,-.32],[.4,-.14],[.38,.02],[.24,.22],[.16,.42],[0,.46]].map(([r,y])=>new T.Vector2(r,y)),24)
const skins=tints.map(color=>new T.MeshPhongMaterial({color:'#'+color,specular:0x645146,shininess:32}))
const stem=new T.CylinderGeometry(.026,.044,.31,7)
function animateFruit(item,t){
  item.f.position.y=.47+.024*Math.sin(t*2+item.x)
}
function spawn(type,remote){
  const g=group(scene,0,0,0)
  if(remote)g.position.set(remote.x,0,remote.z)
  else for(let i=0;i<100;i++){
    g.position.set(rand(-13.5,13.5),0,rand(-7.3,7.3))
    if([...players,...fruits].every(o=>o.g.position.distanceTo(g.position)>2)) break
  }
  contact(g,1.36,1.14)
  flat(g,ring,tints[type],0,.05,0,.52)
  const f=group(g,0,.6,0)
  f.rotation.y=g.position.x*3
  const fruit=new T.Mesh(type===1||type===3?pear:type===4?oval:apple,skins[type])
  fruit.receiveShadow=true
  f.add(fruit)
  mesh(f,stem,'#503028',0,.425,0,.96).rotation.z=-.3
  mesh(f,oval,'#78b642',.21,.55,0,.46,.085,.24).rotation.z=.46
  mesh(f,oval,'#c2df73',.21,.59,0,.38,.018,.022).rotation.z=.46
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
function roundCount(p){
  const run=runs[lan?0:p.id]
  return 'Rounds cleared: '+run.done.size+' / '+difficulties.length
}
function raceNotice(text){
  const notice=$('#raceNotice')
  notice.textContent=text
  notice.hidden=!text
}
function timeout(){
  menu(null,'Time’s up! Clear all 10 levels to finish this round.')
}
function showHealth(meter,health){
  const previous=Number(meter.dataset.hp)
  if(previous===health)return
  meter.dataset.hp=health
  meter.textContent=health+' / '+race.maxHealth+' HP'
  meter.style.setProperty('--hp',health/race.maxHealth*100+'%')
  if(health<previous)meter.animate([{backgroundColor:'#ff4158',transform:'scale(1.04)'},{backgroundColor:'transparent',transform:'scale(1)'}],350)
}
function update(p){
  p.card.querySelector('.rounds').textContent=roundCount(p)
  p.card.querySelector('span').textContent='Lv '+p.level+' · '+p.score+'/'+(50*p.level)
  p.card.querySelector('.track div').style.width=Math.min(100,2*p.score/p.level)+'%'
}
function reset(){
  dialog.close()
  raceNotice('')
  window.stopWomp?.()
  keys.clear()
  started=won=false
  bots=race.thieves(difficulty)
  drawThieves(bots,0)
  remaining=race.durations[difficulty]
  showTimer(remaining)
  active=players.slice(0,mode==='solo'?1:2)
  for(const p of players){
    if(p.failedRun)runs[p.id].clear()
    p.failedRun=false
    p.g.visible=active.includes(p)
    p.card.hidden=!p.g.visible
    if(!p.card.querySelector('.rounds')){
      const count=document.createElement('div')
      count.className='rounds'
      p.card.append(count)
    }
    p.card.querySelector('strong').textContent='P'+(p.id+1)+' · '+names[p.id]
    p.g.position.set(active.length===1?0:p.id?6:-6,0,0)
    p.heading=p.body.rotation.y=0
    p.level=1
    p.score=0
    race.resetHealth(p,runs[p.id].health)
    const meter=p.card.querySelector('.health')
    meter.hidden=false
    showHealth(meter,p.health)
    race.resetAbility(p)
    update(p)
  }
  while(fruits.length)scene.remove(fruits.pop().g)
  fruitRules.seed(22,spawn)
  $('#hint').textContent=(active.length===1?'Move with WASD or arrows':names[0]+' uses WASD · '+names[1]+' uses arrows')+' · Clear 10 levels to finish '+difficulty
}
let nextDifficulty
function menu(winner,loss){
  won=!!(winner||loss)
  if(started)remaining=Math.max(0,endsAt-performance.now())
  keys.clear()
  raceNotice('')
  dialog.dataset.end=String(won)
  if(winner)finishRound(runs[winner.id],difficulty)
  nextDifficulty=winner?nextRound(runs[winner.id]):loss?'Easy':difficulty
  const complete=winner&&!nextDifficulty
  const title=complete?'You win!':difficulty+' ✓ Done'
  $('dialog h2').textContent=winner?(active.length===1?title:names[winner.id]+' · '+(complete?'Wins!':title)):loss?'Good luck next time!':'Paused'
  $('dialog p').textContent=winner?(complete?'All five difficulties cleared!':'All 10 levels cleared. Next up: '+nextDifficulty):loss||'Finish all 10 levels to mark this round done.'
  $('#roundResult').replaceChildren(...active.map(p=>{
    const result=document.createElement('section')
    result.textContent=(active.length>1?names[p.id]+' · ':'')+roundCount(p)+' · '+p.health+' HP'
    result.append(checklist(runs[p.id]))
    if(loss||(won&&p.failedRun)||complete)runs[p.id].clear()
    return result
  }))
  $('#restart').textContent=!won?'Restart':winner&&!complete?'Next → '+nextDifficulty:'Start again · Easy'
  $('#resume').hidden=won
  dialog.showModal()
}
$('#restart').onclick=()=>{
  const target=nextDifficulty||'Easy'
  if(target===difficulty)reset()
  else location.hash=mode+'/'+target
}
$('#resultModes').onclick=()=>location.hash=''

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
  const finished=race.pickup(p,item.type,points[item.type])
  replaceFruit(item)
  if(finished){
    won=true
    menu(p)
  }
  update(p)
}
function step(dt,t){
  for(const item of fruits)animateFruit(item,t)
  for(const p of active){
    if(!p.health)continue
    const down=(key,arrow)=>Number((!p.id&&keys.has('Key'+key))||((p.id||active.length===1)&&keys.has('Arrow'+arrow)))
    const x=down('D','Right')-down('A','Left'),z=down('S','Down')-down('W','Up')
    const len=Math.hypot(x,z),pos=p.g.position
    const speed=race.speed(p,dt,pos.x,pos.z,x&&z)
    if(len){
      if(!started)endsAt=performance.now()+remaining
      started=true
      $('#hint').textContent=''
      p.heading=Math.atan2(x,z)
      pos.x=T.MathUtils.clamp(pos.x+x*dt*speed/len,-13.8,13.8)
      pos.z=T.MathUtils.clamp(pos.z+z*dt*speed/len,-7.5,7.5)
    }
    animatePlayer(p,t,len)
    for(const item of [...fruits]){
      if(pos.distanceTo(item.g.position)<race.reach(p))collect(p,item)
      if(won)return
    }
  }
  if(started&&bots.length){
    race.hunt(bots,fruits,dt,active,replaceFruit)
    const eliminated=[]
    for(const p of active){
      if(!p.health)continue
      if(race.checkContact(p,bots)){
        showHealth(p.card.querySelector('.health'),p.health)
        runs[p.id].health=p.health
        if(p.health)runs[p.id].save()
      }
      if(!p.health){
        p.failedRun=true
        runs[p.id].forget()
        eliminated.push(p)
        p.g.visible=false
      }
    }
    if(eliminated.length){
      window.playWomp?.()
      if(active.every(p=>!p.health))menu(null,active.length===1?'You ran out of health.':'Both players ran out of health.')
      else raceNotice(names[eliminated[0].id]+' · Good luck next time!\n'+roundCount(eliminated[0]))
    }
    drawThieves(bots,t)
    $('#hint').textContent=stolenText(bots)
  }
}
if(!lan)reset()
let last=performance.now(),frameSeconds=0
function frame(now){
  frameSeconds=Math.min(.05,(now-last)/1000)
  if(lan)window.drawRoom?.(now)
  else if(picking)for(const p of players)animatePlayer(p,now/1000,false)
  else if(!picking&&!dialog.open){
    if(started){
      remaining=endsAt-now
      showTimer(remaining)
      if(remaining<=0)timeout()
    }
    // Keep fast thieves from crossing a player between collision checks.
    const steps=difficulty==='Impossible'?Math.max(1,Math.ceil(frameSeconds/.025)):1
    for(let i=0;i<steps&&!won;i++)step(frameSeconds/steps,now/1000)
  }
  last=now
  water.material.map.offset.x=now*.000003
  renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
frame(last)




