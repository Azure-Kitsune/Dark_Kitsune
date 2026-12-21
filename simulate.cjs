// Deterministic solo benchmark. Reconsider an eight-direction move every 150 ms.
const race=require('./race.js'),rules=require('./fruits.js')
const mode=race.difficulty(process.argv[3]||'Hacker')
const skins=Object.keys(race.abilities)
let seed=Number(process.argv[4]||73)
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function play(skin){
  const bots=race.thieves(mode),fruit=[],p={x:0,z:0,level:1,score:0,skin}
  race.resetAbility(p)
  race.resetHealth(p)
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  function spawn(type){
    let f
    for(let i=0;i<100;i++){
      f={type,x:27*random()-13.5,z:14.6*random()-7.3}
      if(dist(p,f)>2&&fruit.every(o=>dist(o,f)>2))break
    }
    fruit.push(f)
  }
  rules.seed(22,spawn,random)
  function remove(f){fruit.splice(fruit.indexOf(f),1);spawn(rules.roll(random()))}
  let angle=0
  for(let i=0;i<race.durations[mode]/25;i++){
    if(i%6===0){
      let best=Infinity,target
      for(const f of fruit){
        const cost=dist(p,f)/(1+.23*f.type)
        if(cost<best){best=cost;target=f}
      }
      angle=Math.round(Math.atan2(target.z-p.z,target.x-p.x)*4/Math.PI)*Math.PI/4
    }
    const step=.025*race.speed(p,.025,p.x,p.z,Math.abs(Math.sin(2*angle))>.5)
    p.x=Math.max(-13.8,Math.min(13.8,p.x+step*Math.cos(angle)))
    p.z=Math.max(-7.5,Math.min(7.5,p.z+step*Math.sin(angle)))
    for(const f of fruit.filter(o=>dist(p,o)<race.reach(p))){
      if(race.pickup(p,f.type,rules.points[f.type],mode))return 'cleared'
      remove(f)
    }
    race.hunt(bots,fruit,.025,[p],remove)
    race.checkContact(p,bots)
    if(!p.health)return p.level
  }
  return p.level
}
const totals={}
for(let i=0;i<Number(process.argv[2]||20);i++){const level=play(skins[i%skins.length]);totals[level]=(totals[level]||0)+1}
const runs=Object.values(totals).reduce((a,b)=>a+b,0)
console.log(mode,totals)
console.log((totals.cleared||0)+' of '+runs+' solo runs cleared ('+((totals.cleared||0)*100/runs).toFixed(2)+'%)')

