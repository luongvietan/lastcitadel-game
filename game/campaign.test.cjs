const assert=require('node:assert/strict')
const content=require('./content.js')
const make=require('./battle.js')
const {makeLowerFord}=require('./lower-ford.js')
const meta=require('../pixel_chars/Ho-Phong/motion/motion.json')

const profiles=Object.values(content.enemies)
assert.deepEqual([
  profiles.filter(e=>!e.elite&&!e.boss).length,
  profiles.filter(e=>e.elite).length,
  profiles.filter(e=>e.boss).length,
  content.variants.flat().length,Object.keys(content.towers).length,
  Object.keys(content.structures).length,content.upgrades.length,content.relics.length
],[10,4,3,8,8,12,60,30])
for(const enemy of profiles)assert(meta.actors[enemy.art])
assert.equal(new Set([...content.upgrades,...content.relics].map(card=>card.id)).size,90)
const sample=content.campaign(0,0,1042,2)
assert.deepEqual(sample,content.campaign(0,0,1042,2))
assert.notDeepEqual(sample.nights[3],content.campaign(0,0,1043,2).nights[3])
for(const lane of [0,1]){
  const entries=sample.nights.map(n=>n.filter(e=>e[1]===lane))
  assert.deepEqual(entries[0].map(([time,L,id])=>[time+lane*6,L,id]),entries[1])
}
for(const [region,layout,hero,pad,expected] of [
  [0,1,3,5,[[50,85],[90,70]]],
  [1,0,2,3,[[70,75],[95,60]]],
  [2,1,2,2,[[70,80],[100,75]]]
]){
  const run=content.campaign(region,layout,1042,hero)
  const cases=[1,2].map(night=>['A','B'].map(gate=>{
    const variant=make(meta,makeLowerFord(run),run)
    variant.wave=night
    assert(variant.choice(gate)&&variant.build(pad,'bolt')&&variant.begin())
    for(let i=0;i<4800&&variant.phase==='siege';i++){
      variant.tick(1/60);variant.events.length=0
    }
    assert.equal(variant.phase,'reward')
    return variant.coreHp
  }))
  assert.deepEqual(cases,expected)
  console.log(run.name,'paired schedules, core A/B',JSON.stringify(cases))
}
const tested=make(meta,makeLowerFord(sample),sample)
assert.equal(tested.heroes.filter(h=>!h.inactive).length,1)
assert(tested.recruit(1))
assert(!tested.recruit(0))
assert(tested.draftWall(0))
assert.equal(tested.workCost(),3)
assert(!tested.draftWall(4))
assert(tested.forecast()[0].path.includes(tested.map.works[0])===false)
assert(tested.applyGate()&&tested.gold===3)
assert(tested.works[0]==='wall')
assert(tested.draftWall(0)&&tested.applyGate())
assert(!tested.works[0])
assert(tested.build(2,'perch'))
assert.equal(tested.towerStats('bolt',2).range,7.4)
assert(tested.removeBuild(2,true))
assert.equal(tested.towerStats('bolt',2).range,5.9)
tested.gold=12
assert(tested.draftWork(2,'perch'))
assert.equal(tested.workCost(),6)
assert(tested.coverage().some(row=>row.i===tested.map.staticPads+2&&row.after.some(Boolean)))
assert(tested.applyGate()&&tested.gold===6)
assert.equal(tested.builds[tested.map.staticPads+2].type,'bolt')
assert(tested.draftWork(2,'oil'))
assert(tested.applyGate()&&tested.gold===2)
assert.equal(tested.builds[tested.map.staticPads+2].type,'oil')

const review=make(meta,makeLowerFord(sample),sample)
review.gold=20
assert(review.build(0,'store')&&review.build(1,'store'))
assert(review.build(2,'spear'))
review.earned.push(...content.relics.filter(r=>!r.tower||r.tower==='spear').map(r=>r.id))
review.wave=4
assert(review.begin())
review.spawned=review.waves[3]
review.tick(1/60)
assert.equal(review.income.base,8)
assert.equal(review.offers.length,3)
assert(review.offers[2]&&!review.earned.includes(review.offers[2].id))
assert(review.claimReward(review.offers[2].id))
const exhausted=make(meta,makeLowerFord(sample),sample)
assert(exhausted.build(2,'spear'))
const finalRelic=content.relics.find(card=>card.tower==='frost')
exhausted.earned.push(...content.relics.filter(card=>card!==finalRelic).map(card=>card.id),
  ...content.upgrades.filter(card=>!['spear','oil'].includes(card.tower)).map(card=>card.id))
