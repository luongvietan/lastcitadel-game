// New terrain authored from the Living Fortress board. Materials use the HD-2D reference kit.
const battlefield=runConfig?makeLowerFord(runConfig):lowerFord
const Y=battlefield.ground
const shop=battlefield.workshop
const basalt=mat(0x818899,tiles[0],2.7),lime=mat(0xddd2bb,tiles[0],2.9)
const damp=mat(0x858c74,tiles[3],2.42),mossy=mat(0x9aa372,tiles[3],3.1)
const clay=mat(0x9f5d47,tiles[1],2.3),metal=mat(0x565668),glassBlue=basic(0x32c7e4)
const darkWood=mat(0x503b32,tiles[1],2.2)
const roadColors=[mat(0xc5b6a1,tiles[2],2.6),mat(0xbbad96,tiles[2],2.6),mat(0xcfc0a8,tiles[2],2.6)]
const glows=[]
const snow=runConfig?.biome==='pass', harbor=runConfig?.biome==='port'
if(snow){
 basalt.color.setHex(0x9da9b7);damp.color.setHex(0xcfdde7);mossy.color.setHex(0xdbe9e8)
 const frostMat=tex(128,128,(ctx,w,h)=>{
   ctx.drawImage(tiles[3].image,0,0,w,h)
   const texture=ctx.getImageData(0,0,w,h)
   for(let i=0;i<texture.data.length;i+=4){
     const light=texture.data[i+1]*.38+144
     texture.data[i]=light;texture.data[i+1]=light+13;texture.data[i+2]=light+20
   }
   ctx.putImageData(texture,0,0)
 })
 damp.map=mossy.map=frostMat
 rockM.forEach(m=>m.color.setHex(0xafb5bf))
 paving.color.setHex(0xbccfdb);roof.color.setHex(0x648aa6)
 roadColors.forEach(m=>m.color.setHex(0xc5d4dd))
}
if(harbor){
 basalt.color.setHex(0x6d827d);damp.color.setHex(0x7c997d);roof.color.setHex(0x996550)
 lime.color.setHex(0xe1b794)
}
const glowMap=tex(48,48,(c,w)=>{
 const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2)
 g.addColorStop(0,'#ffda91');g.addColorStop(.21,'#ff983779');g.addColorStop(1,'#ff932600')
 c.fillStyle=g;c.fillRect(0,0,w,w)
})
function torch(x,y,z,size=1){
 cyl(iron,x,y+.36*size,z,.044,.076,.72*size,8)
 cyl(iron,x,y+.74*size,z,.17*size,.081*size,.19*size,8)
 cyl(glass,x,y+.88*size,z,.045*size,.115*size,.24*size,7)
 const glow=new T.Sprite(new T.SpriteMaterial({map:glowMap,depthWrite:false,transparent:true,color:0xffb15f}))
 glow.position.set(x,y+.94*size,z);glow.scale.setScalar(size*2.2);scene.add(glow);glows.push(glow)
 const light=new T.PointLight(0xffad59,size*12,4.8,1.65);light.position.copy(glow.position);scene.add(light)
}
function foundation(x,z,w,d,top=Y){
 box(basalt,x,top/2-.24,z,w,top+.48,d)
 box(base,x,top-.41,z,w+.04,.16,d+.035)
 box(lightStone,x,top-.12,z,w+.065,.115,d+.062)
}
function groundPath(p){
 const {x,z,r,c}=p, size=battlefield.step
 foundation(x,z,size+.025,size+.025)
 box(roadColors[(r+c*7)%3],x,Y-.045,z,size+.02,.09,size+.02)
 if(battlefield.docks.includes(p)){
   for(let i=-4;i<=4;i++)box(darkWood,x+i*.21,Y+.008,z,.195,.028,1.95)
   for(const side of [-1,1])box(oak,x,Y+.036,z+side*.79,1.94,.055,.12)
 }
 if(battlefield.ridges.includes(p)){
   for(const side of [-1,1]){
     box(lightStone,x+side*.70,Y+.012,z,.24,.029,1.90)
     box(basalt,x+side*.86,Y+.05,z,.045,.055,1.9)
   }
 }
 if(battlefield.shallows.includes(p)){
   box(mossy,x,Y-.003,z,1.87,.02,1.04)
   for(let i=0;i<3;i++)box(lime,x-.53+i*.49,Y+.033,z,.27,.05,.17)
 }
 for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const q=battlefield.locate(x+dx*size,z+dz*size)
   if(q&&q.type!=='#'&&q.type!=='P')continue
   box(lime,x+dx*.92,Y+.045,z+dz*.92,dz?1.92:.13,.14,dz?.13:1.92)
   if((r+c)%2===0){
     const ax=x+dx*.79,az=z+dz*.79
     box(trim,ax,Y+.155,az,.2,.25,.2)
     box(lightStone,ax,Y+.28,az,.255,.09,.255)
   }
 }
}
for(const p of battlefield.cells){
 if(p.type==='#')continue
 if(p.type==='P'){
   foundation(p.x,p.z,1.8,1.8)
   box(paving,p.x,Y-.04,p.z,1.8,.08,1.8)
   cyl(base,p.x,Y+.09,p.z,.64,.79,.18,8,PI/8)
   cyl(lime,p.x,Y+.21,p.z,.59,.65,.09,8,PI/8)
   cyl(wood,p.x,Y+.28,p.z,.54,.57,.06,8,PI/8)
 }else groundPath(p)
}

