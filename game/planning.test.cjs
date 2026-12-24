// No UI clock: the prospective overlay must use the selected layout without spending gold.
const assert=require('node:assert/strict')
const content=require('./content.js'), make=require('./battle.js')
const {makeLowerFord}=require('./lower-ford.js')
const meta=require('../pixel_chars/Ho-Phong/motion/motion.json')
let placements=0
for(let region=0;region<3;region++)for(let layout=0;layout<3;layout++){
  const run=content.campaign(region,layout,1042,2), map=makeLowerFord(run), game=make(meta,map,run)
  for(const gate of ['A','B']){
    assert(game.choice(gate))
    for(const type of Object.keys(content.towers))for(let pad=0;pad<map.staticPads;pad++){
      const gold=game.gold,log=game.log.length
      const tiles=game.towerSightlines(pad,type)
      assert.equal(game.gold,gold);assert.equal(game.log.length,log);assert.equal(game.builds[pad],null)
      tiles.forEach((lane,i)=>assert(lane.every(p=>game.forecast()[i].path.includes(p))))
      // Compare the pre-purchase offer with the installed tower, then undo.
      assert(game.build(pad,type))
      const installed=game.coverage().find(row=>row.i===pad)
      assert.deepEqual(tiles.map(lane=>lane.length),installed.after)
      assert(game.removeBuild(pad,false))
      game.gold=gold
      placements++
    }
  }
}
const run=content.campaign(0,0,1042,2), map=makeLowerFord(run), game=make(meta,map,run)
const counts=()=>game.towerSightlines(3,'bolt').map(l=>l.length)
assert.deepEqual(counts(),[0,0])
const baseline=game.forecast().map(f=>f.arrival)
assert(game.choice('B'))
assert.deepEqual(counts(),[4,3])
assert(Math.abs(game.forecast()[0].arrival-game.forecast()[1].arrival-6.4466292135)<1e-7)
assert(game.choice('A'));assert(game.draftWork(0,'wall'))
assert.deepEqual(counts(),[1,1])
assert(game.forecast()[0].arrival>baseline[0])
assert.deepEqual(game.forecast(game.gate,game.works).map(f=>f.arrival),baseline)
assert.equal(game.gold,12);assert.equal(game.log.length,0)
assert(game.applyGate())
assert.equal(game.gold,9);assert.deepEqual(game.forecast(game.gate,game.works),game.forecast())
assert.deepEqual(game.towerSightlines(100,'unknown'),[[],[]])
console.log('PASS',placements,'placements across 9 maps/2 gates/8 towers; preview is read-only, honors terrain drafts and the committed route.')