exhausted.wave=4
assert(exhausted.begin())
exhausted.spawned=exhausted.waves[3]
exhausted.tick(1/60)
assert.equal(exhausted.offers[2],finalRelic)
assert(exhausted.claimReward(finalRelic.id))
assert(exhausted.begin())
const summit=content.campaign(2,0,1042,2,0,'pioneer')
const expedition=make(meta,makeLowerFord(summit),summit)
const freePad=expedition.structuresOnPad.indexOf('perch')
assert(freePad>=0&&!expedition.map.high.includes(freePad))
assert(!expedition.build(expedition.map.high[0],'perch'))

// Hãm xung promises the complete duration, not a bonus added to an invisible base.
const mortar=make(meta,makeLowerFord(sample),sample)
assert(mortar.build(3,'mortar'))
mortar.earned.push('mortar-u5')
assert(mortar.begin())
mortar.tick(1/60)
const salvo=mortar.mobs[0]
const emplacement=mortar.map.pads[3]
Object.assign(salvo,{x:emplacement.x-1,z:emplacement.z,path:[{x:emplacement.x-1,z:emplacement.z}],cursor:0})
mortar.builds[3].cd=0
mortar.tick(1/60)
assert.equal(salvo.slow,1.1)

// Siege rig armor must react to the particular counter, not every penetration shot.
function bossHit(region,type,high){
  const run=content.campaign(region,0,1042,2)
  const role=content.regions[region].boss
  run.nights[0]=[[0,0,role]]
  const test=make(meta,makeLowerFord(run),run)
  const pad=high?test.map.high[0]:test.map.pads.findIndex((_,i)=>!test.map.high.includes(i))
  test.heroes[2].dead=true
  assert(test.build(pad,type)&&test.begin())
  test.tick(1/60)
  const boss=test.mobs[0], base=boss.hp
  Object.assign(boss,{x:test.map.pads[pad].x-1,z:test.map.pads[pad].z,path:[],cursor:0})
  test.builds[pad].cd=0
  test.tick(1/60)
  assert(boss.hp<base)
  return boss.exposed>0
}
assert(!bossHit(0,'spear',true)&&bossHit(0,'oil',false))
assert(!bossHit(1,'spear',true)&&bossHit(1,'cinder',false))
assert(!bossHit(2,'spear',false)&&bossHit(2,'spear',true))

const alt=content.campaign(0,0,1042,2,0,'pioneer')
const pioneer=make(meta,makeLowerFord(alt),alt)
assert.equal(pioneer.structuresOnPad[0],'perch')
assert.equal(pioneer.gold,10)
assert(pioneer.heroes[2].range>tested.heroes[2].range)
assert(pioneer.build(2,'sluice')&&pioneer.begin())
assert(pioneer.flood()&&!pioneer.flood())
assert.equal(pioneer.orders,5)
pioneer.tick(1/60)
const runner=pioneer.mobs.find(a=>a.role>=4)
runner.cursor=3
runner.x=runner.path[2].x;runner.z=runner.path[2].z
const expected=pioneer.pushPreview(runner)
assert(expected&&pioneer.push(runner)&&pioneer.orders===4)
assert.deepEqual([runner.x,runner.z],[expected.tile.x,expected.tile.z])

// A locked crossbow keeps its direction after a lateral push.
const shotRun=content.campaign(0,0,1042,2)
const shotGame=make(meta,makeLowerFord(shotRun),shotRun)
assert(shotGame.begin())
shotGame.tick(1/60)
const [shooter,other]=shotGame.mobs
const original=shotGame.heroes[2]
const tile=(c,r)=>shotGame.map.cells.find(p=>p.c===c&&p.r===r)
Object.assign(shooter,tile(4,1),{role:6,pose:'attack',t:.306,cursor:5,
  cast:{mode:'line',dx:1,dz:0,reach:3,b:original,done:false}})