function towerCap(x,z,y,r){
 cyl(base,x,y,z,r*1.07,r,.25,8,PI/8)
 for(let i=0;i<8;i++){
   const a=i*TAU/8
   box(lightStone,x+cos(a)*r*.86,y+.25,z+sin(a)*r*.86,.37,.46,.39,-a)
 }
}
function bastion(x,z,r,h){
 cyl(basalt,x,Y+h*.5,z,r*.89,r,h,8,PI/8)
 cyl(lime,x,Y+.16,z,r*1.02,r*1.06,.29,8,PI/8)
 cyl(base,x,Y+h-.22,z,r*1.03,r*.93,.2,8,PI/8)
 towerCap(x,z,Y+h,r)
 for(let s of [-1,1]){
   box(iron,x+s*r*.34,Y+h*.58,z+r*.83,.14,.44,.075)
   box(lime,x+s*r*.34,Y+h*.34,z+r*.83,.28,.07,.135)
 }
}
function lodge(x,z,w,d,h,b=Y,cover=clay){
 box(basalt,x,b+.34,z,w+.08,.68,d+.06)
 box(plaster,x,b+.68+h*.5,z,w,h,d)
 box(darkWood,x,b+.72+h,z,w+.12,.18,d+.12)
 box(darkWood,x,b+.77,z,w+.14,.14,d+.09)
 for(let j of [-1,1]){
   box(cover,x+j*w*.25,b+h+.97,z,w*.59,.15,d+.55,0,0,-j*.44)
   box(darkWood,x+j*w*.49,b+.58+h*.55,z,w*.065,h+.35,d+.095)
 }
 box(cover,x,b+h+1.25,z,.22,.16,d+.6)
 for(let j of [-1,1]){
   box(wood,x+j*w*.24,b+h*.65+.64,z+d*.51,.35,.51,.09)
   box(glass,x+j*w*.24,b+h*.65+.64,z+d*.538,.22,.31,.04)
   box(wood,x+j*w*.24,b+h*.65+.64,z+d*.565,.037,.31,.03)
 }
 box(wood,x,b+.69,z+d*.51,.54,.86,.12)
}
function crateScene(x,z,b=Y,w=.48){
 box(darkWood,x,b+w/2,z,w,w,w)
 for(let i of [-1,1]){
   box(wood,x+i*w*.36,b+w*.53,z,w*.14,w*.94,w+.025)
   box(oak,x,b+w*.83,z,w+.025,w*.12,w+.026)
 }
}
function reed(x,z,y,height){
 for(let i=0;i<5;i++){
   const h=height*range(.55,1.08),dx=range(-.2,.2),dz=range(-.2,.2)
   cyl(i%2?moss:oak,x+dx,y+h*.38,z+dz,.012,.046,h,4)
 }
}

foundation(13.4,0,5.3,9.8)
box(paving,13.4,Y-.06,0,5.33,.12,9.84)
for(let s of [-1,1]){
 bastion(11.5,s*2.6,1.08,2.05)
 blastFence(13.8,s*4.4)
 torch(10.7,Y,s*1.52,.93)
 banner(13.45,Y+3.25,s*2.35,.78,1.58,s*PI/2)
}
function blastFence(x,z){
 box(basalt,x,Y+.55,z,4.45,1.1,.42)
 box(lime,x,Y+1.11,z,4.5,.2,.58)
 for(let i=-4;i<=4;i++)box(stone,x+i*.46,Y+1.35,z,.26,.37,.47)
}
lodge(14.1,0,3.45,3.85,1.88,Y,roof)
flag(14.6,Y+4.05,.65,1.25)
torch(10.02,Y,0,.8)
cyl(base,10,Y+.10,0,.72,.79,.20,8,PI/8)
cyl(gold,10,Y+.21,0,.56,.66,.10,8,PI/8)
cyl(glassBlue,10,Y+.61,0,.32,.45,.65,6,PI/6)

