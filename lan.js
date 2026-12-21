if(lan){
  const hud=$('#hud'),hint=$('#hint')
  hud.className='room'
  hud.innerHTML=`<details open>
    <summary>Leaderboard <span id="myRank"></span><span class="rounds"></span><div class="health" hidden></div></summary>
    <table aria-label="Live multiplayer standings">
      <thead><tr><th>Rank</th><th>Player</th><th>Level</th><th>Points / Goal</th><th id="hpColumn" hidden>HP</th></tr></thead>
      <tbody></tbody>
    </table>
  </details>`
  const board=hud.querySelector('details'),body=hud.querySelector('tbody')
  let previousPhase,defeated=false
  const run=runs[0]
  let resetRun=false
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
    const phaseChanged=previousPhase!==s.phase
    if(phaseChanged&&s.phase==='waiting'){
      stopHighlight()
      clearHighlights()
    }
    for(const p of s.players)names[p.id]=p.name||race.defaultNames[p.id]
    bots=s.bots
    const count=s.players.length
    $('#count').textContent=count+' / 10'
    start.disabled=count<2
    start.hidden=s.phase!=='waiting'
    if(s.phase==='waiting')showTimer(race.durations[difficulty])
    else showTimer(s.remaining,s.difficulty)
    const result=s.winner===null?(s.remaining===0?'Time’s up!':'Everyone is out!'):names[s.winner]+' cleared '+s.difficulty+'!'
    const status={waiting:count<2?'Waiting for another player':'Start to use your difficulty for everyone',countdown:'Race starts in '+s.seconds,playing:'WASD or arrows · Clear level 10 to win',finished:result+' Next lobby in '+s.seconds}
    if(bots.length)status.playing=stolenText(bots)
    const me=s.players.find(p=>p.id===s.id)
    if(s.phase==='waiting'&&resetRun){
      run.clear()
      resetRun=false
    }
    if(!resetRun&&me.health&&me.health!==run.health){
      run.health=me.health
      run.save()
    }
    if(me.health)defeated=false
    if(!me.health&&!defeated){
      defeated=true
      run.forget()
      resetRun=true
      window.playWomp?.()
    }
    if(s.phase==='finished'){
      if(previousPhase!=='finished'){
        if(s.winner===s.id)finishRound(run,s.difficulty)
        if(!nextRound(run)||s.winner===null){
          resetRun=true
          run.forget()
        }
      }
      const title=s.winner===s.id?(nextRound(run)?s.difficulty+' ✓ Done':'You win! All five difficulties cleared!'):result+' Good luck next time!'
      raceNotice(title+'\n'+roundCount(me))
    }else if(defeated){
      raceNotice('Good luck next time!\n'+roundCount(me)+' · Spectating until the next race')
    }else if(previousPhase!==s.phase)raceNotice('')
    const meter=hud.querySelector('.health')
    meter.hidden=$('#hpColumn').hidden=false
    showHealth(meter,me.health)
    if(!me.health)status.playing='Out of health · Spectating'
    hint.textContent='You are '+names[s.id]+' · '+status[s.phase]
    if(previousPhase!==s.phase){
      if(s.phase==='playing')board.open=false
      if(s.phase==='finished'||s.phase==='waiting')board.open=true
      previousPhase=s.phase
    }
    const ranking=race.standings(s.players)
    const rows=run.done.size+JSON.stringify(ranking.map(p=>[p.id,p.name,p.level,p.score,p.id===s.id,bots.length,p.health]))
    if(hud.dataset.rows!==rows){
      hud.querySelector('.rounds').textContent=roundCount(me)+(run.done.size?' · '+[...run.done].map(name=>name+' ✓ Done').join(' · '):'')
      const rank=ranking.find(p=>p.id===s.id).rank
      $('#myRank').textContent='#'+rank+' of '+count+' · Lv '+me.level+' · '+me.score+'/'+(50*me.level)
      body.replaceChildren(...ranking.map(p=>{
        const row=document.createElement('tr')
        row.dataset.rank=p.rank
        row.insertCell().textContent='#'+p.rank
        const label=row.insertCell()
        label.style.color='#'+colors[p.id]
        label.textContent=names[p.id]
        if(p.id===s.id){
          row.className='mine'
          label.append(' (you)')
        }
        row.insertCell().textContent=p.level
        row.insertCell().textContent=p.score+' / '+(50*p.level)
        row.insertCell().textContent=p.health||'Out'
        return row
      }))
      hud.dataset.rows=rows
    }
    for(const p of players){
      p.target=s.players.find(o=>o.id===p.id)
      if(p.target)dress(p,p.target.skin||'Fox')
      if(p.target&&!p.g.visible)p.g.position.set(p.target.x,0,p.target.z)
      p.g.visible=!!p.target?.health
    }
    const highlight=s.highlight
    if(highlight&&highlight.item.id!==highlights.get(s.id)?.item?.id){
      const {item,level,gain,x,z,angle}=highlight
      const fruit=fruits.find(f=>f.id===item.id)||spawn(item.type,item)
      saveHighlight(players[s.id],fruit,level,gain,{x,z,angle})
    }
    if(!me.health&&!highlights.has(s.id))saveHighlight(players[s.id],null,me.level,0)
    if(phaseChanged&&s.phase==='finished')playHighlights([players[s.id]],()=>{})
    for(const item of [...fruits])if(!s.fruit.some(f=>f.id===item.id)){
      scene.remove(item.g)
      fruits.splice(fruits.indexOf(item),1)
    }
    for(const f of s.fruit)if(!fruits.some(o=>o.id===f.id))spawn(f.type,f)
    marker.visible=!playback&&me.health>0
    marker.owner=players[s.id]
  }
  window.drawRoom=now=>{
    drawThieves(bots,now/1000)
    for(const item of fruits)animateFruit(item,now/1000)
    for(const p of players)if(p.target){
      const o=p.target,pos=p.g.position,k=1-Math.exp(-(now-last)/42)
      pos.x+=(o.x-pos.x)*k
      pos.z+=(o.z-pos.z)*k
      p.heading=o.angle
      animatePlayer(p,now/1000,o.moving)
    }
    if(marker.owner)marker.position.copy(marker.owner.g.position).y=2.8+.13*Math.sin(now*.005)
    if(previousPhase==='playing')sampleRace(frameSeconds)
  }
  async function poll(){
    if(leaving)return
    try{
      const progress=key?{}:{health:run.health,completed:[...run.done]}
      const response=await post({key,join:!key,...progress,...outfits[0],start:begin,difficulty,dx:held('D','Right')-held('A','Left'),dz:held('S','Down')-held('W','Up')})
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




