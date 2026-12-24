const assert=require('node:assert/strict')
const content=require('./content')
const simulate=require('./test-strategy.cjs')
const names=['Bốn tháp giữ A','Xuyên giáp và hồi phục','Máng dầu, pháo và khống chế']
for(const style of [0,1,2]){
 let wins=0,bossNights=0,pristine=0
 for(const seed of [1042,911,42]){
   let won=0
   for(let region=0;region<3;region++)for(let layout=0;layout<3;layout++){
     const run=content.campaign(region,layout,seed,2)
     const {game,windup}=simulate(run,style)
     const win=game.phase==='won'
     if(win)won++
     if(windup)bossNights++
     if(win&&game.nightStats.every(n=>n.hp===100))pristine++
   }
   wins+=won
   console.log(names[style],seed,won+'/9')
 }
 console.log('TOTAL',names[style],wins+'/27',bossNights+' boss windups',pristine+' runs with 100% core at every dawn')
 if(style===0)assert(wins<=4&&bossNights>0&&pristine===0)
 else assert(wins>=18)
}
const reviewSeeds=[1042,911,42,214,2048,17,12345,2026,777,314159]
let spearWins=0,spearClean=0
for(const seed of reviewSeeds){
  let wins=0
  for(let region=0;region<3;region++)for(let layout=0;layout<3;layout++){
    const {game}=simulate(content.campaign(region,layout,seed,2),0,{type:'spear',gate:'A',pads:[4,3,1],exact:true})
    if(game.phase!=='won')continue
    wins++
    if(game.nightStats.every(n=>n.hp===100))spearClean++
  }
  spearWins+=wins
  console.log('Review: 3 Nỏ xuyên',seed,wins+'/9')
}
console.log('TOTAL 3 Nỏ xuyên',spearWins+'/90','pristine',spearClean)
assert(spearWins<=18&&spearClean===0)

// Search both fixed gates and keep the cheapest first three/four available builds.
for(const type of Object.keys(content.towers)){
  for(const gate of ['A','B']){
    let wins=0,pristine=0
    for(const seed of [17,2026])for(let region=0;region<3;region++)for(let layout=0;layout<3;layout++){
      const pads=gate==='A'?[4,3,1,6]:[5,3,2,7]
      const {game}=simulate(content.campaign(region,layout,seed,2),0,{type,gate,pads})
      if(game.phase!=='won')continue
      wins++
      if(game.nightStats.every(n=>n.hp===100))pristine++
    }
    console.log('Một loại tháp',type,'cổng '+gate,wins+'/18','pristine',pristine)
    assert(wins<=13&&pristine<=4)
  }
}
for(const style of [0,1,2]){
 let wins=0
 for(const seed of [214,2048])for(let region=0;region<3;region++)for(let layout=0;layout<3;layout++){
   const {game}=simulate(content.campaign(region,layout,seed,2),style)
   if(game.phase==='won')wins++
 }
 console.log('ADDITIONAL',names[style],wins+'/18')
 if(style===0)assert(wins<=4)
 else assert(wins>=11)
}