Object.assign(original,tile(5,1),{cd:10})
Object.assign(other,tile(5,2),{cd:10})
assert.equal(shotGame.intents()[0].target,original)
assert.equal(shotGame.pushPreview(shooter).target,other)
const before=other.hp
assert(shotGame.push(shooter))
shotGame.tick(1/60)
assert.equal(original.hp,original.max)
assert(other.hp<before)
assert.equal(shotGame.intents().length,0)

// The target will leave the ray during windup. Forecasting must not change the live state.
const moving=make(meta,makeLowerFord(shotRun),shotRun)
assert(moving.begin())
moving.tick(1/60)
const [movingShooter,movingTarget]=moving.mobs
Object.assign(movingShooter,tile(4,1),{role:6,pose:'attack',t:0,cursor:5,
  cast:{mode:'line',dx:1,dz:0,reach:3,b:movingTarget,done:false}})
Object.assign(movingTarget,tile(5,2),{path:[tile(5,2),tile(5,1),...moving.map.routes.A[0].slice(6)],cursor:1,speed:4.5})
const snapshot=[moving.time,movingTarget.x,movingTarget.z,moving.orders,movingShooter.cast.done]
assert.equal(moving.pushPreview(movingShooter).target,null)
assert.deepEqual([moving.time,movingTarget.x,movingTarget.z,moving.orders,movingShooter.cast.done],snapshot)
assert(moving.push(movingShooter))
for(let i=0;i<41;i++)moving.tick(1/60)
assert(moving.events.some(e=>e.kind==='miss'))

const crossing=make(meta,makeLowerFord(shotRun),shotRun)
assert(crossing.begin())
crossing.tick(1/60)
const [crossingShooter,crossingTarget]=crossing.mobs
Object.assign(crossingShooter,tile(4,1),{role:6,pose:'attack',t:0,cursor:5,
  cast:{mode:'line',dx:1,dz:0,reach:3,b:crossingTarget,done:false}})
Object.assign(crossingTarget,tile(5,1),{path:[tile(5,1),tile(5,2)],cursor:1,speed:4.5})
assert.equal(crossing.pushPreview(crossingShooter).target,crossingTarget)
assert(crossing.push(crossingShooter))
const locked=crossingShooter.cast
for(let i=0;i<41;i++)crossing.tick(1/60)
assert.equal(locked.resolvedTarget,crossingTarget)

function play(run){
  const map=makeLowerFord(run)
  assert(map.cells.filter(cell=>cell.type!=='#').every(cell=>
    Math.abs(cell.x-map.workshop.x)>=2.2||Math.abs(cell.z-map.workshop.z-.10)>=2.2))
  for(const gate of ['A','B'])for(const path of map.routes[gate]){
    assert(!path.includes(map.gates[map.opposite(gate)]))
    assert.equal(path.at(-1),map.core)
  }
  if(run.region===1)assert(map.routes.A[1].some(cell=>map.docks.includes(cell)))
  if(run.region===2)assert(map.routes.B[0].some(cell=>map.ridges.includes(cell)))
  for(const cell of map.works)for(const gate of ['A','B']){
    assert(map.entries.every(entry=>map.route(entry,map.core,gate,[cell])))
  }
  const simulate=require('./test-strategy.cjs')
  let proof=simulate(run,2)
  if(proof.game.phase!=='won')proof=simulate(run,1)
  const g=proof.game, bosses=proof.bosses
  assert.equal(g.phase,'won',run.name)
  assert.equal(g.wave,8)
  assert.equal(g.nightStats.length,8)
  assert.equal(g.earned.length,7)
  assert.equal(proof.claims,7)
  assert.deepEqual([...bosses],[content.regions[run.region].boss])
  assert(g.nightStats.every(n=>n.seconds>0&&n.damagingShots<=n.shots))
  assert(g.log.some(e=>e.kind==='layout'))
  console.log(run.name,'8 nights',Math.round(g.time)+'s','core',g.coreHp)
}

const boards=new Set()
for(let r=0;r<3;r++)for(let l=0;l<3;l++){
  const run=content.campaign(r,l,1042,2)
  boards.add(makeLowerFord(run).rows.join('/'))
  play(run)
}
assert.equal(boards.size,9)
play(content.campaign(1,1,911,2,1,'pioneer'))
console.log('PASS 9 maps, 8 nights, 90 cards, 3 bosses, seed, construction and tactical orders')
