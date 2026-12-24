const assert=require('node:assert/strict')
const create=require('./battle.js')
const meta=require('../pixel_chars/Ho-Phong/motion/motion.json')
const map=require('./lower-ford.js')
const game=create(meta)
const advance=(g,n)=>{for(let i=0;i<n;i++)g.tick(1/60)}

for(const [name,clip] of Object.entries(meta.clips)){
  let ms=0
  clip.ms.forEach((step,i)=>{
    assert.equal(game.frame(name,(ms+step*.5)/1000),i)
    ms+=step
  })
}
function routeChecks(){
  for(const id of ['A','B']){
    const routes=map.routes[id]
    assert.deepEqual(routes.map(p=>p.length-1),id==='A'?[14,20]:[20,14])
    for(const path of routes){
      assert(path.includes(map.gates[id]))
      assert(!path.includes(map.gates[map.opposite(id)]))
      assert.equal(path.at(-1),map.core)
      assert(path.slice(1).every((p,i)=>map.dist(p,path[i])===map.step))
    }
  }
  const a=game.forecast()
  assert(game.choice('B'))
  assert.equal(game.gate,'A')
  const b=game.forecast()
  assert(a[0].arrival<b[0].arrival&&b[1].arrival<a[1].arrival)
  assert(game.applyGate())
  assert.equal(game.gate,'B')
  assert(!game.choice('toString'))
  assert(!game.order(0,30,0))
  assert(!game.order(0,0,0))
  assert(!game.order(0,map.gates.A.x,map.gates.A.z))
  assert(game.order(0,map.gates.B.x,map.gates.B.z))
  assert(game.choice('A'))
  assert(!game.applyGate())
  assert(game.order(0,8,-6))
  advance(game,340)
  assert(game.applyGate())
  game.reset()
  console.log('PASS F1 connectivity, forecast, atomic gate, orders and blocked tiles')
}
routeChecks()
assert(game.build(3,'bolt'))
assert.equal(game.gold,3)
assert(!game.build(-1,'workshop'))
assert(!game.build(3,'oil'))
assert(game.begin())
assert(!game.choice('B'))
assert(!game.build(0,'oil'))
advance(game,1)
assert(game.ability(0))
assert(!game.ability(0))
const castTicks=Math.floor(game.impact.skill*60)
advance(game,castTicks)
assert(!game.events.some(e=>e.kind==='skill'))
advance(game,1)
assert.equal(game.events.filter(e=>e.kind==='skill').length,1)
advance(game,70)
assert.equal(game.events.filter(e=>e.kind==='skill').length,1)

const destroyed=create(meta)
assert(destroyed.build(-1,'workshop'))
destroyed.wave=2
assert(destroyed.begin())
destroyed.workshop.dead=true
destroyed.workshop.hp=0
destroyed.spawned=destroyed.waves[1]
destroyed.tick(1/60)
assert.equal(destroyed.income.lost,2)
assert.equal(destroyed.income.workshop,0)
assert.equal(destroyed.gold,7)
assert(!destroyed.workshop.dead&&destroyed.workshop.hp===map.workshop.hp)

// Compare from fresh copies of the same defense, before applying any rewards.
const lanes=(wave,lane)=>wave.filter(e=>e[1]===lane).map(([t,,role])=>[t,role])
assert.deepEqual(game.waves.slice(0,2),[11,11])
assert.deepEqual(lanes(game.schedule[0],0),lanes(game.schedule[1],0))
assert.deepEqual(lanes(game.schedule[0],1).map(([t,role])=>[t+6,role]),lanes(game.schedule[1],1))
const comparison=[]
for(const wave of [1,2]){
  for(const gate of ['A','B']){
    const g=create(meta)
    g.wave=wave
    assert(g.build(2,'bolt')&&g.choice(gate)&&g.begin())
    let leaks=0
    for(let frame=0;frame<3600&&g.phase==='siege';frame++){
      g.tick(1/60)
      leaks+=g.events.filter(e=>e.kind==='gate').length
      g.events.length=0
    }
    assert.equal(g.phase,'reward')
    comparison.push([g.coreHp,leaks])
    console.log('A/B',wave,gate,'HP',g.coreHp,'leaks',leaks)
  }
}
assert.deepEqual(comparison,[[48,4],[100,0],[100,0],[48,4]])

