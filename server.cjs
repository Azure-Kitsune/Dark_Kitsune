const race=require('./race.js')
const fruitRules=require('./fruits.js')
const http=require('node:http')
const fs=require('node:fs')
const os=require('node:os')
const {randomUUID}=require('node:crypto')
const files=new Map(['index.html','game.js','race.js','fruits.js','three.min.js','lan.js','music.js'].map(name=>['/'+name,fs.readFileSync(__dirname+'/'+name)]))
files.set('/index.html',files.get('/index.html').toString().replace('<script src="game.js">','<script>window.kitsuneRoom=true</script><script src="game.js">'))
const room=new Map(), fruit=[]
const skins=new Set(['Fox','Kitsune','Mare','Wolf','Panther','Tiger','Rabbit','Panda'])
let difficulty='Easy'
let bots=[]
let endsAt=0,finalTime=0
let phase='waiting',winner=null,deadline=0,serial=0
const rand=(a,b)=>a+Math.random()*(b-a)
function spawn(type){
  const f={type,id:++serial}
  for(let n=0;n<100;n++){
    f.x=rand(-13.5,13.5)
    f.z=rand(-7.3,7.3)
    if([...fruit,...room.values()].every(o=>Math.hypot(f.x-o.x,f.z-o.z)>1.75))break
  }
  fruit.push(f)
}
function place(p){
  Object.assign(p,{x:5*(p.id%5-2),z:p.id<5?-3:3,level:1,score:0,angle:0,moving:false,dx:0,dz:0})
}
function reset(){
  difficulty='Easy'
  phase='waiting'
  bots=[]
  winner=null
  for(const p of room.values())place(p)
  fruit.length=0
  fruitRules.seed(32,spawn)
}
reset()
function tick(){
  const now=Date.now()
  for(const [key,p] of room)if(now-p.seen>10000)room.delete(key)
  if(!room.size){
    if(phase!=='waiting')reset()
    return
  }
  if(phase==='finished'&&now>=deadline)reset()
  if(phase==='countdown'&&now>=deadline){
    endsAt=deadline+race.durations[difficulty]
    phase='playing'
  }
  if(phase==='playing'&&now>=endsAt){
    winner=race.winner(room.values())
    phase='finished'
    finalTime=0
    deadline=now+6000
  }
  if(phase!=='playing')return
  for(const p of room.values()){
    const len=Math.hypot(p.dx,p.dz)
    p.moving=len>0&&now-p.seen<350
    if(p.moving){
      p.angle=Math.atan2(p.dx,p.dz)
      p.x=Math.max(-13.8,Math.min(13.8,p.x+.025*race.playerSpeed*p.dx/len))
      p.z=Math.max(-7.5,Math.min(7.5,p.z+.025*race.playerSpeed*p.dz/len))
    }
    const i=fruit.findIndex(f=>Math.hypot(f.x-p.x,f.z-p.z)<1.12)
    if(i<0)continue
    p.score+=fruitRules.points[fruit.splice(i,1)[0].type]
    spawn(fruitRules.roll())
    if(p.score>=p.level*50){
      if(p.level===10){
        finalTime=endsAt-now
        winner=p.id
        phase='finished'
        deadline=now+6000
        return
      }
      p.score=0
      p.level++
    }
  }
  race.hunt(bots,fruit,.025,room.values(),item=>{
    fruit.splice(fruit.indexOf(item),1)
    spawn(fruitRules.roll())
  })
}
const server=http.createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  const path=req.url==='/'?'/index.html':req.url
  if(files.has(path)){
    res.setHeader('Content-Type',path.endsWith('.js')?'text/javascript':'text/html; charset=utf-8')
    return res.end(files.get(path))
  }
  function send(data){
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify(data))
  }
  if(path!=='/play'||req.method!=='POST'||req.headers['content-type']!=='application/json'){
    res.writeHead(404)
    return res.end()
  }
  let body=''
  req.on('data',chunk=>{if((body+=chunk).length>512)req.destroy()})
  req.on('end',()=>{
    let msg
    try{msg=JSON.parse(body)}catch{return send({error:'Bad request'})}
    let key=msg?.key
    if(msg?.join){
      if(room.size>=10)return send({error:'Room full · 10 players'})
      key=randomUUID()
      const used=new Set([...room.values()].map(p=>p.id))
      let id=0
      while(used.has(id))id++
      const p={id,skin:skins.has(msg.skin)?msg.skin:'Fox'}
      place(p)
      room.set(key,p)
    }
    const p=room.get(key)
    if(!p)return send({error:'Disconnected'})
    if(msg.leave){room.delete(key);return send({})}
    p.seen=Date.now()
    p.dx=Math.sign(Number(msg.dx)||0)
    p.dz=Math.sign(Number(msg.dz)||0)
    if(msg.start&&phase==='waiting'&&room.size>=2){
      difficulty=race.difficulty(msg.difficulty)
      bots=race.thieves(difficulty)
      phase='countdown'
      deadline=Date.now()+3000
    }
    const players=[...room.values()].map(({id,x,z,level,score,angle,moving,skin})=>({id,x,z,level,score,angle,moving,skin}))
    const remaining=phase==='playing'?Math.max(0,endsAt-Date.now()):phase==='finished'?finalTime:race.durations[difficulty]
    send({key,id:p.id,bots,phase,winner,difficulty,remaining,seconds:Math.ceil((deadline-Date.now())/1000),players,fruit})
  })
})
server.on('listening',()=>{
  const timer=setInterval(tick,25)
  server.once('close',()=>clearInterval(timer))
})
if(require.main===module)server.listen(8080,'0.0.0.0',()=>{
  console.log('Host: http://localhost:8080')
  for(const net of Object.values(os.networkInterfaces()).flat())
    if(net.family==='IPv4'&&!net.internal)console.log('Share on your LAN: http://'+net.address+':8080')
})
module.exports=server






