if(lan){
  const hud=$('#hud'),hint=$('#hint')
  hud.className='room'
  hud.replaceChildren()
  $('nav').innerHTML='<span id="count"></span><button id="start">Start race</button><button id="exit">Leave</button>'
  const start=$('#start')
  start.disabled=true
  let key,begin=false,leaving=false
  start.onclick=()=>{begin=true;start.blur()}
  $('#exit').onclick=()=>location.hash=''
  for(const p of players)p.g.visible=false
  const marker=mesh(scene,cone,'ffffff',0,3,0,.62,.65,.62)
  marker.rotation.z=Math.PI
  marker.visible=false
  const post=msg=>fetch('/play',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(msg),keepalive:!!msg.leave})
  onpagehide=()=>{leaving=true;if(key)post({key,leave:true})}
  onpageshow=e=>{if(e.persisted)location.reload()}
  const held=(a,b)=>Number(keys.has('Key'+a)||keys.has('Arrow'+b))
  function display(s){
    bots=s.bots
    const count=s.players.length
    $('#count').textContent=count+' / 10'
    start.disabled=count<2
    start.hidden=s.phase!=='waiting'
    if(s.phase==='waiting')showTimer(race.durations[difficulty])
    else showTimer(s.remaining,s.difficulty)
    const result=(s.remaining===0?'Time’s up! ':'')+(s.winner===null?'Draw!':names[s.winner]+' wins!')
    const status={waiting:count<2?'Waiting for another player':'Start to use your difficulty for everyone',countdown:'Race starts in '+s.seconds,playing:'WASD or arrows · Clear level 10 to win',finished:result+' Next lobby in '+s.seconds}
    if(bots.length)status.playing=stolenText(bots)
    hint.textContent='You are '+names[s.id]+' · '+status[s.phase]
    const rows=s.players.sort((a,b)=>b.level-a.level||b.score-a.score).map(p=>{
      const c='#'+colors[p.id],mine=p.id===s.id
      return '<div style="border:1px solid '+(mine?c:'transparent')+'"><b style="color:'+c+'">'+names[p.id]+'</b> Lv '+p.level+' · '+p.score+'/'+(50*p.level)+'</div>'
    }).join('')
    if(hud.dataset.rows!==rows){hud.innerHTML=rows;hud.dataset.rows=rows}
    for(const p of players){
      p.target=s.players.find(o=>o.id===p.id)
      if(p.target)dress(p,p.target.skin||'Fox')
      if(p.target&&!p.g.visible)p.g.position.set(p.target.x,0,p.target.z)
      p.g.visible=!!p.target
    }
    for(const item of [...fruits])if(!s.fruit.some(f=>f.id===item.id)){
      scene.remove(item.g)
      fruits.splice(fruits.indexOf(item),1)
    }
    for(const f of s.fruit)if(!fruits.some(o=>o.id===f.id))spawn(f.type,f)
    marker.visible=true
    marker.owner=players[s.id]
  }
  window.drawRoom=now=>{
    drawThieves(bots,now/1000)
    for(const item of fruits)item.f.position.y=.68+.1*Math.sin(now*.003+item.g.position.x)
    for(const p of players)if(p.target){
      const o=p.target,pos=p.g.position,k=1-Math.exp(-(now-last)/42)
      pos.x+=(o.x-pos.x)*k
      pos.z+=(o.z-pos.z)*k
      p.body.rotation.y=o.angle
      animatePlayer(p,now/1000,o.moving)
    }
    if(marker.owner)marker.position.copy(marker.owner.g.position).y=2.8+.13*Math.sin(now*.005)
  }
  async function poll(){
    if(leaving)return
    try{
      const response=await post({key,join:!key,...outfits[0],start:begin,difficulty,dx:held('D','Right')-held('A','Left'),dz:held('S','Down')-held('W','Up')})
      const s=await response.json()
      if(s.error){
        hint.textContent=s.error+' · Retrying…'
        key=null
        return setTimeout(poll,2000)
      }
      key=s.key
      begin=false
      display(s)
    }catch(err){
      hint.textContent='Connection lost · Retrying…'
      return setTimeout(poll,1000)
    }
    setTimeout(poll,45)
  }
  poll()
}