function finishNight(g){
  assert(g.begin())
  g.spawned=g.waves[g.wave-1]
  g.tick(1/60)
  assert.equal(g.phase,'reward')
  assert.equal(g.offers.length,3)
}
for(const [type,first,second,stats] of [
  ['bolt','sight','lever',{range:7.15,interval:.856}],
  ['mortar','shards','swivel',{blast:2.85,range:6.4}],
  ['oil','pitch','ember',{slow:1.36,damage:8}]
]){
  const g=create(meta)
  assert(g.build(2,type))
  finishNight(g)
  assert(!g.begin()&&!g.claimReward('fake')&&!g.order(0,8,0)&&!g.build(0,'oil'))
  assert(g.claimReward(first)&&!g.claimReward(first))
  finishNight(g)
  assert(g.claimReward(second))
  for(const [key,value] of Object.entries(stats))assert(Math.abs(g.towerStats(type)[key]-value)<1e-8)
  assert.deepEqual(g.earned,[first,second])
  g.reset()
  assert.equal(g.earned.length,0)
  assert.deepEqual(g.offers,[])
}
const funded=create(meta)
assert(funded.build(-1,'workshop'))
finishNight(funded)
assert(funded.claimReward('ledger'))
assert.equal(funded.gold,12)
finishNight(funded)
assert.equal(funded.income.relic,2)
assert.equal(funded.gold,19)
const alert=create(meta)
finishNight(alert)
assert(alert.claimReward('bell')&&alert.begin()&&alert.ability(0))
assert.equal(alert.heroes[0].ability,6)
const protectedCore=create(meta)
protectedCore.coreHp=70
finishNight(protectedCore)
assert(protectedCore.claimReward('seal')&&protectedCore.begin())
for(const h of protectedCore.heroes)h.dead=true
protectedCore.tick(1/60)
for(const expected of [70,57]){
  if(!protectedCore.mobs.some(m=>!m.dead))advance(protectedCore,76)
  const m=protectedCore.mobs.find(m=>!m.dead)
  Object.assign(m,{x:map.core.x,z:map.core.z,cursor:m.path.length-1})
  protectedCore.tick(1/60)
  assert.equal(protectedCore.coreHp,expected)
}
console.log('PASS 6 upgrades, 3 relics, single claim, economics, reset')

function play(build,gatePlan){
  const g=create(meta)
  let night=0
  const roles=new Set(), types=new Set(), outcomes=[]
  for(let tick=0;tick<13000;tick++){
    if(g.phase==='reward')assert(g.claimReward(g.offers[0].id))
    if(g.phase==='prep'&&night!==g.wave&&!g.heroes.some(h=>h.pose==='rise')){
      night=g.wave
      if(build){
        if(night===1){assert(g.build(-1,'workshop'));assert(g.build(3,'oil'))}
        if(night===2){assert.equal(g.income.workshop+g.income.lost,2);g.build(2,'oil')}
        if(night===3)g.build(5,'bolt')
      }
      if(night>1)outcomes.push(night+':'+g.coreHp+':'+g.gold)
      g.choice(gatePlan[night-1])
      assert(g.begin())
    }
    if(build&&tick%36===0)for(let i=0;i<4;i++)g.ability(i)
    g.tick(1/60)
    for(const m of g.mobs)roles.add(m.role)
    for(const e of g.events)types.add(e.kind)
    g.events.length=0
    if(['won','lost'].includes(g.phase))break
  }
  assert.equal(g.phase,build?'won':'lost')
  if(build){
    assert.equal(g.wave,3)
    assert.equal(g.earned.length,2)
    assert.deepEqual([...roles].sort(),[4,5,6,7,8])
  }
  assert(types.has('gate')||types.has('tower'))
  console.log(g.phase,gatePlan.join(''),g.coreHp,g.time.toFixed(2)+'s',outcomes.join(','))
  return g
}
const a=play(false,['A','A','A'])
const b=play(true,['B','A','B'])
assert(a.coreHp===0&&b.coreHp>0)
b.reset()
assert.equal(b.gold,8)
assert.equal(b.coreHp,100)
assert.equal(b.gate,'A')
assert(!b.workshop.built&&b.builds.every(x=>x===null))
console.log('PASS build cost, forecast lock, contact timing, five enemy roles, win, loss, reset')
