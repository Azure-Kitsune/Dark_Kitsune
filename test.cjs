const server=require('./server.cjs')
const assert=require('node:assert/strict')
const race=require('./race.js')
assert.deepEqual(Object.values(race.durations).map(ms=>race.clock(ms)),['10:00','05:00','03:00','03:00'])
assert.equal(race.clock(1),'00:01')
assert.equal(race.clock(-1),'00:00')
const a={id:0,level:2,score:5}
assert.equal(race.winner([a,{id:1,level:1,score:45}]),0)
assert.equal(race.winner([a,{id:1,level:2,score:10}]),1)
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
  previousSpeed=bot.x-start
  target.x=bot.x
  race.hunt([bot],[target],.1,[{level:1}],()=>{})
  assert.equal(bot.level,level)
  assert.ok(bot.wait<previousWait && bot.wait>0)
  previousWait=bot.wait
}
console.log('Hacker speed and cooldown passed for all 10 levels')
race.durations.Hacker=1500
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
server.listen(0,'127.0.0.1',async()=>{
  const url='http://127.0.0.1:'+server.address().port
  async function play(msg){
    return (await fetch(url+'/play',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(msg)})).json()
  }
  try{
    const clients=await Promise.all(Array.from({length:10},(_,i)=>play({join:true,skin:i?'Mare':'Kitsune'})))
    assert.equal(new Set(clients.map(c=>c.id)).size,10)
    assert.match((await play({join:true})).error,/full/)
    const first=await play({key:clients[0].key,start:true,difficulty:'Hacker'})
    assert.equal(first.phase,'countdown')
    assert.equal(first.players.length,10)
    const owner=first.players.find(p=>p.id===clients[0].id)
    assert.equal(owner.skin,'Kitsune')
    assert.equal(first.bots.length,2)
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
    assert.equal((await play({join:true})).id,clients[4].id)
    assert.ok(state.remaining>0&&state.remaining<race.durations.Hacker)
    await wait(state.remaining+150)
    const end=await play({key:clients[0].key})
    assert.equal(end.phase,'finished')
    assert.equal(end.remaining,0)
    assert.equal(end.winner,race.winner(end.players))
    console.log('Timer and timeout winner passed')
    console.log('Ten players, room limit, countdown, movement and rejoining passed')
  }finally{server.close()}
})





