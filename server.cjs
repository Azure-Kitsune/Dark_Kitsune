const race=require('./race.js')
const fruitRules=require('./fruits.js')
const authorized=require('./admin-key.cjs')
const kicked=new Set()
const http=require('node:http')
const fs=require('node:fs')
const os=require('node:os')
const {randomUUID}=require('node:crypto')
const files=new Map(['index.html','game.js','race.js','fruits.js','three.min.js','lan.js','music.js'].map(name=>['/'+name,fs.readFileSync(__dirname+'/'+name)]))
files.set('/index.html',files.get('/index.html').toString().replace('<script src="game.js">','<script>window.kitsuneRoom=true</script><script src="game.js">'))
const room=new Map(), fruit=[]
const skins=new Set(Object.keys(race.abilities))
let difficulty='Easy'
let bots=[]
let aiPaused=false
let endsAt=0,finalTime=0
let phase='waiting',winner=null,deadline=0,serial=0
let autoNext
let rareBoost=false
function countdown(level){
  difficulty=level
  if(level==='Impossible'||rareBoost){
    fruit.length=0
    fruitRules.seed(32,spawn,Math.random,level,rareBoost)
  }
  bots=race.thieves(level)
  phase='countdown'
  const transition=[...room.values()].some(p=>p.nextGate===level)
  for(const p of room.values())delete p.nextGate
  deadline=Date.now()+(transition?14000:3000)
}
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
  p.highlight=null
  race.resetHealth(p,p.health)
  race.resetAbility(p)
  Object.assign(p,{x:5*(p.id%5-2),z:p.id<5?-3:3,level:1,score:0,angle:0,moving:false,dx:0,dz:0})
}
function reset(keepProgress=false){
  aiPaused=false
  rareBoost=false
  autoNext=undefined
  for(const p of room.values()){
    if(!p.health||(!keepProgress&&winner===null)||p.completed.size===Object.keys(race.durations).length){
      p.health=race.maxHealth
      p.completed.clear()
    }
    place(p)
    p.racing=false
    p.beatAdmin=false
  }
  difficulty='Easy'
  phase='waiting'
  bots=[]
  winner=null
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
  if(phase==='finished'&&now>=deadline){
    const next=autoNext
    reset()
    if(next&&room.size>=2)countdown(next)
  }
  if(phase==='countdown'&&now>=deadline){
    for(const p of room.values())p.racing=true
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
    if(!p.health)continue
    const len=Math.hypot(p.dx,p.dz)
    p.moving=len>0&&now-p.seen<350
    const speed=race.speed(p,.025,p.x,p.z,p.dx&&p.dz)
    if(p.moving){
      p.angle=Math.atan2(p.dx,p.dz)
      p.x=Math.max(-13.8,Math.min(13.8,p.x+.025*speed*p.dx/len))
      p.z=Math.max(-7.5,Math.min(7.5,p.z+.025*speed*p.dz/len))
    }
    const i=fruit.findIndex(f=>Math.hypot(f.x-p.x,f.z-p.z)<race.reach(p))
    if(i<0)continue
    const item=fruit.splice(i,1)[0],type=item.type
    if(type===fruitRules.vault)p.vaults++
    else p.coinsEarned=race.tokenValue(BigInt(p.coinsEarned)+BigInt(fruitRules.coins[type]))
    const level=p.level
    const finished=race.pickup(p,type,fruitRules.points[type])
    if(type===fruitRules.tydzy||p.lastGain>=(p.highlight?.gain||0)){
      p.highlight={item,level,gain:p.lastGain,x:p.x,z:p.z,angle:p.angle}
    }
    spawn(fruitRules.roll(Math.random(),difficulty,rareBoost))
    if(finished){
      p.completed.add(difficulty)
      if(type===fruitRules.tydzy)autoNext=race.afterTydzy(difficulty,p.completed)
      p.nextGate=autoNext||Object.keys(race.durations).find(level=>!p.completed.has(level))
      finalTime=endsAt-now
      winner=p.id
      p.beatAdmin=race.beatAdmin(p,room.values())
      phase='finished'
      deadline=now+6000
      return
    }
  }
  if(aiPaused)return
  race.hunt(bots,fruit,.025,room.values(),item=>{
    fruit.splice(fruit.indexOf(item),1)
    spawn(fruitRules.roll(Math.random(),difficulty,rareBoost))
  })
  if(bots.length){
    let alive=0
    for(const p of room.values()){
      if(p.health)race.checkContact(p,bots)
      if(p.health)alive++
      else p.moving=false
    }
    if(!alive){
      winner=null
      phase='finished'
      finalTime=endsAt-now
      deadline=now+6000
    }
  }
}
const server=http.createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  const path=req.url==='/'?'/index.html':req.url
  if(files.has(path)){
    res.setHeader('Content-Type',path.endsWith('.js')?'text/javascript':'text/html; charset=utf-8')
    if(path==='/index.html'){
      const skin=authorized.savedSkin(req)
      if(Object.hasOwn(race.ownerSkins,skin)){
        return res.end(files.get(path).replace('window.kitsuneRoom=true','window.kitsuneRoom=true;window.savedOwnerSkin='+JSON.stringify(skin)))
      }
    }
    return res.end(files.get(path))
  }
  function send(data){
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify(data))
  }
  if(!['/play','/admin'].includes(path)||req.method!=='POST'||req.headers['content-type']!=='application/json'){
    res.writeHead(404)
    return res.end()
  }
  let body=''
  req.on('data',chunk=>{if((body+=chunk).length>512)req.destroy()})
  req.on('end',()=>{
    let msg
    try{msg=JSON.parse(body)}catch{return send({error:'Bad request'})}
    let key=msg?.key
    if(path==='/admin'){
      if(!authorized(req)){
        res.statusCode=403
        return send({error:'Use the host computer and your private Admin.cmd code.'})
      }
      const {command,value}=msg||{}
      const owner=room.get(key)
      if(owner)owner.admin=true
      if(command==='unlock')return send({ok:true})
      if(command==='skin'){
        if(value!==''&&(typeof value!=='string'||!Object.hasOwn(race.ownerSkins,value)))return send({error:'Unknown owner skin.'})
        if(key&&!owner)return send({error:'Join the room first.'})
        try{authorized.rememberSkin(res,value)}catch{return send({error:'Could not save the admin skin.'})}
        if(owner){
          owner.skin=value||owner.original.skin
          owner.alternate=!value&&owner.original.alternate
        }
        return send({ok:true})
      }
      if(!owner)return send({error:'Join the room first.'})
      if(command==='pauseAI'){
        if(typeof value!=='boolean'||phase==='finished')return send({error:'Choose AI behavior before or during a race.'})
        aiPaused=value
      }else if(command==='boost'){
        if(![false,true,.5,1,1.25,1.5,1.75].includes(value)||phase==='finished')return send({error:'Choose a valid rarity before or during a race.'})
        rareBoost=value===1?false:value
      }else if(command==='gift'){
        const recipient=[...room.values()].find(p=>p.seat===value?.seat)
        if(!recipient||recipient===owner)return send({error:'Choose another connected player.'})
        if(recipient.gifts.length>=20)return send({error:'Wait for this player to receive their gifts.'})
        const {kind,amount}=value
        if(kind==='tokens'){
          if(!Number.isInteger(amount)||amount<1||amount>race.tokenLimit)return send({error:'Choose 1 to 15,000 tokens.'})
        }else if(kind==='skin'){
          if(typeof amount!=='string'||!Object.hasOwn(race.prices,amount))return send({error:'Choose a regular shop skin.'})
          if(recipient.gifts.some(g=>g.amount===amount))return send({error:'That skin is already on the way.'})
        }else return send({error:'Unknown gift.'})
        recipient.gifts.push({id:randomUUID(),kind,amount})
      }else if(command==='start'){
        if(phase!=='waiting'||room.size<2)return send({error:'Wait for two players in the lobby.'})
        countdown(race.difficulty(msg.difficulty))
      }else if(command==='end'){
        if(!['playing','countdown'].includes(phase))return send({error:'No active race.'})
        reset(true)
      }else if(command==='kick'){
        const target=[...room.entries()].find(([,player])=>player.id===value)
        if(!target||target[1]===owner)return send({error:'Choose another player.'})
        const victim=target[0]
        room.delete(victim)
        kicked.add(victim)
        setTimeout(()=>kicked.delete(victim),60000).unref()
      }else if(command==='tokens'&&(Number.isSafeInteger(value)||typeof value==='string')&&/^\d+$/.test(value)&&BigInt(value)>0n){
        owner.coinsEarned=race.tokenValue(BigInt(owner.coinsEarned)+BigInt(value))
      }else if(command==='time'&&Number.isInteger(value)&&value>=1&&value<=600&&phase==='playing'){
        endsAt+=value*1000
      }else if(command==='fruit'&&Number.isInteger(value)&&fruitRules.tiers[value]&&phase==='playing'){
        fruit.shift()
        spawn(value)
      }else return send({error:'Check the command and make sure the race is running.'})
      return send({ok:true})
    }
    if(kicked.has(key))return send({removed:true})
    if(msg?.join){
      if(room.size>=10)return send({error:'Room full · 10 players'})
      key=randomUUID()
      const used=new Set([...room.values()].map(p=>p.id))
      let id=0
      while(used.has(id))id++
      const p={id,name:race.nickname(msg.name)||race.defaultNames[id],alternate:msg.alternate===true,skin:skins.has(msg.skin)?msg.skin:'Fox'}
      p.original={skin:p.skin,alternate:p.alternate}
      if(Object.hasOwn(race.ownerSkins,msg.ownerSkin)&&msg.ownerSkin===authorized.savedSkin(req)){
        p.skin=msg.ownerSkin
        p.alternate=false
        p.admin=true
      }
      p.seat=randomUUID()
      p.gifts=[]
      p.coinsEarned=0
      p.vaults=0
      p.health=race.runHealth(msg.health)
      p.completed=new Set(Object.keys(race.durations).filter(level=>Array.isArray(msg.completed)&&msg.completed.includes(level)))
      place(p)
      room.set(key,p)
    }
    const p=room.get(key)
    if(!p)return send({error:'Disconnected'})
    p.title=typeof msg.title==='string'&&Object.hasOwn(race.titles,msg.title)?msg.title:''
    if(msg.leave){room.delete(key);return send({})}
    if(p.gifts.length&&msg.giftAck===p.gifts[0].id)p.gifts.shift()
    p.seen=Date.now()
    p.dx=Math.sign(Number(msg.dx)||0)
    p.dz=Math.sign(Number(msg.dz)||0)
    const players=[...room.values()].map(({id,seat,name,title,x,z,level,score,angle,moving,skin,alternate,health})=>({id,seat,name,title,x,z,level,score,angle,moving,skin,alternate,health}))
    const remaining=phase==='playing'?Math.max(0,endsAt-Date.now()):phase==='finished'?finalTime:race.durations[difficulty]
    send({key,id:p.id,beatAdmin:p.beatAdmin,gift:p.gifts[0],coinsEarned:p.coinsEarned,vaults:p.vaults,highlight:p.highlight,bots,aiPaused,phase,winner,difficulty,rareBoost,autoNext,remaining,seconds:Math.ceil((deadline-Date.now())/1000),players,fruit})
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






