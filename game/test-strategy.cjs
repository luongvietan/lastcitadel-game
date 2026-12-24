const assert=require('node:assert/strict')
const content=require('./content'),{makeLowerFord}=require('./lower-ford'),battle=require('./battle')
const meta=require('../pixel_chars/Ho-Phong/motion/motion.json')
function simulate(run,style,mono=null){
 const map=makeLowerFord(run), g=battle(meta,map,run)
 let phase=0, tells=0, claims=0
 const bosses=new Set()
 for(let i=0;i<72000;i++){
   if(g.phase==='reward'){
     assert.equal(new Set(g.offers.map(card=>card.id)).size,3)
     assert(g.offers.every(card=>!g.earned.includes(card.id)))
     assert(!g.begin())
     assert(g.claimReward((style===0||mono?g.offers[0]:g.offers.find(a=>a.id==='ledger')??g.offers[0]).id))
     claims++
   }
   if(g.phase==='prep'&&g.wave!==phase&&!g.heroes.some(h=>h.pose==='rise')){
      phase=g.wave
      if(mono){
         g.choice(mono.gate)
         const slot=mono.exact?mono.pads[phase-1]:mono.pads.find(p=>!g.builds[p])
         if(slot!=null){
           const built=g.build(slot,mono.type)
           if(mono.exact)assert(built,'Review strategy must build on the scheduled pad')
         }
      }else if(style===0){
         if(phase===1){g.build(3,'bolt');g.build(4,'mortar')}
         if(phase===2)g.build(6,'bolt')
         if(phase===3)g.build(1,'bolt')
      }else{
         g.choice(phase%2===0?'A':'B')
         if(phase===1){g.build(3,'bolt');g.build(4,'mortar')}
         if(phase===2)g.recruit(1)
         if(phase>=3){
           if(style===2&&phase===3){g.draftWork(phase%2===0?0:1,'oil');g.applyGate()}
           const plan=style===2?[[6,'frost'],[1,'spear'],[2,'bell'],[5,'oil'],[0,'watch'],[7,'cinder']]:
             [[2,'oil'],[5,'frost'],[6,'spear'],[7,run.region===1?'watch':'mortar'],[1,'cinder'],[0,run.region===2?'watch':'bell']]
           for(const [pad,id] of plan)g.build(pad,id)
           g.build(-1,'workshop')
           if(phase===8){
             const counter=run.region===0?(style===1?'frost':'bell'):run.region===1?(style===1?'watch':'cinder'):'watch'
             const slot=run.region===2?4:3
             const old=g.builds[slot]
             if(old?.type!==counter&&g.gold+Math.floor((old?g.towers[old.type].cost:0)/2)>=g.towers[counter].cost){
               g.removeBuild(slot,false);g.build(slot,counter)
             }
           }
           if(phase>=4){g.build(3,'forge');g.build(6,'magazine');g.build(7,'beacon')}
           const lane=run.region===1?1:0
           const weight=phase===8?2:0
           const score=gate=>{
             g.choice(gate)
             return g.coverage().reduce((sum,row)=>sum+row.after[0]+row.after[1]+weight*row.after[lane],0)
           }
           const a=score('A'),b=score('B')
           g.choice(a>b?'A':b>a?'B':(phase%2===0?'A':'B'))
         }
      }
      if(!g.begin())throw Error('begin')
   }
   if(!mono&&style>0&&g.phase==='siege'&&g.mobs.some(m=>!m.dead)&&i%90===0){
     const boss=g.mobs.find(m=>m.boss&&!m.dead)
     if(g.coreHp<89||g.orders>3&&g.heroes.some(h=>!h.dead&&h.hp<h.max*.56))g.ability(1)
     if(g.wave===8&&g.elapsed>=72){
       if(boss&&map.dist(boss,g.heroes[2])<g.heroes[2].range+2&&boss.exposed<1.1)g.ability(2)
     }else if(g.orders>3||g.wave<8&&g.elapsed>59||g.mobs.filter(m=>!m.dead).length>7)g.ability(2)
   }
   g.tick(1/60);g.events.length=0
   for(const m of g.mobs)if(m.boss){bosses.add(m.role);if(m.cast&&!m.dead)tells++}
   if(g.phase==='lost'||g.phase==='won')break
 }
 assert(['lost','won'].includes(g.phase),run.name+' did not finish with strategy '+style)
 return {game:g,windup:tells>0,claims,bosses}
}

module.exports=simulate
