// Deterministic solo benchmark. Reconsider an eight-direction move every 150 ms.
const race=require('./race.js'),rules=require('./fruits.js')
let seed=73
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function play(){
  const bots=race.thieves('Hacker'),fruit=[],p={x:0,z:0,level:1,score:0}
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  function spawn(type){
    let f
    for(let i=0;i<100;i++){
      f={type,x:27*random()-13.5,z:14.6*random()-7.3}
      if(dist(p,f)>2&&fruit.every(o=>dist(o,f)>2))break
    }
    fruit.push(f)
  }
  rules.seed(22,spawn)
  function remove(f){fruit.splice(fruit.indexOf(f),1);spawn(rules.roll(random()))}
  let angle=0
  for(let i=0;i<7200;i++){
    if(i%6===0){
      let best=Infinity,target
      for(const f of fruit){
        const cost=dist(p,f)/(1+.23*f.type)
        if(cost<best){best=cost;target=f}
      }
      angle=Math.round(Math.atan2(target.z-p.z,target.x-p.x)*4/Math.PI)*Math.PI/4
    }
    p.x=Math.max(-13.8,Math.min(13.8,p.x+.2*Math.cos(angle)))
    p.z=Math.max(-7.5,Math.min(7.5,p.z+.2*Math.sin(angle)))
    const f=fruit.find(o=>dist(p,o)<1.12)
    if(f){
      p.score+=rules.points[f.type]
      remove(f)
      if(p.score>=p.level*50){
        if(p.level===10)return 'cleared'
        p.level++;p.score=0
      }
    }
    race.hunt(bots,fruit,.025,[p],remove)
  }
  return p.level
}
const totals={}
for(let i=0;i<Number(process.argv[2]||20);i++){const level=play();totals[level]=(totals[level]||0)+1}
console.log(totals)

