'use strict'
const race = {
  playerSpeed:10,
  maxHealth:500,
  touchDamage:10,
  runHealth(value){
    return Number.isInteger(value)&&value>0&&value<=this.maxHealth?value:this.maxHealth
  },
  resetHealth(p,remaining){
    p.health=this.runHealth(remaining)
    p.touching=new Set()
  },
  checkContact(p,bots,position=p){
    const before=p.health
    for(const bot of bots){
      const distance=Math.hypot(position.x-bot.x,position.z-bot.z)
      if(distance>1.25)p.touching.delete(bot)
      if(distance<=1.15&&!p.touching.has(bot)){
        p.touching.add(bot)
        p.health=Math.max(0,p.health-this.touchDamage)
      }
    }
    return before-p.health
  },
  defaultNames:['Ember','Frost','Jade','Rose','Sun','Lilac','Snow','Ruby','Ocean','Lime'],
  nickname(value){
    if(typeof value!=='string')return ''
    return value.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu,'').trim().replace(/\s+/g,' ').slice(0,16).replace(/[\uD800-\uDBFF]$/,'').trim()
  },
  ownerSkins:{
    'Sovereign Kitsune':'+10 points per scoring fruit',
    'Comet Kitsune':'+25% running speed',
    'Nebula Kitsune':'Collect fruit from 50% farther away'
  },
  abilities:{
    Fox:'+3 points per fruit',
    Kitsune:'Collect fruit from 35% farther away',
    'Azure Kitsune':'+30% speed for 2 seconds after each fruit',
    'Dark Kitsune':'Keep up to 40 extra points when leveling up',
    'Rainbow Kitsune':'+6 points when you switch fruit colors',
    Mare:'+15% speed all the time',
    Wolf:'+3% speed per level gained',
    Panther:'+25% speed when moving diagonally',
    Tiger:'+15 points every fourth fruit',
    Rabbit:'+35% speed near the arena edges',
    Panda:'+10 points per Common fruit',
    'VEX IQ Robot':'+20% speed moving up, down, left or right',
    Human:'+5 points for Rare or better scoring fruit',
    Cheetah:'+50% speed for 2 seconds every third fruit',
    Glitch:'Double points every fifth fruit',
    ChatGPT:'+8 points for repeating a fruit color',
    Computer:'+12 points for Rare and Epic fruit',
    AI:'+5% pickup range per level gained',
    Fruit:'+10 points every second fruit',
    Fire:'+30% speed from halfway through each level',
    'Mint Fox':'+6 points per Common or Rare fruit',
    'Storm Wolf':'+40% speed for 1 second after each fruit',
    'Solar Kitsune':'+20% pickup range and +2 points per fruit',
    'Royal Kitsune':'+15 points for Epic or higher scoring fruit',
    'Mutated Kitsune':'Every 3rd fruit boosts speed and reach by 30% for 2s'
  },
  prices:{
    'Mint Fox':15,'Storm Wolf':35,'Solar Kitsune':65,'Royal Kitsune':100,'Mutated Kitsune':500,
    'alt:Fox':1,'alt:Rabbit':2,'alt:Panda':3,'alt:Wolf':5,'alt:Mare':6,'alt:Tiger':8,
    'alt:Kitsune':10,'alt:Panther':12,'alt:Mint Fox':15,'alt:Cheetah':18,'alt:Glitch':20,
    'alt:Azure Kitsune':25,'alt:Dark Kitsune':30,'alt:Storm Wolf':35,'alt:Rainbow Kitsune':50,
    'alt:Solar Kitsune':65,'alt:Royal Kitsune':100,'alt:Mutated Kitsune':500
  },
  tokenLimit:15000,
  // Keep existing numeric saves compatible and store very large balances exactly.
  tokenValue(total){
    return total<=Number.MAX_SAFE_INTEGER?Number(total):total.toString()
  },
  creditTokens(wallet,amount,admin=false){
    const before=BigInt(wallet.coins)
    let added=BigInt(amount)
    if(added<=0n)return 0
    if(!admin){
      const room=BigInt(this.tokenLimit)-before
      if(room<=0n)return 0
      if(added>room)added=room
    }
    wallet.coins=this.tokenValue(before+added)
    return this.tokenValue(added)
  },
  owns(wallet,skin){
    return Object.hasOwn(this.prices,skin)?wallet.owned.includes(skin):Object.hasOwn(this.abilities,skin)
  },
  buy(wallet,skin){
    const price=this.prices[skin]
    if(!Object.hasOwn(this.prices,skin)||this.owns(wallet,skin)||wallet.coins<price)return false
    wallet.coins=this.tokenValue(BigInt(wallet.coins)-BigInt(price))
    wallet.owned.push(skin)
    return true
  },
  resetAbility(p){
    p.boost=0
    p.lastFruit=null
    p.fruitCount=0
  },
  speed(p,dt,x,z,diagonal){
    const boosted=p.boost>0
    p.boost=Math.max(0,p.boost-dt)
    let bonus=0
    switch(p.skin){
      case 'Mutated Kitsune':
      case 'Azure Kitsune': if(boosted)bonus=.3; break
      case 'Cheetah': if(boosted)bonus=.5; break
      case 'Storm Wolf': if(boosted)bonus=.4; break
      case 'Mare': bonus=.15; break
      case 'Comet Kitsune': bonus=.25; break
      case 'Wolf': bonus=.03*(p.level-1); break
      case 'Fire': if(p.score>=25*p.level)bonus=.3; break
      case 'Panther': if(diagonal)bonus=.25; break
      case 'VEX IQ Robot': if(!diagonal)bonus=.20; break
      case 'Rabbit': if(Math.abs(x)>=11||Math.abs(z)>=5)bonus=.35; break
    }
    return this.playerSpeed*(1+bonus)
  },
  reach(p){
    if(p.skin==='Nebula Kitsune')return 1.12*1.5
    if(p.skin==='Mutated Kitsune'&&p.boost>0)return 1.12*1.3
    if(p.skin==='Solar Kitsune')return 1.12*1.2
    if(p.skin==='AI')return 1.12*(1+.05*(p.level-1))
    return 1.12*(p.skin==='Kitsune'?1.35:1)
  },
  pickup(p,type,points){
    p.fruitCount++
    if(points===null){
      p.lastGain=500-p.score
      p.level=10
      p.score=500
      p.lastFruit=type
      return true
    }
    let bonus=0
    switch(p.skin){
      case 'Fox': bonus=3; break
      case 'Sovereign Kitsune': bonus=10; break
      case 'Mint Fox': if(type<=1)bonus=6; break
      case 'Storm Wolf': p.boost=1; break
      case 'Solar Kitsune': bonus=2; break
      case 'Royal Kitsune': if(type>=2&&points!==null)bonus=15; break
      case 'Human': if(type>0&&points!==null)bonus=5; break
      case 'Glitch': if(p.fruitCount%5===0)bonus=points??0; break
      case 'ChatGPT': if(p.lastFruit===type)bonus=8; break
      case 'Computer': if(type===1||type===2)bonus=12; break
      case 'Fruit': if(p.fruitCount%2===0)bonus=10; break
      case 'Mutated Kitsune':
      case 'Cheetah': if(p.fruitCount%3===0)p.boost=2; break
      case 'Azure Kitsune': p.boost=2; break
      case 'Rainbow Kitsune': if(p.lastFruit!==null&&p.lastFruit!==type)bonus=6; break
      case 'Tiger': if(p.fruitCount%4===0)bonus=15; break
      case 'Panda': if(type===0)bonus=10; break
    }
    p.lastFruit=type
    const goal=p.level*50
    p.lastGain=points+bonus
    p.score+=p.lastGain
    if(p.score<goal)return false
    if(p.level===10)return true
    p.level++
    p.score=p.skin==='Dark Kitsune'?Math.min(40,p.score-goal):0
    return false
  },
  durations: {Easy:600000, OK:300000, Extreme:180000, Hacker:180000, Impossible:120000},
  afterTydzy(current,done){
    const order=Object.keys(this.durations)
    const index=order.indexOf(current)
    return [...order.slice(index+1),...order.slice(0,index)].find(name=>!done.has(name))
  },
  aiSpeed:{Hacker:1,Impossible:3},
  thieves(level){
    const multiplier=this.aiSpeed[level]
    if(!multiplier)return []
    return [[-10,-5],[10,5]].map(([x,z])=>({x,z,angle:0,stolen:0,wait:0,level:1,multiplier}))
  },
  hunt(bots,fruit,dt,players,steal){
    if(!bots.length)return
    let level=bots[0].level
    let leader
    for(const p of players){
      if(p.health===0)continue
      level=Math.max(level,p.level)
      if(!leader||p.level>leader.level||p.level===leader.level&&p.score>leader.score)leader=p
    }
    const speed=(9+.6*(level-1))*bots[0].multiplier
    // Impossible thieves sprint at 3x speed, then leave a short pickup window.
    const extraWait=bots[0].multiplier===this.aiSpeed.Impossible ? .68 : 0
    const cooldown=.22-.02*(level-1)+extraWait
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
  standings(players){
    const sorted=[...players].sort((a,b)=>(a.health===0)-(b.health===0)||b.level-a.level||b.score-a.score||a.id-b.id)
    let rank=1
    return sorted.map((p,i)=>{
      const prev=sorted[i-1]
      if(i&&((prev.health===0)!==(p.health===0)||prev.level!==p.level||prev.score!==p.score))rank=i+1
      return {...p,rank}
    })
  },
  rounds(p){
    return p.level===10&&p.score>=500 ? 10 : p.level-1
  },
  winner(players){
    return [...players].find(p=>p.health>0&&this.rounds(p)===10)?.id??null
  }
}
if(typeof module!=='undefined')module.exports=race










