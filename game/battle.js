// The forecast and the siege read the same layout, spawn clock and movement data.
function fortressBattle(meta, map = typeof lowerFord === 'undefined' ? require('./lower-ford.js') : lowerFord, run=null) {
  const content=typeof citadelContent==='undefined'?require('./content.js'):citadelContent
  const {clips}=meta, {dist,core,routes,locate}=map
  const sum=ms=>ms.reduce((a,b)=>a+b,0)/1000
  const duration={}, impact={}
  for(const [name,c] of Object.entries(clips)){
    duration[name]=sum(c.ms)
    if(c.contact!==null)impact[name]=sum(c.ms.slice(0,c.contact))
  }
  // Role order matches motion.json. HP, damage, range, speed, attack interval, breach damage.
  const baseStats=[
    [162,21,2.04,4.2,1.09],[137,29,1.95,4.1,1.31],
    [93,19,5.6,4.1,1.02],[99,24,5.25,4,1.35],
    [56,13,1.55,2.55,1.35,13],      // Lính Tro
    [35,9,1.23,4.45,1.15,11],       // Tiền Vệ
    [52,16,4.75,2.25,2.1,15],       // Nỏ Thủ
    [139,22,1.72,1.92,1.62,25],     // Hộ Giáp
    [274,27,2.3,1.43,2.45,26]       // Húc Thành
  ]
  const stats=run?Array.from({length:21},(_,i)=>i<4?baseStats[i]:content.enemies[i].stats):baseStats
  const enemyNames=run?Object.values(content.enemies).map(e=>e.name):['Lính Tro','Tiền Vệ','Nỏ Thủ','Hộ Giáp','Húc Thành']
  const towers=run?content.towers:{
    bolt:{name:'Tháp nỏ',cost:5,range:5.9,damage:23,interval:1.07},
    mortar:{name:'Pháo đá',cost:6,range:5.3,damage:19,interval:1.85},
    oil:{name:'Máng dầu',cost:4,range:3.6,damage:5,interval:.5}
  }
  const pairedFormation=[
    [0,0,4],[1.25,0,4],[2.5,0,4],[3.75,0,4],[5,0,5],[6.25,0,4],
    [0,1,4],[1.25,1,5],[2.5,1,4],[3.75,1,4],[5,1,5]
  ]
  const southDelay=[0,6]
  const schedule=run?run.nights:[
    ...southDelay.map(delay=>pairedFormation.map(([time,lane,role])=>[
      time+(lane===1?delay:0),lane,role
    ]).sort((a,b)=>a[0]-b[0])),
    [[0,1,5],[1.1,0,6],[2.5,1,4],[4.3,1,6],[5.2,0,7],[6.2,1,8],[8,0,5],[9,1,4],[10.5,1,5],[12,0,4]]
  ]
  const upgrades=run?content.upgrades:[
    {id:'sight',tower:'bolt',name:'Kính ngắm',note:'Tháp nỏ tăng 1,25 tầm bắn.',range:1.25},
    {id:'lever',tower:'bolt',name:'Cần lên dây',note:'Tháp nỏ giảm 20% thời gian giữa hai phát.',interval:.8},
    {id:'shards',tower:'mortar',name:'Đạn chẻ',note:'Pháo đá tăng bán kính nổ từ 2,1 lên 2,85.',blast:.75},
    {id:'swivel',tower:'mortar',name:'Bệ pháo xoay',note:'Pháo đá tăng 1,1 tầm bắn.',range:1.1},
    {id:'pitch',tower:'oil',name:'Dầu đặc',note:'Máng dầu làm chậm địch trong 1,36 giây sau mỗi lần trúng.',slow:.58},
    {id:'ember',tower:'oil',name:'Dầu cháy',note:'Máng dầu gây thêm 3 sát thương mỗi nhịp.',damage:3}
  ]
  const relics=run?content.relics:[
    {id:'seal',name:'Ấn giữ lõi',note:'Giảm tối đa 16 sát thương ở lần lõi bị đánh đầu tiên mỗi đêm.'},
    {id:'ledger',name:'Sổ tiếp tế',note:'Nhận ngay 3 vàng và thêm 2 vàng mỗi bình minh còn lại.'},
    {id:'bell',name:'Chuông trực',note:'Giảm hồi chiêu của cả đội từ 8 xuống 6 giây.'}
  ]
  const rewards=[...upgrades,...relics]
  const face=(a,b)=>(8+Math.round(Math.atan2(b.x-a.x,b.z-a.z)*4/Math.PI))%8
  const game={run,waves:schedule.map(w=>w.length),towers,structures:content.structures,enemyNames,schedule,southDelay,rewards}
  const rewardRandom=()=>content.random(run.seed^0x3c6ef372)
  let drawReward=run&&rewardRandom()
  const blocked=works=>map.works.filter((_,i)=>works[i]==='wall'||works[i]==='perch')
  const routeCache=new Map()
  function paths(gate,works){
    const key=gate+':'+works.map(id=>id==='wall'||id==='perch'?'1':'0').join('')
    if(!routeCache.has(key)){
      const tiles=blocked(works)
      routeCache.set(key,map.entries.map(p=>map.route(p,core,gate,tiles)))
    }
    return routeCache.get(key)
  }
  const ownedStructure=type=>game.structuresOnPad.includes(type)
  const recruitsMax=2
  function recruit(role){
    const h=game.heroes[role]
    if(!run||game.phase!=='prep'||!h?.inactive||game.gold<6||
      game.heroes.filter(hero=>!hero.inactive).length>=recruitsMax)return false
    game.gold-=6
    h.inactive=h.dead=false
    const reserved=new Set(game.heroes.filter(hero=>hero!==h&&!hero.inactive).map(hero=>locate(hero.x,hero.z)))
    const home=[h.home,...map.homes].find(p=>!reserved.has(p)&&map.route(p,core,game.gate,blocked(game.works)))
    if(home){h.home=home;h.x=home.x;h.z=home.z}
    const ranks=Math.floor(game.wave/2)
    h.max+=4*ranks;h.hp=h.max;h.power+=ranks
    record('recruit',{role})
    return true
  }
  function record(kind,details={}){
    if(run)game.log.push({tick:Math.round(game.time*60),night:game.wave,kind,...details})
  }
  function actor(role,x,z){
    const [baseHp,basePower,baseRange,baseSpeed,basePeriod]=stats[role]
    const variant=run&&role===run.role?content.variants[role][run.variant]:null
    const max=Math.round(baseHp*(variant?.hp??1)*(run?.challenge&&role>=4?1.2:1))
    const inactive=!!(run&&role<4&&role!==run.role)
    const profile=role>=4&&run?content.enemies[role]:null
    return {role,x,z,home:{x,z},dir:role<4?6:2,art:profile?.art??role,tint:variant?.tint??profile?.tint??0xffffff,
      max,hp:max,power:basePower*(variant?.power??1),range:baseRange*(variant?.range??1),
      speed:baseSpeed*(variant?.speed??1),period:basePeriod*(variant?.period??1),variant,
      profile,pose:'idle',t:0,cd:0,ability:0,flash:0,slow:0,oiled:0,burn:0,shield:0,exposed:0,
      command:null,cast:null,inactive,dead:inactive}
  }
  function reset(){
    if(run)drawReward=rewardRandom()
    Object.assign(game,{
      heroes:map.homes.map((p,i)=>actor(i,p.x,p.z)),phase:'prep',wave:1,gate:'A',previewGate:'A',coreHp:100,
      mobs:[],time:0,elapsed:0,events:[],spawned:0,gold:!run?8:run.rule==='pioneer'?10:run.challenge?14:12,
      builds:map.pads.map(()=>null), structuresOnPad:map.pads.map(()=>null),
      works:map.works.map(()=>null), draftWorks:map.works.map(()=>null),
      orders:6,floodReady:false,floodTime:0,log:[],nightStats:[],gateReason:'Không ghi lý do',
      scars:{core:0,workshop:0},
      workshop:{...map.workshop,role:-1,built:false,dead:false,shield:0},
      income:{base:0,workshop:0,lost:0,relic:0}, earned:[], offers:[], sealReady:false,coreWard:0,xp:0
    })
    if(run?.rule==='pioneer')game.structuresOnPad[map.pads.findIndex((_,i)=>!map.high.includes(i))]='perch'
  }
  const owns=id=>game.earned.includes(id)
  function towerStats(type,index=-1,works=game.works){
    const tower=towers[type]
    if(!tower)return null
    const stats={...tower,blast:2.1,slow:tower.style==='frost'?1.15:tower.style==='shock'?1.35:.78,heavy:tower.style==='boss'?23:0,
      first:0,nearCore:1,pierceWidth:.78}
    const elevated=run&&index>=0&&isElevated(index,works)
    if(elevated)stats.range+=1.5
    if(run&&type==='oil'&&works[index-map.staticPads]==='oil'){
      stats.range+=.95
      stats.damage+=1
      stats.slow+=.32
    }
    if(run&&index>=0)game.structuresOnPad.forEach((id,i)=>{
      if(!id||dist(map.pads[i],map.pads[index])>5)return
      if(id==='beacon')stats.range+=1
      if(id==='forge')stats.damage+=5
      if(id==='magazine')stats.interval*=.85
    })
    for(const upgrade of upgrades){
      if(upgrade.tower!==type||!owns(upgrade.id))continue
      stats.range+=upgrade.range??0
      stats.damage+=upgrade.damage??0
      stats.blast+=upgrade.blast??0
      stats.slow+=upgrade.slow??0
      stats.interval*=upgrade.interval??1
      stats.heavy+=upgrade.heavy??0
      stats.first+=upgrade.first??0
      for(const effect of ['light','nearCore','cluster','burning','armorPower','pierceWidth','raisedPower',
        'slowed','spread','burnTime','firstSlow','bossPower','windup','windSlow']){
        if(upgrade[effect]==null)continue
        if(effect==='nearCore')stats.nearCore*=upgrade.nearCore
        else stats[effect]=(stats[effect]??0)+upgrade[effect]
      }
      if(elevated)stats.range+=upgrade.highRange??0
    }
    if(elevated)for(const relic of relics)if(relic.tower===type&&owns(relic.id))stats.range+=relic.high??0
    return stats
  }
  function isElevated(i,works=game.works){
    return map.high.includes(i)||game.structuresOnPad[i]==='perch'||works[i-map.staticPads]==='perch'
  }
  function canFire(from,to,stats,elevated,obstructions){
    const distance=dist(from,to)
    if(distance>stats.range)return false
    if(elevated||['area','field'].includes(stats.style)||distance===0)return true
    return !obstructions.some(wall=>{
      const dx=to.x-from.x,dz=to.z-from.z
      const t=((wall.x-from.x)*dx+(wall.z-from.z)*dz)/(distance*distance)
      return t>0&&t<1&&Math.hypot(wall.x-from.x-t*dx,wall.z-from.z-t*dz)<.75
    })
  }
  // Read-only sightlines for a prospective or existing tower, in board cells.
  // Count each lane separately: both columns may include the same last stretch.
  function towerSightlines(i,type,gate=game.previewGate,works=game.draftWorks){
    if(!map.pads[i]||!Object.hasOwn(towers,type))return [[],[]]
    const elevated=isElevated(i,works), stats=towerStats(type,i,works)
    const pos=map.pads[i], walls=[...blocked(works),...map.cover]
    return paths(gate,works).map(path=>(path??[]).filter(p=>canFire(pos,p,stats,elevated,walls)))
  }
  function coverage(){
    const count=(i,type,gate,works)=>towerSightlines(i,type,gate,works).map(lane=>lane.length)
    return game.builds.map((tower,i)=>{
      const draft=game.draftWorks[i-map.staticPads]
      const before=tower?.type, after=i<map.staticPads?before:draft==='perch'?'bolt':draft==='oil'?'oil':null
      return {i,type:after??before,before:count(i,before,game.gate,game.works),
        after:count(i,after,game.previewGate,game.draftWorks)}
    }).filter(change=>change.type)
  }
  function exposedApproach(){
    const defenses=game.builds.flatMap((tower,i)=>{
      const work=game.draftWorks[i-map.staticPads]
      const type=i<map.staticPads?tower?.type:work==='oil'?'oil':work==='perch'?'bolt':null
      return type?[{i,stats:towerStats(type,i,game.draftWorks)}]:[]
    })
    const walls=[...blocked(game.draftWorks),...map.cover]
    return paths(game.previewGate,game.draftWorks).map(path=>(path??[]).filter(p=>p!==core&&
      !defenses.some(d=>canFire(map.pads[d.i],p,d.stats,isElevated(d.i,game.draftWorks),walls))&&
      !game.heroes.some(hero=>!hero.inactive&&dist(hero.home,p)<=hero.range)))
  }
  function rewardOffers(){
    const ownedTypes=new Set(game.builds.filter(Boolean).map(tower=>tower.type))
    const unlocked=upgrades.filter(upgrade=>!owns(upgrade.id))
    if(run){
      const current=unlocked.filter(card=>ownedTypes.has(card.tower)||
        (card.hero!=null&&!game.heroes[card.hero].inactive))
      const take=items=>items[Math.floor(drawReward()*items.length)]
      const primary=take(current.length?current:unlocked.filter(card=>card.tower))
      const pivot=take(unlocked.filter(card=>card.tower&&card.tower!==primary.tower))
      const unclaimed=relics.filter(card=>!owns(card.id))
      const relevant=unclaimed.filter(card=>!card.tower||ownedTypes.has(card.tower)||card.tower===pivot.tower)
      const pool=relevant.length?relevant:unclaimed
      return [primary,pivot,...(pool.length?[take(pool)]:[])].filter(Boolean)
    }
    const priority=game.wave===2?unlocked:[...unlocked].reverse()
    const relevant=priority.find(upgrade=>ownedTypes.has(upgrade.tower))??priority[0]
    const alternate=priority.find(upgrade=>upgrade.tower!==relevant.tower)
    // Relief for a damaged core, funds for a settlement, otherwise tactical orders.
    const preferred=game.coreHp<=70?'seal':game.workshop.built?'ledger':'bell'
    const relic=relics.find(card=>card.id===preferred&&!owns(card.id))??relics.find(card=>!owns(card.id))
    return [relevant,alternate,relic]
  }
  function claimReward(id){
    if(game.phase!=='reward'||!game.offers.some(card=>card.id===id))return false
    game.earned.push(id)
    const card=game.offers.find(choice=>choice.id===id)
    if(card.hero!=null){
      const h=game.heroes[card.hero]
      h.max+=card.hp??0;h.hp+=card.hp??0;h.power+=card.power??0;h.range+=card.range??0
    }
    record('reward',{id})
    if(id==='ledger')game.gold+=3
    game.offers=[]
    game.phase='prep'
    return true
  }
  const abilityCooldown=()=>owns('bell')?6:8
  function choice(gate){
    if(game.phase!=='prep'||!Object.hasOwn(routes,gate))return false
    game.previewGate=gate
    return true
  }
  function applyGate(){
    if(game.phase!=='prep')return false
    const gate=game.previewGate
    const crossing=map.gates[map.opposite(gate)]
    const switched=gate!==game.gate
    const draftBlocked=blocked(game.draftWorks)
    const cost=workCost()
    if(game.gold<cost||!paths(gate,game.draftWorks).every(Boolean))return false
    const live=game.heroes.filter(h=>!h.inactive)
    if(live.some(h=>{
      const cell=locate(h.x,h.z)
      if(switched&&(dist(h,crossing)<map.step*.72||locate(h.home.x,h.home.z)===crossing||h.command?.includes(crossing)))return true
      if(draftBlocked.includes(cell)||h.command?.some(p=>draftBlocked.includes(p)))return true
      return run&&!map.route(cell,core,gate,draftBlocked)
    }))return false
    if(switched||game.works.some((type,i)=>type!==game.draftWorks[i]))record('layout',{gate,works:game.draftWorks.slice(),reason:game.gateReason})
    game.gold-=cost
    game.works=game.draftWorks.slice()
    game.works.forEach((id,i)=>{
      const slot=i+map.staticPads,type=id==='perch'?'bolt':id==='oil'?'oil':null
      if(game.builds[slot]?.type!==type)game.builds[slot]=type?{type,cd:0,kills:0}:null
    })
    game.gate=gate
    return true
  }
  function workCost(){
    const cost={wall:3,perch:6,oil:4}
    return game.draftWorks.reduce((amount,type,i)=>amount+(type&&type!==game.works[i]?cost[type]:0),0)
  }
  function draftWall(i){
    return draftWork(i,game.draftWorks[i]==='wall'?null:'wall')
  }
  function draftWork(i,type){
    if(!run||game.phase!=='prep'||!map.works[i])return false
    if(![null,'wall','perch','oil'].includes(type))return false
    const next=game.draftWorks.slice()
    next[i]=type
    if(!paths(game.previewGate,next).every(Boolean))return false
    game.draftWorks=next
    return true
  }
  function build(pad,type){
    if(game.phase!=='prep')return false
    if(type!=='workshop'&&pad>=map.staticPads)return false
    if(type==='workshop'){
      if(game.gold<4||game.workshop.built)return false
      game.gold-=4;game.workshop.built=true
    }else if(run&&Object.hasOwn(content.structures,type)){
      if(['gate','wall','workshop'].includes(type)||!map.pads[pad]||game.structuresOnPad[pad]||
         (type==='perch'&&map.high.includes(pad))||
         game.gold<content.structures[type].cost)return false
      game.gold-=content.structures[type].cost;game.structuresOnPad[pad]=type
    }else{
      if(!Object.hasOwn(towers,type)||!map.pads[pad]||game.builds[pad]||game.gold<towers[type].cost)return false
      game.gold-=towers[type].cost
      game.builds[pad]={type,cd:0,kills:0}
    }
    record('build',{pad,type})
    return true
  }
  function removeBuild(pad,structure){
    if(!run||game.phase!=='prep'||!map.pads[pad]||pad>=map.staticPads)return false
    const group=structure?game.structuresOnPad:game.builds
    const id=structure?group[pad]:group[pad]?.type
    if(!id)return false
    game.gold+=Math.floor((structure?content.structures[id].cost:towers[id].cost)/2)
    group[pad]=null
    record('remove',{pad,id})
    return true
  }
  function forecast(gate=game.previewGate,works=game.draftWorks){
    return [0,1].map(lane=>{
      const path=paths(gate,works)[lane],list=schedule[game.wave-1].filter(e=>e[1]===lane)
      const shared=path?Math.max(0,path.indexOf(map.merge))*map.step:Infinity
      const arrival=Math.min(...list.map(([t,,role])=>t+shared/stats[role][3]))
      return {path,steps:path?path.length-1:null,count:list.length,first:list[0]?.[0],arrival,
        spawns:list.map(([time,,role])=>({time,role})),roles:[...new Set(list.map(e=>e[2]))]}
    })
  }
  function anim(a,pose,restart=false){
    if(a.pose!==pose||restart){a.pose=pose;a.t=0}
  }
  function emit(kind,a,b=a,value=0){
    game.events.push({kind,x:a.x,z:a.z,X:b.x,Z:b.z,role:a.role,value})
  }
  function damage(a,b,n){
    if(b.dead)return
    let armor=1
    if(run&&b.profile?.style==='armor'&&a.style!=='pierce')armor=b.slow>0?.84:.32
    if(run&&a.role===-2&&a.style==='shot'&&!b.boss&&b.slow<=0){
      const guard=game.mobs.some(m=>m!==b&&!m.dead&&m.profile?.style==='armor'&&dist(m,b)<2.5)
      if(guard)armor*=.52
    }
    if(run&&a.role===-2&&b.burn>0&&b.slow>0)armor*=1.2
    if(run&&b.boss&&a.role===-2){
      const weak=b.role===8?['frost','field','shock'].includes(a.style):
        b.role===19?['boss','burn'].includes(a.style):
        a.elevated&&['shot','boss','pierce'].includes(a.style)
      if(weak){b.exposed=5.2;armor=1.0}
      else if(!b.exposed)armor=b.role===19?.54:.23
    }
    const amount=Math.min(b.hp,Math.max(1,Math.ceil(n*armor*(b.shield>0?.25:1))))
    b.hp-=amount
    emit('impact',a,b,amount)
    if(b===game.workshop){
      if(b.hp===0){b.dead=true;game.scars.workshop++;emit('workshop',b)}
      return
    }
    b.flash=.13
    if(b.hp===0){
      if(b.cast?.mode&&!b.cast.done)emit('interrupt',a,b)
      b.dead=true;b.cast=null;b.command=null;anim(b,'down')
    }else if(!b.cast&&b.pose!=='rise')anim(b,'hit',true)
  }
  function strike(a,b,skill=false){
    a.dir=face(a,b)
    const style=a.profile?.style
    const mode=!skill&&run&&['line','ram','bomb'].includes(style)?style:null
    a.cast={b,skill,done:false,mode}
    if(mode){
      const length=dist(a,b)||1
      a.cast.dx=(b.x-a.x)/length;a.cast.dz=(b.z-a.z)/length
      a.cast.x=b.x;a.cast.z=b.z;a.cast.reach=length+.48
    }
    anim(a,skill?'skill':'attack',true)
    a.cd=a.period
    if(skill)a.ability=abilityCooldown()
  }
  function breach(a,loss){
    if(run&&!a.boss)loss=Math.ceil(loss*(game.wave<=2?.38:.55))
    if(game.coreWard){
      loss=Math.max(0,loss-game.coreWard)
      game.coreWard=0
      emit('seal',a,core)
    }
    if(game.sealReady){
      game.sealReady=false
      loss=Math.max(0,loss-16)
      emit('seal',a,core)
    }
    game.coreHp=Math.max(0,game.coreHp-loss)
    if(loss>0){
      game.scars.core++
      const report=game.nightStats[game.wave-1]
      if(run&&report&&!report.firstBreach)report.firstBreach={lane:a.lane??0,at:game.elapsed,role:a.role,
        trail:(a.trail??[]).concat({x:a.x,z:a.z})}
      record('breach',{lane:a.lane,loss});emit('gate',a,core,loss);game.events.at(-1).lane=a.lane
    }
  }
  function lineTarget(a,x=a.x,z=a.z){
    const {dx,dz,reach}=a.cast
    const targets=[...game.heroes,...game.mobs,...blocked(game.works),...map.cover,core]
    if(game.workshop.built)targets.push(game.workshop)
    let first=null,best=reach
    for(const target of targets){
      if(target===a||target.dead)continue
      const vx=target.x-x,vz=target.z-z,t=vx*dx+vz*dz
      if(t<=.12||t>best||Math.abs(dx*vz-dz*vx)>.67)continue
      best=t;first=target
    }
    return first
  }
  function pushPosition(a,ahead){
    if(!a||a.dead||a.boss)return null
    const origin=locate(a.x,a.z)
    if(!origin)return null
    const side=a.cursor>0?a.path[a.cursor-1]:a.path[0]
    const next=a.path[a.cursor]??origin
    const cx=next.c-side.c,cr=next.r-side.r
    const tests=[locate(origin.x+cr*map.step,origin.z-cx*map.step),
      locate(origin.x-cr*map.step,origin.z+cx*map.step),ahead?next:side]
    return tests.find(site=>site&&site!==core&&site!==origin&&map.route(site,core,game.gate,blocked(game.works)))??null
  }
  function pushPreview(enemy){
    if(!run||game.phase!=='siege'||game.orders<1||!game.mobs.includes(enemy))return null
    const tile=pushPosition(enemy,false)
    if(!tile)return null
    if(enemy.cast?.mode!=='line'||enemy.cast.done)return {tile,status:'none',target:null}
    // Copy the combat state but preserve authored cell identity for the pathfinder.
    const copies=new Map(map.cells.map(cell=>[cell,cell]))
    const originals=new Map(copies)
    function copy(value){
      if(!value||typeof value!=='object')return value
      if(copies.has(value))return copies.get(value)
      const result=Array.isArray(value)?[]:{}
      copies.set(value,result);originals.set(result,value)
      for(const [key,leaf] of Object.entries(value))result[key]=copy(leaf)
      return result
    }
    const sandbox=fortressBattle(meta,map,run)
    for(const key of ['heroes','mobs','builds','structuresOnPad','works','draftWorks','workshop','income',
      'earned','nightStats','gate','previewGate','wave','time','elapsed','spawned','phase','coreHp','gold',
      'orders','sealReady','coreWard','floodReady','floodTime','xp']){
      sandbox[key]=copy(game[key])
    }
    const moved=copies.get(enemy), cast=moved.cast
    sandbox.push(moved)
    for(let i=0;i<120&&!cast.done&&!moved.dead&&sandbox.phase==='siege';i++){
      sandbox.tick(1/60)
      sandbox.events.length=0
    }
    return {tile,status:cast.done?'resolved':moved.dead||sandbox.phase!=='siege'?'cancelled':'unknown',
      target:originals.get(cast.resolvedTarget)??cast.resolvedTarget??null}
  }
  function push(enemy){
    if(!run||game.phase!=='siege'||game.orders<1||!game.mobs.includes(enemy))return false
    const tile=pushPosition(enemy,false)
    if(!tile)return false
    const path=map.route(tile,core,game.gate,blocked(game.works))
    enemy.path=path;enemy.cursor=1;enemy.x=tile.x;enemy.z=tile.z
    game.orders--
    record('push',{role:enemy.role,c:tile.c,r:tile.r})
    emit('push',enemy)
    return true
  }
  function flood(){
    if(!run||game.phase!=='siege'||!game.floodReady||game.orders<1)return false
    game.orders--;game.floodReady=false;game.floodTime=5
    record('flood')
    emit('flood',map.merge)
    return true
  }
  function intents(){
    return game.mobs.filter(a=>!a.dead&&a.cast?.mode&&!a.cast.done).map(a=>{
      const c=a.cast,target=c.mode==='bomb'?null:lineTarget(a)
      return {actor:a,remaining:Math.max(0,impact[a.pose]-a.t)/attackSpeed(a),target,
        x:c.mode==='bomb'?c.x:target?.x??a.x+c.dx*c.reach,
        z:c.mode==='bomb'?c.z:target?.z??a.z+c.dz*c.reach}
    }).sort((a,b)=>a.remaining-b.remaining)
  }
  function targetName(target){
    if(!target)return 'Trượt mục tiêu'
    if(target===core)return 'Lõi'
    if(target===game.workshop)return 'Xưởng'
    if(target.role==null)return map.cover.includes(target)?'Vách đá':'Tường chắn'
    return target.role<4?content.heroes[target.role]:content.enemies[target.role]?.name??enemyNames[target.role-4]
  }
  function contact(a){
    const {b,skill}=a.cast
    a.cast.done=true
    if(a.cast.mode){
      if(a.cast.mode==='bomb'){
        const tile={x:a.cast.x,z:a.cast.z}
        emit('bomb',a,tile)
        if(!a.boss)a.seekAngle=true
        for(const target of [...game.heroes,...game.mobs,game.workshop]){
          if(target===a||target.dead||(target===game.workshop&&!target.built)||dist(target,tile)>1.38)continue
          damage(a,target,a.power)
        }
        if(dist(core,tile)<1.38)breach(a,stats[a.role][5])
        if(run){
          game.builds.forEach((tower,i)=>{
            if(tower&&dist(map.pads[i],tile)<(a.boss?2.7:1.55)){
              tower.cd=Math.max(tower.cd,a.boss?7:3)
              emit('jam',a,map.pads[i])
            }
          })
        }
      }else{
        const target=lineTarget(a)
        a.cast.resolvedTarget=target
        if(target===core)breach(a,stats[a.role][5])
        else if(target&&target.role!=null){
          damage(a,target,a.power)
          if(a.role===20&&!target.dead)target.slow=Math.max(target.slow,2)
        }
        else {
          if(a.boss&&b===core)a.seekAngle=true
          emit('miss',a,{x:a.x+a.cast.dx*a.cast.reach,z:a.z+a.cast.dz*a.cast.reach})
        }
      }
      return
    }
    if(b===core){breach(a,stats[a.role][5]);return}
    if(skill){
      emit('skill',a,b)
      if(a.role===0){
        for(const h of game.heroes)if(!h.dead)h.shield=4
        if(a.variant?.bulwark)game.coreWard=8
      }
      if(a.role===1){
        game.coreHp=Math.min(100,game.coreHp+Math.round(18*(a.variant?.heal??1)))
        for(const h of game.heroes)if(!h.dead){h.hp=Math.min(h.max,h.hp+Math.round(32*(a.variant?.heal??1)));emit('heal',a,h)}
        const shop=game.workshop
        if(a.variant?.repair&&shop.built){shop.hp=Math.min(map.workshop.hp,shop.hp+28);shop.dead=false}
        if(a.variant?.blast)for(const m of game.mobs)if(dist(m,a)<3.6)damage(a,m,40)
      }
      if(a.role===2||a.role===3){
        for(const m of game.mobs)if(!m.dead&&dist(m,b)<(a.role===2?2.9:3.6)){
          if(a.role===3)m.slow=3.8*(a.variant?.slow??1)
          damage(a,m,a.role===2?57:36)
          if(a.variant?.fire&&!m.dead)m.burn=4
          if(a.variant?.ice&&!m.boss&&['line','bomb'].includes(m.cast?.mode)&&!m.cast.done){
            m.cast=null;anim(m,'hit',true);emit('interrupt',a,m)
          }
          if(run&&m.boss)m.slow=Math.max(m.slow,1.6)
          if(run&&m.boss)m.exposed=Math.max(m.exposed,3.6)
        }
      }
      return
    }
    if(b.dead||dist(a,b)>a.range+.6)return
    damage(a,b,a.power)
    if(a.role===3)b.slow=Math.max(b.slow,1.45*(a.variant?.slow??1))
    if(a.variant?.fire)b.burn=4
    if(a.variant?.stagger)b.slow=Math.max(b.slow,.9)
    if(a.profile?.style==='burn')b.burn=3
  }
  function nearest(a,others,max=Infinity){
    let best=null
    for(const b of others)if(!b.dead&&dist(a,b)<=max&&(!best||dist(a,b)<dist(a,best)))best=b
    return best
  }
  function heroTarget(a){
    const targets=game.mobs.filter(m=>!m.dead&&dist(a,m)<=a.range)
    if(a.variant?.sniper)return nearest(a,targets.filter(m=>m.boss||m.elite))??nearest(a,targets)
    if(a.variant?.hunter)return targets.filter(m=>m.speed>=3.3).sort((x,y)=>dist(core,x)-dist(core,y))[0]??nearest(a,targets)
    return nearest(a,targets)
  }
  function ability(i){
    const a=game.heroes[i]
    if(game.phase!=='siege'||!a||a.dead||(run&&game.orders<1)||a.ability>0||a.pose==='rise'||a.cast?.skill)return false
    const b=i<2?{x:a.x-1,z:a.z}:nearest(a,game.mobs,a.range+2)
    if(!b)return false
    if(run)game.orders--
    record('skill',{role:i});a.command=null;strike(a,b,true);return true
  }
  function order(i,x,z){
    const h=game.heroes[i], dest=locate(x,z)
    if(!h||h.dead||!['prep','siege'].includes(game.phase)||!map.canWalk(dest,game.gate,blocked(game.works))||dest===core)return false
    if(game.heroes.some(a=>a!==h&&!a.inactive&&dist(a.home,dest)<.9))return false
    const path=map.route(locate(h.x,h.z),dest,game.gate,blocked(game.works))
    if(!path)return false
    h.command=path;h.home=dest
    record('move',{role:i,c:dest.c,r:dest.r})
    return true
  }
  function travel(a,dest,dt,fast){
    const distance=dist(a,dest)
    if(distance<.025){a.x=dest.x;a.z=dest.z;return true}
    const step=Math.min(distance,a.speed*(a.role<4&&!fast?.64:1)*(a.slow>0?.42:1)*dt)
    a.dir=face(a,dest)
    a.x+=(dest.x-a.x)*step/distance;a.z+=(dest.z-a.z)*step/distance
    anim(a,fast?'run':'walk')
    return step===distance
  }
  function begin(){
    if(game.phase!=='prep'||game.heroes.some(h=>h.pose==='rise')||!applyGate())return false
    game.phase='siege';game.spawned=0;game.elapsed=0
    game.sealReady=owns('seal')
    game.coreWard=0
    game.orders=6;game.floodReady=ownedStructure('sluice');game.floodTime=0
    record('start',{gate:game.gate,builds:game.builds.map(b=>b?.type??null)})
    const report={night:game.wave,gate:game.gate,cards:game.earned.slice(),placements:game.builds.map(b=>b?.type??null),
      income:game.income,shots:0,damagingShots:0,breaches:[0,0],idle:0,seconds:0,hp:game.coreHp,workshopLost:false}
    game.nightStats[game.wave-1]=report
    for(const tower of game.builds)if(tower)tower.used=false
    for(const tower of game.builds)if(tower)tower.cd=0
    return true
  }
  function spawn([time,lane,role]){
    const path=paths(game.gate,game.works)[lane], start=path[0]
    const m=actor(role,start.x,start.z)
    m.path=path;m.cursor=1;m.lane=lane;m.elite=m.profile?.elite??(role===7);m.boss=m.profile?.boss??(role===8)
    game.mobs.push(m)
  }
  function enemyMove(a,dt){
    const dest=a.path[a.cursor]
    if(!dest)return
    const style=a.profile?.style
    if(!a.seekAngle&&run&&style==='bomb'){
      const batteries=game.builds.map((tower,i)=>tower&&tower.cd<1.5?map.pads[i]:null).filter(Boolean)
      const closest=batteries.filter(p=>dist(a,p)<=a.range).sort((x,y)=>dist(a,x)-dist(a,y))[0]
      if(closest&&a.cd===0){
        strike(a,closest)
        return
      }
    }
    if(a.boss&&!a.seekAngle&&(dest===core||style==='bomb'||a.role===20)&&dist(a,core)<=a.range){
      if(a.cd>0)anim(a,'idle')
      else strike(a,core)
      return
    }
    const workshop=game.workshop
    const attacksWorkshop=(a.role===6||['raids','line','bomb'].includes(style))&&workshop.built&&!workshop.dead&&dist(a,workshop)<=a.range
    const b=!a.seekAngle&&!a.boss&&((run&&attacksWorkshop)?workshop:nearest(a,attacksWorkshop?[workshop,...game.heroes]:game.heroes,a.range))
    if(b){
      a.dir=face(a,b)
      if(a.cd===0)strike(a,b);else anim(a,'idle')
      return
    }
    if(style==='regenerate')a.hp=Math.min(a.max,a.hp+dt*3)
    if(style==='rally')for(const m of game.mobs)if(m!==a&&dist(m,a)<3)m.slow=0
    if(run){
      if(game.floodTime>0&&dist(a,map.merge)<4.3)a.slow=Math.max(a.slow,.24)
      if(map.shallows.includes(locate(a.x,a.z))&&Math.floor(game.elapsed/14)%2===1)a.slow=Math.max(a.slow,.24)
      if(map.docks.includes(locate(a.x,a.z))&&a.profile?.style==='armor')a.slow=Math.max(a.slow,.10)
      game.structuresOnPad.forEach((id,i)=>{
        if(id==='palisade'&&dist(a,map.pads[i])<2.4)a.slow=Math.max(a.slow,.26)
      })
    }
    if(travel(a,dest,dt,a.role===5||style==='dash')){
      a.cursor++
      a.seekAngle=false
      if(dest===core){breach(a,stats[a.role][5]);a.dead=true;a.hp=0;anim(a,'down')}
    }
  }
  function attackSpeed(a){
    return a.cast?.mode==='bomb'?.35:a.cast?.mode==='ram'?.44:a.cast?.mode==='line'?.52:1
  }
  function update(a,dt){
    a.t+=dt*attackSpeed(a)
    for(const key of ['cd','ability','flash','shield','slow','exposed','oiled'])a[key]=Math.max(0,a[key]-dt)
    if(a.dead)return
    if(a.burn>0){
      const before=a.burn
      a.burn=Math.max(0,a.burn-dt)
      if(Math.ceil(before)!==Math.ceil(a.burn)){
        const protectedHere=run&&game.structuresOnPad.some((id,i)=>id==='cistern'&&dist(a,map.pads[i])<4)
        damage({x:a.x,z:a.z,role:-3},a,protectedHere?2:4)
        if(a.dead)return
      }
    }
    if(a.cast){
      if(!a.cast.done&&a.t+1e-8>=impact[a.pose])contact(a)
      if(a.t<duration[a.pose])return
      a.cast=null;anim(a,'idle')
    }
    if(['rise','hit','victory'].includes(a.pose)){
      if(a.t<duration[a.pose])return
      anim(a,'idle')
    }
    if(a.command){
      if(game.phase==='siege'){
        const target=heroTarget(a)
        if(target&&a.cd===0){strike(a,target);return}
      }
      if(travel(a,a.command[0],dt,game.phase==='siege'))a.command.shift()
      if(!a.command.length){a.command=null;anim(a,'idle')}
      return
    }
    if(game.phase!=='siege'){anim(a,'idle');return}
    if(a.role>=4){enemyMove(a,dt);return}
    const b=heroTarget(a)
    if(b&&a.cd===0)strike(a,b)
    else{if(b)a.dir=face(a,b);anim(a,'idle')}
  }
  function defenses(dt){
    const report=game.nightStats[game.wave-1]
    game.builds.forEach((tower,i)=>{
      if(!tower)return
      tower.cd-=dt
      if(tower.cd>0)return
      const tuning=towerStats(tower.type,i), pos=map.pads[i]
      const {range,damage:power,interval,blast,slow,heavy,first,style}=tuning
      let available=game.mobs
      if(run){
        const walls=[...blocked(game.works),...map.cover]
        available=available.filter(m=>!m.dead&&canFire(pos,m,{style,range},isElevated(i),walls))
      }
      const mark=(style==='boss'&&nearest(pos,available.filter(m=>m.boss||m.elite),range))||nearest(pos,available,range)
      if(!mark)return
      const anchor=style==='pierce'?
        nearest(pos,available.filter(m=>m.profile?.style==='armor'),range)??mark:mark
      const shot=style==='pierce'?(nearest(pos,available.filter(m=>{
        const dx=anchor.x-pos.x,dz=anchor.z-pos.z,length=dist(pos,anchor)
        if(length===0)return m===anchor
        return ((m.x-pos.x)*dx+(m.z-pos.z)*dz)>0&&
          Math.abs((m.x-pos.x)*dz-(m.z-pos.z)*dx)/length<tuning.pierceWidth
      }),range)??anchor):mark
      tower.cd=interval*(dist(mark,core)<6?tuning.nearCore:1)
      let targets=[mark]
      if(tower.type==='mortar')targets=available.filter(m=>dist(m,mark)<blast)
      if(tower.type==='oil'||style==='shock')targets=available.filter(m=>dist(m,pos)<=range)
      if(style==='pierce'){
        const dx=anchor.x-pos.x,dz=anchor.z-pos.z,length=dist(pos,anchor)
        const reach=dist(pos,shot)
        const following=available.filter(m=>m!==shot&&length>0&&
          ((m.x-pos.x)*dx+(m.z-pos.z)*dz)/length>reach&&
          Math.abs((m.x-pos.x)*dz-(m.z-pos.z)*dx)/length<tuning.pierceWidth)
          .sort((a,b)=>dist(pos,a)-dist(pos,b))[0]
        targets=following?[shot,following]:[shot]
      }
      emit('tower',{...pos,role:-2},shot,tower.type)
      report.shots++
      if(targets.some(m=>!m.dead))report.damagingShots++
      const effects=run?relics.filter(card=>card.tower===tower.type&&owns(card.id)):[]
      const groupSize=targets.filter(target=>!target.dead).length
      for(const m of targets){
        if(m.dead)continue
        let hit=power+(m.elite||m.boss?heavy:0)+(tower.used?0:first)
        if(run&&m.boss&&m.exposed>0)hit*=1.35
        const armored=m.profile?.style==='armor'
        hit+=(armored?tuning.armorPower??0:tuning.light??0)
        if(groupSize>=3)hit+=tuning.cluster??0
        if(m.burn>0)hit+=tuning.burning??0
        if(m.slow>0)hit+=tuning.slowed??0
        if(isElevated(i))hit+=tuning.raisedPower??0
        if(m.boss)hit+=(tuning.bossPower??0)+(m.cast&&!m.cast.done?tuning.windup??0:0)
        let duration=Math.max(slow,tuning.windSlow??0,tower.used?0:tuning.firstSlow??0)
        if(run&&style==='shock')duration*=m.boss?.0:m.elite?.6:1
        for(const card of effects){
          if(game.elapsed<15)hit+=card.opening??0
          if(dist(m,core)<6)hit+=card.core??0
          if(m.boss)hit+=card.boss??0
          if(game.heroes.filter(hero=>!hero.dead).length>=2)hit+=card.squad??0
          if(card.gate===game.gate){duration+=card.gateSlow??0;hit+=card.gatePower??0}
        }
        if(run&&style==='field'){
          if(m.oiled<=0){
            m.slow=Math.max(m.slow,duration)
            m.oiled=duration+.95
          }
        }else if(tower.type==='oil'||style==='frost'||style==='shock'||duration>.78)m.slow=Math.max(m.slow,duration)
        if(style==='burn')m.burn=3+(tuning.burnTime??0)
        if(tuning.spread)for(const nearby of available){
          if(dist(nearby,m)<=tuning.spread)nearby.slow=Math.max(nearby.slow,duration)
        }
        if(style==='pierce'&&m!==shot)hit*=.5
        damage({...pos,role:-2,style,elevated:isElevated(i)},m,hit)
        if(m.dead){
          tower.kills++
          for(const card of effects){
            if(card.restore)game.coreHp=Math.min(100,game.coreHp+card.restore)
            if(card.bounty&&tower.kills%card.bounty===0)game.gold++
          }
        }
      }
      tower.used=true
    })
    if(run&&Math.floor((game.elapsed-dt)/6)!==Math.floor(game.elapsed/6)){
      game.structuresOnPad.forEach((id,i)=>{
        if(id!=='infirmary')return
        for(const hero of game.heroes)if(!hero.dead&&dist(hero,map.pads[i])<4.8)hero.hp=Math.min(hero.max,hero.hp+12)
      })
    }
  }
  function tick(dt){
    if(game.phase==='reward')return
    game.time+=dt
    if(game.phase==='siege'){
      const list=schedule[game.wave-1]
      game.elapsed+=dt
      const report=game.nightStats[game.wave-1]
      report.seconds=game.elapsed
      if(!game.mobs.some(m=>!m.dead))report.idle+=dt
      game.floodTime=Math.max(0,game.floodTime-dt)
      while(game.spawned<list.length&&list[game.spawned][0]<=game.elapsed)spawn(list[game.spawned++])
    }
    for(const a of [...game.heroes,...game.mobs])update(a,dt)
    if(run&&game.phase==='siege'&&Math.floor((game.elapsed-dt)*10)!==Math.floor(game.elapsed*10)){
      for(const a of game.mobs)if(!a.dead){
        a.trail??=[];a.trail.push({x:a.x,z:a.z})
        if(a.trail.length>15)a.trail.shift()
      }
    }
    game.mobs=game.mobs.filter(m=>!m.dead||m.t<duration.down)
    if(game.phase!=='siege')return
    const report=game.nightStats[game.wave-1]
    for(const event of game.events)if(event.kind==='gate'&&!event.counted){
      event.counted=true
      if(event.lane!=null)report.breaches[event.lane]++
    }
    report.hp=game.coreHp;report.workshopLost=game.workshop.dead
    if(!game.coreHp){game.phase='lost';return}
    defenses(dt)
    if(!game.mobs.length&&game.spawned===game.waves[game.wave-1]){
      const won=game.wave===schedule.length
      game.phase=won?'won':'reward'
      if(!won){
        const shop=game.workshop
        if(run)game.xp+=game.waves[game.wave-1]
        const base=run?5+Math.floor(game.wave/3)+game.structuresOnPad.filter(id=>id==='store').length:3
        const shopIncome=run?.biome==='port'?3:2
        game.income={base,workshop:shop.built&&!shop.dead?shopIncome:0,lost:shop.dead?shopIncome:0,relic:owns('ledger')?2:0}
        game.gold+=game.income.base+game.income.workshop+game.income.relic
        shop.dead=false;shop.hp=map.workshop.hp
        game.wave++
        game.offers=rewardOffers()
      }
      for(const h of game.heroes){
        if(h.inactive)continue
        h.cast=null;h.command=null;h.ability=h.cd=h.shield=0
        if(won){if(!h.dead)anim(h,'victory');continue}
        anim(h,h.dead?'rise':'victory');h.dead=false;h.hp=h.max
        if(run&&game.wave%2===0){h.max+=4;h.hp=h.max;h.power+=1}
      }
    }
  }
  function frame(pose,t){
    const c=clips[pose]
    let ms=(c.loop?t%duration[pose]:t)*1000
    for(let i=0;i<c.ms.length;i++){
      ms-=c.ms[i]
      if(ms< -1e-6)return i
    }
    return c.ms.length-1
  }
  reset()
  return Object.assign(game,{map,tick,begin,order,ability,frame,reset,duration,impact,choice,applyGate,build,forecast,
    claimReward,towerStats,abilityCooldown,recruit,draftWall,draftWork,workCost,removeBuild,paths,record,intents,targetName,push,pushPreview,flood,coverage,towerSightlines,exposedApproach})
}
if(typeof module!=='undefined')module.exports=fortressBattle
