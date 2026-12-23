const fs=require('node:fs')
const path=require('node:path')
const profile=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'kitsune-test-'))
process.env.LOCALAPPDATA=profile
process.on('exit',()=>fs.rmSync(profile,{recursive:true,force:true}))
require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'admin-key.cjs')])
const ownerCode=fs.readFileSync(path.join(profile,'.dark-kitsune','owner.txt'),'utf8')
const server=require('./server.cjs')
const assert=require('node:assert/strict')
const authorized=require('./admin-key.cjs')
const lanRequest={
  socket:{remoteAddress:'192.168.1.14',localAddress:'192.168.1.10',localPort:8080},
  headers:{host:'192.168.1.10:8080',origin:'http://192.168.1.10:8080'}
}
assert.equal(authorized(lanRequest),false)
lanRequest.headers['x-kitsune-owner']='0'.repeat(32)
assert.equal(authorized(lanRequest),false)
lanRequest.headers['x-kitsune-owner']=ownerCode
assert.equal(authorized(lanRequest),true)
lanRequest.headers.origin='http://other.invalid'
assert.equal(authorized(lanRequest),false)
lanRequest.headers.host='other.invalid'
assert.equal(authorized(lanRequest),false)
const race=require('./race.js')
const fruits=require('./fruits.js')
const contestant={racing:true},opponent={racing:true,name:'Admin'}
assert.equal(race.beatAdmin(contestant,[contestant,opponent]),false)
opponent.admin=true
assert.equal(race.beatAdmin(opponent,[contestant,opponent]),false)
assert.equal(race.beatAdmin({racing:false},[opponent]),false)
assert.equal(race.beatAdmin(contestant,[opponent]),true)
assert.deepEqual(race.winTitles('solo','Easy',false,true),['First Victory'])
assert.ok(race.winTitles('duo','Easy',false,true).includes('Admin Slayer'))
const unlocks=new Set(['solo','duo','multi'].flatMap(mode=>
  [...Object.keys(race.durations),...Object.keys(race.bonusLevels)].flatMap(level=>race.winTitles(mode,level,true,true))))