for(let s of [-1,1]){
 const entry=battlefield.entries[s<0?0:1],z0=entry.z
 foundation(-14.7,z0,5.5,3.55,1.53)
 box(damp,-14.7,1.48,z0,5.53,.12,3.56)
 for(let i=0;i<8;i++)crateScene(-13.8+range(-3,.6),z0+range(-1.5,1.5),1.55,range(.29,.53))
 torch(-12.6,1.55,z0+s*1.13,.84)
 if(harbor){
   lodge(-14.2,z0+s*3.4,3.15,2.0,1.22,.3,clay)
   for(let i=0;i<4;i++)box(darkWood,-15.4+i*.76,.48,z0+s*2.2,.73,.3,1.76)
   box(darkWood,-6.8,.21,z0+s*3.5,2.65,.42,.71)
   box(oak,-6.8,.44,z0+s*3.5,1.77,.12,.62)
 }
 if(snow){
   for(let i=0;i<8;i++)rock(-8+i*3.7,.08,s*10.25,1.75,2.1+range(.2,2.1),1.65)
 }

 box(mossy,-14.8,.43,s*12,13,1.9,7.7)
 box(damp,0,.41,s*14.5,32,1.6,7)
 for(let i=0;i<34;i++){
   const x=range(-19,18), z=s*range(10.2,18.4)
   if(Math.abs(z)>11.2){
     rock(x,.9,z,range(.62,1.75),range(.58,1.78),range(.65,1.35))
     if(!harbor||i%3===0)tree(x,1.15,z,range(2,5.9),snow?1:i%9===0?2:i%3===0?0:1)
   }else reed(x,z,0,range(.35,.95))
 }
 for(let i=0;i<27;i++){
   const x=range(-16.5,17.9),z=s*range(8.4,10.25)
   if(Math.hypot(x-shop.x,z-shop.z)<2.6)continue
   rock(x,-.10,z,range(.4,.92),range(.59,1.57),range(.43,.86));reed(x+.21,z,.12,range(.2,.99))
 }
}
if(harbor){
 for(const x of [-9,-4,1]){
   const z=11.8
   foundation(x,z,3.92,4.24,1.19)
   lodge(x,z,3.5,3.42,1.18,1.19,x===-4?roof:clay)
   for(let i=0;i<5;i++)crateScene(x-1.5+i*.68,z-2.19,.84,.48+(i%3)*.11)
   for(const dx of [-1.64,1.64])cyl(oak,x+dx,.55,z-2.25,.09,.13,1.36,8)
 }
 const craneX=-5,craneZ=8.9
 box(darkWood,craneX,1.38,craneZ,.24,2.74,.28)
 box(oak,craneX,2.65,craneZ-.67,.26,.26,1.83)
 box(iron,craneX,1.93,craneZ-1.45,.04,1.4,.04)
 crateScene(craneX,craneZ-1.45,.91,.44)
}
if(snow){
 for(const p of battlefield.cover){
   rock(p.x,Y-.10,p.z,.94,2.35,.94)
   rock(p.x+.16,Y+.63,p.z-.22,.49,.88,.49)
 }
 for(let i=0;i<26;i++){
   const x=range(-17,18),z=(i%2?1:-1)*range(11.2,17)
   box(lime,x,1.23,z,range(.6,2.5),.11,range(.5,1.1),range(0,PI))
 }
}
foundation(shop.x,shop.z+.10,2.14,2.14,.88)
box(damp,shop.x,.86,shop.z+.10,2.17,.08,2.17)
for(let i=0;i<3;i++)crateScene(shop.x+range(-.78,.78),shop.z+.97,.91,.25)
for(let i=0;i<38;i++){
 const x=range(-15,14),z=range(-8,8)
 const p=battlefield.locate(x,z)
 if(!p||p.type!=='#'||Math.hypot(x-shop.x,z-shop.z)<2.4)continue
 rock(x,-.29,z,range(.22,.9),range(.37,1.23),range(.31,.72))
 if(i%2===0)reed(x,z,.06,range(.2,.64))
}

