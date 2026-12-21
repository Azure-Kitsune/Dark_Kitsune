const server=require('./server.cjs')
const assert=require('node:assert/strict')
const race=require('./race.js')
const fruits=require('./fruits.js')
assert.equal(fruits.tydzyChance,.00001)
const distribution=fruits.tiers.map(()=>0)
for(let i=0;i<100000;i++)distribution[fruits.roll((i+.5)/100000)]++
assert.deepEqual(distribution,[44999,25000,14000,9000,4000,2000,1000,1])
for(const size of [22,32]){
  const slots=[]
  fruits.seed(size,type=>slots.push(type),()=>slots.length===3?0:.5)
  assert.equal(slots.length,size)
  assert.equal(slots.filter(type=>type===fruits.tydzy).length,1)
}
for(const skin of Object.keys(race.abilities)){
  const player={skin,health:210,level:1}
  race.resetAbility(player)
  for(let level=1;level<=10;level++){
    player.score=level*5
    const cleared=race.pickup(player,fruits.tydzy,fruits.points[fruits.tydzy])
    assert.equal(cleared,level===10)
    assert.equal(player.level,Math.min(10,level+1))
    assert.equal(player.score,level===10?500:0)
    assert.equal(player.health,210)
  }
}
console.log('Tydzy odds and instant level clears passed for every skin')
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
console.log('All 20 skin abilities passed')
assert.deepEqual(Object.values(race.durations).map(ms=>race.clock(ms)),['10:00','05:00','03:00','03:00','02:00'])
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
  async function play(msg){
    return (await fetch(url+'/play',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(msg)})).json()
  }
  try{
    const skins=['Computer','AI','Fruit','Fire','Glitch','ChatGPT','Panther','Tiger','Cheetah','VEX IQ Robot']
    const clients=await Promise.all(skins.map(skin=>play({join:true,skin})))
    assert.equal(new Set(clients.map(c=>c.id)).size,10)
    assert.match((await play({join:true})).error,/full/)
    const first=await play({key:clients[0].key,start:true,difficulty:'Hacker'})
    assert.equal(first.phase,'countdown')
    assert.equal(first.players.length,10)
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
    const guest=await play({join:true})
    await play({key:host.key,start:true,difficulty:'Impossible'})
    const impossible=await play({key:guest.key})
    assert.equal(impossible.difficulty,'Impossible')
    assert.equal(impossible.remaining,120000)
    assert.deepEqual(impossible.bots.map(b=>b.multiplier),[3,3])
    assert.ok(impossible.players.every(p=>p.health===500))
    console.log('Impossible LAN settings passed')
  }finally{server.close()}
})