assert.deepEqual(unlocks,new Set(Object.keys(race.titles)))
assert.equal(race.bonusTarget('Rush',0),null)
assert.equal(race.bonusTarget('Hunt',7),fruits.tiers.indexOf('God'))
assert.deepEqual(Array.from({length:12},(_,i)=>race.bonusTarget('Rainbow',i)),[0,1,2,3,4,5,0,1,2,3,4,5])
assert.equal(Object.keys(race.durations).length,6)
assert.equal(race.afterTydzy('Impossible',new Set(['Impossible'])),'Nearly Impossible')
assert.equal(race.clock(race.durations['Nearly Impossible']),race.clock(60000))
assert.equal(fruits.spawnChance('Nearly Impossible'),fruits.tydzyChance)
for(const factor of [.5,1.25,1.5,1.75]){
  const counts=fruits.chances.map(()=>0)
  for(let i=0;i<100000;i++)counts[fruits.roll((i+.5)/100000,'Impossible',factor)]++
  assert.deepEqual(counts,fruits.odds('Impossible',factor).map(rate=>Math.round(rate*1000)))
  assert.equal(fruits.odds('Easy',factor).at(-1),.001*factor)
}
assert.equal(fruits.tydzyChance,.00001)
const distribution=fruits.chances.map(()=>0)
for(let i=0;i<100000;i++)distribution[fruits.roll((i+.5)/100000)]++
assert.deepEqual(distribution,[44999,25000,14000,9000,4000,2000,1000,1])
const impossibleRolls=fruits.chances.map(()=>0)
for(let i=0;i<100000;i++)impossibleRolls[fruits.roll((i+.5)/100000,'Impossible')]++
assert.deepEqual(impossibleRolls,[44100,25000,14000,9000,4000,2000,1000,900])
for(const difficulty of ['Easy','OK','Extreme','Hacker'])assert.equal(fruits.spawnChance(difficulty),.00001)
for(const size of [22,32]){
  const opening=[]
  fruits.seed(size,type=>opening.push(type),()=>opening.length===0 ? 0.00899 : 0.009,'Impossible')
  assert.equal(opening.filter(type=>type===fruits.tydzy).length,1)
  const slots=[]
  fruits.seed(size,type=>slots.push(type),()=>slots.length===3?0:.5)
  assert.equal(slots.length,size)
  assert.equal(slots.filter(type=>type===fruits.tydzy).length,1)
}
for(const skin of Object.keys(race.abilities)){
  const player={skin,health:210,level:1}
  race.resetAbility(player)
  for(let level=1;level<=10;level++){
    player.level=level
    player.score=level*5
    const cleared=race.pickup(player,fruits.tydzy,fruits.points[fruits.tydzy])
    assert.equal(cleared,true)
    assert.equal(player.level,10)
    assert.equal(player.score,500)
    assert.equal(player.health,210)
  }
}
assert.equal(race.afterTydzy('Easy',new Set(['Easy'])),'OK')
assert.equal(race.afterTydzy('OK',new Set(['OK'])),'Extreme')
assert.equal(race.afterTydzy('Easy',new Set(['Easy','OK'])),'Extreme')
assert.equal(race.afterTydzy('Impossible',new Set(Object.keys(race.durations))),undefined)
console.log('Tydzy odds and difficulty clears passed for every skin')
const target={x:0,z:0,level:10,score:50,id:1}
const attackers=[{x:0,z:0},{x:3,z:0}]
race.resetHealth(target)
assert.equal(target.health,500)
assert.equal(race.checkContact(target,attackers),10)
assert.equal(target.health,490)
for(let i=0;i<100;i++)assert.equal(race.checkContact(target,attackers),0)
attackers[1].x=0
assert.equal(race.checkContact(target,attackers),10)
for(let i=0;i<25;i++){
  target.x=4
  race.checkContact(target,attackers)
  target.x=0
  race.checkContact(target,attackers)
}
assert.equal(target.health,0)
assert.equal(race.winner([target]),null)
assert.equal(race.winner([target,{id:2,health:10,level:1,score:0}]),null)
race.resetHealth(target)
assert.equal(race.checkContact(target,[]),0)
assert.equal(race.checkContact(target,attackers),20)
assert.equal(target.health,480)
race.resetHealth(target,target.health)
assert.equal(target.health,480)
assert.equal(race.runHealth(510),500)
console.log('AI contact, separation, elimination and health reset passed')
function racer(skin,level=1){
  const player={skin,level,score:0}
  race.resetAbility(player)
  return player
}
function scoreFor(skin,types){
  const player=racer(skin,5)
  for(const type of types)race.pickup(player,type,require('./fruits.js').points[type])
  return player.score
}
assert.equal(scoreFor('Fox',[0,1]),21)
assert.equal(scoreFor('Rainbow Kitsune',[0,0,1,0]),37)
assert.equal(scoreFor('Tiger',[0,0,0,0]),35)
assert.equal(scoreFor('Panda',[0,1]),25)
assert.equal(race.reach(racer('Kitsune')),1.12*1.35)
const dark=racer('Dark Kitsune')
race.pickup(dark,5,100)
assert.equal(dark.level,2)
assert.equal(dark.score,40)
race.pickup(dark,4,50)
race.pickup(dark,2,15)
assert.equal(dark.score,5)
const azure=racer('Azure Kitsune')
race.pickup(azure,0,5)
assert.equal(race.speed(azure,1,0,0,false),13)
assert.equal(race.speed(azure,1,0,0,false),13)
assert.equal(race.speed(azure,0,0,0,false),10)
race.pickup(azure,1,10)
race.resetAbility(azure)
assert.deepEqual([azure.boost,azure.lastFruit,azure.fruitCount],[0,null,0])
assert.equal(race.speed(racer('Mare'),0,0,0,false),11.5)
assert.equal(race.speed(racer('Wolf',10),0,0,0,false),12.7)
assert.equal(race.speed(racer('Rabbit'),0,11,0,false),13.5)
assert.equal(race.speed(racer('Rabbit'),0,0,0,false),10)
assert.equal(race.speed(racer('Panther'),0,0,0,true),12.5)
assert.equal(race.speed(racer('Panther'),0,0,0,false),10)
assert.equal(race.speed(racer('VEX IQ Robot'),0,0,0,false),12)
assert.equal(race.speed(racer('VEX IQ Robot'),0,0,0,true),10)
assert.equal(scoreFor('Human',[0,1,2]),40)
const cheetah=racer('Cheetah')
for(let i=1;i<=3;i++){
  race.pickup(cheetah,0,5)
  assert.equal(race.speed(cheetah,0,0,0,true),i===3?15:10)
}
race.speed(cheetah,2,0,0,true)
assert.equal(race.speed(cheetah,0,0,0,true),10)
assert.equal(scoreFor('Glitch',[0,0,0,0,1]),40)
assert.equal(scoreFor('ChatGPT',[0,0,1,1]),46)
assert.equal(scoreFor('ChatGPT',[0,1,0]),20)
assert.equal(scoreFor('Computer',[0,1,2,3]),74)
assert.equal(scoreFor('Fruit',[0,0,0,0]),40)
assert.equal(race.reach(racer('AI')),1.12)
assert.equal(race.reach(racer('AI',10)),1.12*1.45)
const fire=racer('Fire')
race.pickup(fire,3,20)
assert.equal(race.speed(fire,0,0,0,false),10)
race.pickup(fire,0,5)
assert.equal(race.speed(fire,0,0,0,false),13)
race.pickup(fire,4,50)
assert.equal(race.speed(fire,0,0,0,false),10)
assert.equal(scoreFor('Mint Fox',[0,1,2]),42)
assert.equal(scoreFor('Royal Kitsune',[1,2,3]),75)
assert.equal(scoreFor('Solar Kitsune',[0,1]),19)
assert.equal(race.reach(racer('Solar Kitsune')),1.12*1.2)
const storm=racer('Storm Wolf')
race.pickup(storm,0,5)
assert.equal(race.speed(storm,1,0,0,false),14)
assert.equal(race.speed(storm,0,0,0,false),10)
assert.deepEqual(fruits.coins,[0,0,0,1,2,3,6,12,15,35,25,100000])
const vaultWallet={coins:15000}
assert.equal(race.creditTokens(vaultWallet,fruits.coins[fruits.vault],true),100000)
assert.equal(vaultWallet.coins,115000)
assert.equal(race.creditTokens(vaultWallet,1),0)
assert.equal(Object.keys(race.abilities).filter(s=>race.owns({owned:[]},s)).length,20)
assert.equal(Object.keys(race.collectionSkins).length,100)
for(const [skin,{ability,theme}] of Object.entries(race.collectionSkins)){
  assert.equal(race.owns({owned:[]},skin),false)
  assert.equal(race.prices[skin],100)
  assert.ok(race.abilities[skin].includes(race.abilities[ability]))
  assert.ok(race.abilities[skin].includes(race.themeAbilities[theme]))
  const player={skin,level:9,score:0}
  race.resetAbility(player)
  const base={...player,skin:ability}
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,skin)
  for(const type of [0,1,2,0,0,0]){
    for(const actor of [player,base])race.pickup(actor,type,fruits.points[type])
    const count=player.fruitCount
    const scores={Blossom:12,Orchard:count>=2?14:0,Amethyst:count>=3?40:count===2?20:0,Honeycomb:count===6?30:0,Stardust:9*Math.min(count-1,2)}
    assert.equal(player.score-base.score,scores[theme]||0,skin)
    const speeds={Inferno:count>=3?.35:0,Lagoon:.3,Circuit:count>=4?.55:0}
    near(race.speed(player,.01,0,0,true)-race.speed(base,.01,0,0,true),race.playerSpeed*(speeds[theme]||0))
    near(race.reach(player)-race.reach(base),1.12*(theme==='Glacier'?.45:theme==='Eclipse'?.3:0))
  }
  race.speed(player,4,0,6,false)
  player.level=base.level=10
  near(race.speed(player,.01,0,6,false),race.speed(base,.01,0,6,false))
  near(race.reach(player),race.reach(base))
}
assert.equal(Object.keys(race.prices).length,123)
const starfire=racer('Starfire Kitsune')
assert.ok(Object.hasOwn(race.ownerSkins,starfire.skin))
assert.equal(race.prices[starfire.skin],undefined)
assert.equal(race.owns({owned:[starfire.skin]},starfire.skin),false)
assert.equal(race.speed(starfire,.01,0,0,false),2*race.playerSpeed)
assert.equal(race.reach(starfire),2.24)
race.resetHealth(starfire,250)
assert.equal(race.checkContact(starfire,[{x:0,z:0}],{x:0,z:0}),0)
race.pickup(starfire,4,50)
assert.deepEqual([starfire.lastGain,starfire.level,starfire.score,starfire.health],[150,2,75,250])
const capped={coins:14998,owned:[]}
assert.equal(race.creditTokens(capped,12),2)
assert.equal(race.creditTokens(capped,100),0)
assert.equal(capped.coins,15000)
assert.ok(race.buy(capped,'Mint Fox'))
assert.equal(race.creditTokens(capped,100),15)
race.creditTokens(capped,'100000000000000000000',true)
assert.ok(race.buy(capped,'Storm Wolf'))
assert.equal(capped.coins,'100000000000000014965')
assert.equal(race.creditTokens(capped,100),0)
assert.equal(capped.coins,'100000000000000014965')
for(const skin of Object.keys(race.ownerSkins)){
  assert.equal(race.owns({owned:[]},skin),false)
  assert.equal(race.buy({owned:[],coins:100000},skin),false)
}
assert.equal(race.speed({skin:'Comet Kitsune',boost:0},.01,0,0,false),12.5)
assert.equal(race.reach({skin:'Nebula Kitsune'}),1.12*1.5)
const sovereign={skin:'Sovereign Kitsune',level:1,score:0,fruitCount:0}
race.pickup(sovereign,0,5)
assert.equal(sovereign.score,15)
for(const [skin,price] of Object.entries(race.prices)){
  const wallet={coins:price-1,owned:[]}
  assert.ok(!race.owns(wallet,skin)&&race.owns(wallet,'Human')&&race.owns(wallet,'VEX IQ Robot'))
  assert.equal(race.buy(wallet,skin),false)
  wallet.coins+=price+1
  assert.ok(race.buy(wallet,skin)&&race.owns(wallet,skin))
  assert.equal(race.buy(wallet,skin),false)
  assert.equal(wallet.coins,price)
}
assert.equal(race.prices['Mutated Kitsune'],500)
const mutant=racer('Mutated Kitsune')
for(let i=0;i<3;i++)race.pickup(mutant,0,5)
assert.equal(race.reach(mutant),1.12*1.3)
assert.equal(race.speed(mutant,2,0,0,false),13)
assert.equal(race.reach(mutant),1.12)
assert.equal(race.speed(mutant,0,0,0,false),10)
console.log('Skin abilities, 100 collection skins, coin rewards and purchases passed')
assert.deepEqual(Object.values(race.durations).map(ms=>race.clock(ms)),['10:00','05:00','03:00','03:00','02:00','01:00'])
assert.equal(race.durations.Impossible,120000)
assert.equal(race.thieves('Impossible').length,2)
assert.equal(race.clock(1),'00:01')
assert.equal(race.clock(-1),'00:00')
const a={id:0,level:2,score:5}
const standings=race.standings([a,{id:1,level:1,score:45},{id:2,level:2,score:5},{id:3,level:2,score:10}])
assert.deepEqual(standings.map(p=>[p.id,p.rank]),[[3,1],[0,2],[2,2],[1,4]])
assert.equal(race.winner([a,{id:1,level:1,score:45}]),null)
const finisher={id:0,skin:'Mare',health:370,level:1,score:0}
race.resetAbility(finisher)
for(let round=1;round<=10;round++){
  assert.equal(race.rounds(finisher),round-1)
  assert.equal(race.winner([finisher]),null)
  assert.equal(race.pickup(finisher,4,round*50),round===10)
  assert.equal(finisher.health,370)
}
assert.equal(race.rounds(finisher),10)
assert.equal(race.winner([finisher]),0)
assert.equal(race.winner([a,{id:1,level:2,score:5}]),null)
assert.deepEqual(race.thieves('Extreme'),[])
const thieves=race.thieves('Hacker')
const targets=thieves.map(b=>({x:b.x+3,z:b.z,type:2}))
for(let i=0;i<40;i++)race.hunt(thieves,targets,.025,[{level:1,x:0,z:0}],item=>targets.splice(targets.indexOf(item),1))
assert.equal(targets.length,0)
assert.deepEqual(thieves.map(b=>b.stolen),[1,1])
let previousSpeed=0,previousWait=Infinity
for(let level=1;level<=10;level++){
  const bot=race.thieves('Hacker')[0]
  const target={x:0,z:bot.z,type:0}
  const start=bot.x
  race.hunt([bot],[target],.1,[{level:1},{level}],()=>assert.fail())
  assert.equal(bot.level,level)
  assert.ok(bot.x-start>previousSpeed)
  const fast=race.thieves('Impossible')[0]
  race.hunt([fast],[target],.1,[{level}],()=>assert.fail())
  assert.ok(Math.abs(fast.x-start-3*(bot.x-start))<1e-8)
  previousSpeed=bot.x-start
  target.x=bot.x
  race.hunt([bot],[target],.1,[{level:1}],()=>{})
  race.hunt([fast],[{x:fast.x,z:fast.z,type:0}],.025,[{level}],()=>{})
  assert.ok(Math.abs(fast.wait-bot.wait-.68)<1e-8)
  assert.equal(bot.level,level)
  assert.ok(bot.wait<previousWait && bot.wait>0)
  previousWait=bot.wait
}
console.log('Hacker cooldown and 3x Impossible speed passed for all 10 levels')
race.durations.Hacker=1500
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
server.listen(0,'127.0.0.1',async()=>{
  const url='http://127.0.0.1:'+server.address().port
  async function admin(key,command,value,difficulty,code=ownerCode){
    const response=await fetch(url+'/admin',{method:'POST',headers:{'Content-Type':'application/json','X-Kitsune-Owner':code},body:JSON.stringify({key,command,value,difficulty})})
    return response.json()
  }
  async function play(msg,cookie=''){
    return (await fetch(url+'/play',{method:'POST',headers:{'Content-Type':'application/json',cookie},body:JSON.stringify(msg)})).json()
  }
  try{
    async function saveSkin(value,code){
      return fetch(url+'/admin',{method:'POST',headers:{'Content-Type':'application/json','X-Kitsune-Owner':code},body:JSON.stringify({command:'skin',value})})
    }
    const skin='Starfire Kitsune'
    const saved=await saveSkin(skin,ownerCode)
    assert.ok((await saved.json()).ok)
    const header=saved.headers.get('set-cookie')
    assert.match(header,/HttpOnly; SameSite=Strict; Max-Age=31536000/)
    assert.ok(!header.includes(ownerCode))
    const cookie=header.split(';')[0]
    const page=async cookie=>(await fetch(url+'/',{headers:{cookie}})).text()
    assert.ok((await page(cookie)).includes('window.savedOwnerSkin="Starfire Kitsune"'))
    assert.ok(!(await page('')).includes('window.savedOwnerSkin'))
    const denied=await fetch(url+'/admin',{method:'POST',headers:{'Content-Type':'application/json',cookie},body:JSON.stringify({command:'unlock'})})
    assert.equal(denied.status,403)
    for(const [token,choice,expected] of [[cookie,skin,skin],['',skin,'Wolf'],[cookie,'Comet Kitsune','Wolf'],[cookie,'','Wolf'],[cookie,skin,skin]]){
      const joined=await play({join:true,skin:'Wolf',ownerSkin:choice},token)
      assert.equal(joined.players.find(p=>p.id===joined.id).skin,expected)
      await play({key:joined.key,leave:true})
    }
    assert.match((await saveSkin('',ownerCode)).headers.get('set-cookie'),/Max-Age=0/)
    console.log('Remembered admin skin, reload, LAN rejoin and access checks passed')
    const skins=['Computer','AI','Fruit','Fire','Glitch','Glacier Stag','Circuit Lynx','Solar Kitsune','Royal Kitsune','Mutated Kitsune']
    const clients=await Promise.all(skins.map(skin=>play({join:true,skin,alternate:skin==='Glitch'})))
    assert.equal(new Set(clients.map(c=>c.id)).size,10)
    assert.match((await play({join:true})).error,/full/)
    const owner=clients[0].key
    assert.equal((await play({key:owner,start:true})).phase,'waiting')
    assert.ok((await admin(owner,'start',null,'Easy','')).error)
    assert.ok((await admin(owner,'start',null,'Hacker')).ok)
    const first=await play({key:owner})
    assert.equal(first.phase,'countdown')
    assert.equal(first.players.length,10)
    assert.deepEqual(first.players.filter(p=>p.alternate).map(p=>p.skin),['Glitch'])
    clients.forEach((client,i)=>assert.equal(first.players.find(p=>p.id===client.id).skin,skins[i]))
    assert.equal(first.bots.length,2)
    assert.ok(first.players.every(p=>p.health===500))
    assert.equal(first.remaining,1500)
    assert.equal((await play({key:clients[1].key,difficulty:'Easy'})).difficulty,'Hacker')
    await wait(3100)
    await Promise.all(clients.map(c=>play({key:c.key,dx:1})))
    await wait(180)
    const state=await play({key:clients[0].key})
    assert.equal(state.phase,'playing')
    assert.ok(state.players.every(p=>p.x>first.players.find(o=>o.id===p.id).x))
    assert.equal(state.fruit.length,32)
    assert.notDeepEqual(state.bots,first.bots)
    await play({key:clients[4].key,leave:true})
    assert.equal(first.players[0].name,race.defaultNames[first.players[0].id])
    const replacement=await play({join:true,skin:'Rainbow Kitsune',name:'  Moon   Fox  ',health:340})
    assert.equal(replacement.players.find(p=>p.id===replacement.id).health,340)
    const nextPoll=await play({key:replacement.key,health:500})
    assert.ok(nextPoll.players.find(p=>p.id===replacement.id).health<=340)
    const observer=await play({key:clients[0].key})
    assert.equal(observer.players.find(p=>p.id===replacement.id).name,'Moon Fox')
    assert.equal(replacement.id,clients[4].id)
    assert.equal(replacement.players.find(p=>p.id===replacement.id).skin,'Rainbow Kitsune')
    assert.ok(state.remaining>0&&state.remaining<race.durations.Hacker)
    await wait(state.remaining+150)
    const end=await play({key:clients[0].key})
    assert.equal(end.phase,'finished')
    assert.equal(end.remaining,0)
    assert.equal(end.winner,null)
    console.log('Timer and no winner on timeout passed')
    console.log('Ten players, room limit, countdown, movement and rejoining passed')
    clients[4]=replacement
    await Promise.all(clients.map(c=>play({key:c.key,leave:true})))
    await wait(100)
    const host=await play({join:true})
    const guest=await play({join:true,skin:'Starfire Kitsune'})
    const seat=guest.players.find(p=>p.id===guest.id).seat
    const gift={seat,kind:'tokens',amount:250}
    assert.ok((await admin(host.key,'gift',gift,null,'')).error)
    assert.ok((await admin(host.key,'gift',{...gift,amount:-1})).error)
    assert.ok((await admin(host.key,'gift',{seat,kind:'skin',amount:'Comet Kitsune'})).error)
    assert.ok((await admin(host.key,'gift',{seat,kind:'skin',amount:'Starfire Kitsune'})).error)
    assert.ok((await admin(host.key,'gift',gift)).ok)
    assert.ok((await admin(host.key,'gift',{seat,kind:'skin',amount:'alt:Wolf'})).ok)
    assert.equal((await play({key:host.key})).gift,undefined)
    const firstGift=(await play({key:guest.key})).gift
    assert.equal(firstGift.amount,250)
    assert.deepEqual((await play({key:guest.key})).gift,firstGift)
    const nextGift=(await play({key:guest.key,giftAck:firstGift.id})).gift
    assert.equal(nextGift.amount,'alt:Wolf')
    assert.equal((await play({key:guest.key,giftAck:nextGift.id})).gift,undefined)
    console.log('Private token and shop gifts passed')
    assert.equal(guest.players.find(p=>p.id===guest.id).skin,'Fox')
    assert.ok((await admin(guest.key,'skin','Comet Kitsune',null,'')).error)
    for(const skin of Object.keys(race.ownerSkins)){
      assert.ok((await admin(host.key,'skin',skin)).ok)
      const view=await play({key:guest.key})
      assert.equal(view.players.find(p=>p.id===host.id).skin,skin)
      assert.equal(view.players.find(p=>p.id===guest.id).skin,'Fox')
    }
    assert.ok((await admin(host.key,'skin','')).ok)
    assert.equal((await play({key:host.key})).players.find(p=>p.id===host.id).skin,'Fox')
    await admin(host.key,'start',null,'Impossible')
    const impossible=await play({key:guest.key})
    assert.equal(impossible.difficulty,'Impossible')
    assert.equal(impossible.remaining,120000)
    assert.deepEqual(impossible.bots.map(b=>b.multiplier),[3,3])
    assert.ok(impossible.players.every(p=>p.health===500))
    console.log('Impossible LAN settings passed')
    await wait(3100)
    assert.ok((await admin(host.key,'tokens',100)).ok)
    assert.ok((await admin(host.key,'time',60)).ok)
    assert.ok((await admin(guest.key,'pauseAI',true,null,'')).error)
    assert.ok((await admin(host.key,'pauseAI',true)).ok)
    const frozen=await play({key:guest.key})
    assert.equal(frozen.aiPaused,true)
    await wait(150)
    const later=await play({key:host.key})
    assert.deepEqual(later.bots,frozen.bots)
    assert.ok(later.remaining<frozen.remaining)
    assert.ok((await admin(host.key,'pauseAI',false)).ok)
    assert.equal((await play({key:guest.key})).aiPaused,false)
    assert.ok((await admin(host.key,'boost',1.75)).ok)
    assert.equal((await play({key:guest.key})).rareBoost,1.75)
    for(let type=fruits.tydzy+1;type<fruits.tiers.length;type++){
      assert.ok((await admin(host.key,'fruit',type,null,'')).error)
      assert.ok((await admin(host.key,'fruit',type)).ok)
      assert.ok((await play({key:guest.key})).fruit.some(f=>f.type===type))
    }
    assert.ok((await admin(host.key,'fruit',fruits.tydzy)).ok)
    const changed=await play({key:host.key})
    assert.ok(changed.coinsEarned>=100&&changed.remaining>120000)
    assert.ok((await admin(host.key,'tokens','99999999999999999999')).ok)
    assert.ok(BigInt((await play({key:host.key})).coinsEarned)>99999999999999999999n)
    assert.ok(changed.fruit.some(f=>f.type===fruits.tydzy))
    assert.ok((await admin(host.key,'end')).ok)
    assert.equal((await play({key:guest.key})).phase,'waiting')
    assert.ok((await admin(host.key,'start',null,'Nearly Impossible')).ok)
    const finalRound=await play({key:guest.key})
    assert.equal(finalRound.difficulty,'Nearly Impossible')
    assert.equal(finalRound.remaining,60000)
    assert.deepEqual(finalRound.bots,[])
    // Give the guest one guaranteed winning pickup after the real countdown.
    const originalReach=race.reach,originalPickup=race.pickup
    try{
      race.reach=p=>p.id===guest.id?100:0
      race.pickup=p=>originalPickup.call(race,p,fruits.tydzy,null)
      await wait(3200)
      const victory=await play({key:guest.key,title:'First Victory'})
      assert.equal(victory.winner,guest.id)
      assert.equal(victory.beatAdmin,true)
      const other=await play({key:host.key,title:'Fake title'})
      assert.ok(!other.beatAdmin)
      assert.equal(other.players.find(p=>p.id===host.id).title,'')
      assert.equal(other.players.find(p=>p.id===guest.id).title,'First Victory')
    }finally{
      race.reach=originalReach
      race.pickup=originalPickup
    }
    console.log('LAN admin victory and leaderboard titles passed')
    assert.ok((await admin(host.key,'kick',guest.id)).ok)
    assert.ok((await play({key:guest.key})).removed)
    console.log('Owner controls passed')
  }finally{server.close()}
})