if(runConfig){
 const shelterX=-.7,shelterZ=.1
 foundation(shelterX,shelterZ,5,3.8,1.07)
 box(paving,shelterX,1.04,shelterZ,5.04,.1,3.84)
 lodge(shelterX-1.21,shelterZ-.52,1.67,1.75,.88,1.09,snow?roof:clay)
 lodge(shelterX+1.49,shelterZ-.52,1.18,1.24,.72,1.09,roof)
 for(let i=0;i<5;i++)crateScene(shelterX-1.74+i*.56,shelterZ+1.42,1.09,.29)
 for(let x=-2.75;x<=1.45;x+=.6)box(basalt,x,1.36,shelterZ-1.78,.47,.51,.24)
 torch(shelterX+.1,1.08,shelterZ+.58,.62)
}

function kit(){
 const group=new T.Group();scene.add(group)
 function add(geometry,material,x,y,z){
   const o=new T.Mesh(geometry,material);o.position.set(x,y,z);o.receiveShadow=true;group.add(o);return o
 }
 return {group, box:(m,x,y,z,w,h,d)=>add(new T.BoxGeometry(w,h,d),m,x,y,z),
   cylinder:(m,x,y,z,rt,rb,h)=>add(new T.CylinderGeometry(rt,rb,h,8),m,x,y,z)}
}
const doors=Object.entries(battlefield.gates).map(([id,p])=>{
 const f=kit();f.group.position.set(p.x,Y,p.z)
 for(let s of [-1,1]){
   f.box(basalt,0,.71,s*.85,.62,1.38,.38)
   f.box(lime,0,1.39,s*.85,.72,.19,.51)
   torch(p.x+.06,Y+1.53,p.z+s*.85,.69)
 }
 f.box(darkWood,0,1.64,0,.47,.21,1.9);f.box(gold,0,1.77,0,.26,.09,.34)
 const grate=kit()
 grate.group.position.set(p.x,Y,p.z)
 for(let i=-4;i<=4;i++){
   grate.box(i%2?iron:metal,0,.53,i*.17,.12,1.09,.075)
   grate.cylinder(iron,0,1.15,i*.17,0,.069,.2)
 }
 for(let y of [.17,.62,.93])grate.box(darkWood,0,y,0,.19,.078,1.51)
 return {id,p,grate:grate.group}
})
const workshopModel=kit()
workshopModel.group.position.set(shop.x,.9,shop.z)
workshopModel.box(plaster,0,.71,0,1.85,1.32,1.52)
workshopModel.box(darkWood,0,.33,0,2.04,.62,1.64)
workshopModel.box(wood,.15,.49,.783,.58,.84,.09)
workshopModel.box(glass,-.51,.93,.783,.36,.34,.09)
for(let s of [-1,1]){
 const t=workshopModel.box(roof,s*.49,1.51,0,1.12,.145,1.98)
 t.rotation.z=-s*.4
}
workshopModel.box(basalt,.58,1.68,-.32,.35,.66,.36)
workshopModel.box(lime,.58,2.02,-.32,.41,.105,.41)
const modelTowers=new Map(), modelWorks=new Map(), modelSites=new Map()
const scorchMarks=[battlefield.core,battlefield.workshop].map((p,i)=>{
 const group=kit()
 group.group.position.set(p.x,i?.91:Y+.012,p.z)
 const ash=basic(0x26181b,{transparent:true,opacity:.58,depthWrite:false})
 for(let k=0;k<7;k++){
   const plate=group.box(ash,Math.cos(k*2.4)*.53,.014,Math.sin(k*2.4)*.6,.35+k*.047,.02,.2+k*.036)
   plate.rotation.y=k*.57;plate.visible=false
 }
 return group.group
})
function structureModel(p,type){
 const f=kit()
 f.group.position.set(p.x,Y,p.z)
 if(type==='wall'){
   f.box(basalt,0,.48,0,.63,.94,1.75)
   f.box(lightStone,0,.98,0,.72,.16,1.83)
   for(const z of [-.62,0,.62])f.box(lime,0,1.14,z,.59,.28,.35)
 }else if(type==='perch'){
   f.cylinder(basalt,0,.32,0,.52,.66,.64);f.cylinder(lime,0,.66,0,.66,.51,.14)
 }else{
   const x=.59,z=.49
   if(type==='beacon'){
     f.cylinder(lightStone,x,.34,z,.09,.17,.68)
     f.cylinder(glassBlue,x,.78,z,.17,.12,.23)
     f.box(gold,x,.94,z,.28,.08,.27)
   }else if(type==='cistern'){
     f.cylinder(basalt,x,.23,z,.25,.28,.42)
     f.cylinder(glassBlue,x,.45,z,.21,.21,.03)
   }else if(type==='palisade'){
     for(let i=-1;i<=1;i++)f.cylinder(oak,x,.35,z+i*.16,0,.08,.66)
     f.box(iron,x,.29,z,.10,.1,.5)
   }else if(type==='forge'){
     f.box(basalt,x,.24,z,.45,.48,.42)
     f.box(glass,x-.23,.24,z,.025,.16,.21)
     f.cylinder(iron,x+.09,.59,z,.085,.095,.31)
   }else if(type==='infirmary'){
     f.box(plaster,x,.20,z,.45,.40,.50)
     f.box(plaster,x,.42,z,.51,.07,.56)
     f.box(clay,x,.465,z,.12,.02,.34)
     f.box(clay,x,.465,z,.32,.02,.12)
   }else if(type==='sluice'){
     f.box(basalt,x,.22,z,.46,.43,.49)
     f.cylinder(metal,x,.57,z,.20,.20,.12)
     f.box(glassBlue,x-.22,.23,z,.03,.12,.3)
   }else{
     const band=type==='magazine'?gold:oak
     f.box(darkWood,x,.23,z,.45,.46,.51)
     for(const dx of [-.15,.15])f.box(band,x+dx,.25,z,.07,.50,.56)
     if(type==='store')f.box(wood,x,.58,z,.36,.23,.33)
   }
 }
 return f.group
}
function buildModel(i,type,elevated){
 const p=battlefield.pads[i], f=kit()
 f.group.position.set(p.x,Y+.23+(elevated?.55:0),p.z)
 f.cylinder(basalt,0,.23,0,.49,.63,.5);f.cylinder(lime,0,.49,0,.64,.58,.16)
 if(type==='bolt'){
   f.box(oak,0,.74,0,.5,.43,.51);f.box(wood,0,1.03,0,1.09,.12,.19)
   f.box(iron,.16,1.04,0,.49,.16,.19);f.box(gold,.08,1.14,0,.75,.067,.075)
 }else if(type==='mortar'){
   f.box(darkWood,0,.71,0,.78,.33,.77)
   const tube=f.cylinder(iron,0,1,0,.2,.27,.69);tube.rotation.z=-.52
   const barrel=f.cylinder(metal,.15,1.25,0,.229,.226,.17);barrel.rotation.z=-.52
 }else if(type==='oil'){
   f.cylinder(wood,0,.7,0,.46,.35,.44)
   f.cylinder(iron,0,.71,0,.47,.49,.11);f.cylinder(gold,0,.95,0,.32,.39,.13)
   f.box(metal,-.47,.79,0,.69,.12,.31);f.box(glass,-.64,.89,0,.25,.038,.17)
 }else{
   const color=type==='frost'||type==='watch'?glassBlue:type==='bell'?clay:type==='cinder'?glass:iron
   f.cylinder(iron,0,.81,0,.30,.44,.46);f.cylinder(color,0,1.21,0,.20,.35,.46)
   if(type==='spear'||type==='watch'){
     f.box(wood,-.12,1.13,0,1.35,.17,.18)
     f.box(gold,.12,1.18,0,.22,.15,.85)
   } else {
     for(const dx of [-.37,.37])f.box(color,dx,1.05,0,.16,.52,.17)
     if(type==='bell')f.cylinder(gold,0,1.45,0,.20,.29,.18)
   }
 }
 return f.group
}
function syncDefenses(game){
 for(const d of doors)d.grate.position.y=Y+(game.gate===d.id?1.27:0)
 workshopModel.group.visible=game.workshop.built
 workshopModel.group.rotation.z=game.workshop.dead?.18:0
 workshopModel.group.position.y=game.workshop.dead?.56:.9
 scorchMarks.forEach((group,i)=>group.children.forEach((mark,k)=>{
   mark.visible=k<Math.min(7,(i?game.scars.workshop:game.scars.core)*2)
 }))
 function sync(models,i,key,create){
   const old=models.get(i)
   if(old?.key===key)return
   if(old){
     old.group.traverse(o=>{if(o.geometry)o.geometry.dispose()})
     scene.remove(old.group);models.delete(i)
   }
   if(key)models.set(i,{key,group:create()})
 }
 game.builds.forEach((b,i)=>{
   const feature=game.structuresOnPad[i]
   const raised=battlefield.high.includes(i)||feature==='perch'||game.works[i-battlefield.staticPads]==='perch'
   const site=feature??(raised?'perch':null)
   sync(modelTowers,i,b?.type&&b.type+raised,()=>buildModel(i,b.type,raised))
   sync(modelSites,i,site,()=>structureModel(battlefield.pads[i],site))
 })
 game.works.forEach((id,i)=>{
   const wall=id==='wall'?id:null
   sync(modelWorks,i,wall,()=>structureModel(battlefield.works[i],wall))
 })
}
bake()
