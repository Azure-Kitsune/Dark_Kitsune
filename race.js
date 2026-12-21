'use strict'
const race = {
  playerSpeed:10,
  durations: {Easy:600000, OK:300000, Extreme:180000, Hacker:180000},
  thieves(level){
    if(level!=='Hacker')return []
    return [[-10,-5],[10,5]].map(([x,z])=>({x,z,angle:0,stolen:0,wait:0,level:1}))
  },
  hunt(bots,fruit,dt,players,steal){
    if(!bots.length)return
    let level=bots[0].level
    let leader
    for(const p of players){
      level=Math.max(level,p.level)
      if(!leader||p.level>leader.level||p.level===leader.level&&p.score>leader.score)leader=p
    }
    const speed=9+.6*(level-1)
    const cooldown=.22-.02*(level-1)
    const claimed=new Set()
    for(const bot of bots){
      bot.level=level
      bot.wait=Math.max(0,bot.wait-dt)
      if(bot.wait)continue
      let best=Infinity,target
      for(const f of fruit){
        if(claimed.has(f))continue
        const distance=Math.hypot(f.x-bot.x,f.z-bot.z)
        // One thief hunts high-value fruit. The other intercepts the leader.
        const cost=bot===bots[1]&&leader
          ? distance*.15+Math.hypot(f.x-leader.x,f.z-leader.z)/(1+.22*f.type)
          : distance/(1+.38*f.type*f.type)
        if(cost<best){best=cost;target=f}
      }
      if(!target)continue
      claimed.add(target)
      const dx=target.x-bot.x,dz=target.z-bot.z
      const distance=Math.hypot(dx,dz)
      bot.angle=Math.atan2(dx,dz)
      if(distance<=1.15){
        steal(target)
        bot.stolen++
        bot.wait=cooldown
      }else{
        const step=Math.min(distance,speed*dt)/distance
        bot.x+=dx*step
        bot.z+=dz*step
      }
    }
  },
  difficulty(value){
    return typeof value==='string' && Object.hasOwn(this.durations,value) ? value : 'Easy'
  },
  clock(ms){
    const seconds=Math.max(0,Math.ceil(ms/1000))
    return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
  },
  winner(players){
    const [first,second]=[...players].sort((a,b)=>b.level-a.level||b.score-a.score)
    return second&&first.level===second.level&&first.score===second.score ? null : first.id
  }
}
if(typeof module!=='undefined')module.exports=race










