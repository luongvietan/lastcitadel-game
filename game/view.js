// Render the siege and the route preview on the authored battlefield.
function mountSiege(images,meta){
 const game=fortressBattle(meta,battlefield,runConfig)
 const {map}=game
 const heroes=['Hộ vệ','Công binh','Xạ thủ','Pháp sư',...game.enemyNames]
 const powers=['Khiên thành','Gia cố','Mưa tên','Băng trận']
 const help=['Giảm 75% sát thương cho cả đội trong 4 giây.','Sửa 18% độ bền lõi và hồi 32 máu cho mỗi tướng còn đứng.','Bắn loạt tên vào nhóm địch gần nhất.','Đóng băng đường tiến quân, làm chậm địch trong vùng.']
 const poses={idle:'Đứng nghỉ',walk:'Đi bộ',run:'Chạy',attack:'Tấn công',skill:'Kỹ năng',hit:'Trúng đòn',down:'Gục ngã',rise:'Đứng dậy',victory:'Chiến thắng'}
 const directions=['Nam','Đông nam','Đông','Đông bắc','Bắc','Tây bắc','Tây','Tây nam']
 const overlay=$('effects'),ctx=overlay.getContext('2d'),groundY=map.ground,ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-groundY)
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let selected=runConfig?.role??0,freeze=false,speed=1,angle=7,mag=1,timer=0,point=null,oldPhase='',acc=0,fx=[],lastHud=''
 const figures=new Map()
 const started=performance.now()
 let pauseMs=0,previousFrame=started,dispatchTarget=null,lastIntent='',lastPush=''
 let dispatchCache=null
 let exposedTiles=[],breachReplay=null,sightTiles=[],sightRange=0
 function dispatchPreview(){
   if(!freeze||!dispatchTarget)return null
   if(!dispatchCache||dispatchCache.enemy!==dispatchTarget||dispatchCache.time!==game.time||dispatchCache.orders!==game.orders){
     dispatchCache={enemy:dispatchTarget,time:game.time,orders:game.orders,detail:game.pushPreview(dispatchTarget)}
   }
   return dispatchCache.detail
 }
 let outcomeLogged=false
 const planned=()=>game.works.some((id,i)=>id!==game.draftWorks[i])
 const noWall=()=>map.works.filter((_,i)=>['wall','perch'].includes(game.works[i]))
 const games=game.waves.length
 const campaign=Boolean(runConfig)
 $('siteName').textContent=runConfig?.name??'Đồn Hạ Lưu'
 document.title='Last Citadel · '+$('siteName').textContent
 $('progress').replaceChildren(...game.waves.map(()=>document.createElement('i')))
 $('campaignBuild').hidden=!campaign
 $('construction').hidden=!campaign
 $('recruit').hidden=!campaign
 $('spawnSchedule').hidden=!campaign
 $('shortBuild').hidden=campaign
 $('rewardCatalogLabel').textContent=campaign?'Xem 60 nâng cấp và 30 relic':'Xem 6 nâng cấp và 3 relic'
 if(campaign){
   const helpDialog=$('help')
   helpDialog.querySelector('small').textContent=$('siteName').textContent
   helpDialog.querySelector('h2').textContent='Thủ thành qua tám đêm'
   const [routeHelp,buildHelp,keys]=helpDialog.querySelectorAll('p')
   routeHelp.textContent='Chọn A hoặc B để so tuyến. Mở Cải tạo tuyến để đặt thử tường chắn, bệ nỏ hoặc máng dầu. Xem số ô mỗi tháp bắn được rồi chốt công sự.'
     buildHelp.textContent='Nỏ xuyên ưu tiên quân giáp và xuyên tối đa hai mục tiêu. Địch vừa cháy vừa chậm nhận thêm sát thương. Kỹ năng Xạ thủ và Pháp sư có thể làm hở giáp trùm trong chốc lát. Pháo địch có thể làm tháp ngừng bắn.'
   const tacticalHelp=document.createElement('p')
   tacticalHelp.textContent='Khi tạm dừng, chọn địch để xem lệnh đẩy. Dự báo tính tới lúc đòn chạm với các lệnh đang có. Xả hào nếu đã dựng cửa xả. Cả đội dùng chung 6 lệnh mỗi đêm.'
   keys.before(tacticalHelp)
 }
 for(const [id,tower] of Object.entries(game.towers))$('towerChoice').add(new Option(tower.name+' · '+tower.cost+' vàng',id))
 for(const [id,structure] of Object.entries(game.structures)){
   if(!['gate','wall','workshop'].includes(id))$('structureChoice').add(new Option(structure.name+' · '+structure.cost+' vàng',id))
 }

 let pad=3, panelOpen=innerWidth>630, towerHint=null, geometryStamp=''
 const prep=()=>game.phase==='prep'
 const laneColors=['#ffcf79','#82dfef']
 const shops=['bolt','mortar','oil']
 function syncWorld(){
   const key=[game.gate,game.workshop.built,game.workshop.dead,game.scars.core,game.scars.workshop,
     ...game.builds.map(b=>b?.type),...game.structuresOnPad,...game.works].join('/')
   if(key===geometryStamp)return
   geometryStamp=key;syncDefenses(game);dirty=true
 }
 const front=(a)=>(a.dir-angle+16)%8
 const coords=(id,d,pose,f)=>[(d%2*8+f)*meta.cell,Math.floor((meta.clips[pose].row+d)/2)*meta.cell]
 function cell(c,id,d,pose,f,x=0,y=0,size=96){
   c.imageSmoothingEnabled=false
   const [u,v]=coords(id,d,pose,f)
   c.drawImage(images[id],u,v,96,96,x,y,size,size)
 }
 function actor(a){
   const tile=document.createElement('canvas')
   tile.width=tile.height=96
   const texture=new T.CanvasTexture(tile)
   texture.colorSpace=T.SRGBColorSpace;texture.minFilter=texture.magFilter=T.NearestFilter;texture.generateMipmaps=false
   // The deck is one walkable plane. Keep the formation readable behind parapets.
   const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,fog:false,depthTest:false,depthWrite:false,alphaTest:.45,transparent:true}))
   sprite.center.set(meta.pivot[0]/meta.cell,1-meta.pivot[1]/meta.cell);sprite.renderOrder=7
   scene.add(sprite)
   const sh=mesh(new T.PlaneGeometry(1.25,.88),basic(0x1d1017,{map:aoMap,transparent:true,depthWrite:false,side:T.DoubleSide}),0,0,0)
   sh.rotation.x=-PI/2;sh.renderOrder=3
   const o={sprite,sh,texture,c:tile.getContext('2d'),key:''}
   figures.set(a,o);return o
 }
 function project(x,z,h=0){
   const v=new T.Vector3(x,groundY+h,z).project(camera)
   return [(v.x+1)*innerWidth*.5,(1-v.y)*innerHeight*.5]
 }
 function drawUnits(){
   const units=[...game.heroes.filter(h=>!h.inactive),...game.mobs]
   for(const [a,o] of figures)if(!units.includes(a)){
     scene.remove(o.sprite,o.sh);o.texture.dispose();o.sprite.material.dispose();o.sh.material.dispose();o.sh.geometry.dispose();figures.delete(a)
   }
   for(const a of units){
     const o=figures.get(a)||actor(a),f=game.frame(a.pose,a.t),dir=front(a)
     const key=[dir,a.pose,f].join(':')
     if(key!==o.key){
        o.key=key;o.c.clearRect(0,0,96,96);cell(o.c,a.art,dir,a.pose,f);o.texture.needsUpdate=true
     }
     const size=a.boss?4.4:a.elite?3.9:a.role===5?2.65:a.role>=4?3.05:3.28
     o.sprite.position.set(a.x,groundY+.055,a.z);o.sprite.scale.setScalar(size)
     o.sprite.material.color.set(a.flash>0?0xff9978:a.slow>0?0x80e0ff:a.dead?0x928997:a.tint)
     o.sprite.material.opacity=a.dead&&a.role>=4?Math.min(1,2.7*(1-a.t/game.duration.down)):1
     o.sh.position.set(a.x,groundY+.04,a.z)
     o.sh.material.opacity=a.dead?.4:.94
   }
 }
 function notify(msg){$('toast').textContent=msg;$('toast').hidden=false;timer=2.35}
 function view(){
   const narrow=innerWidth<600
   yaw=angle*PI/4;pitch=narrow?.88:.75;zoom=mag
   cx=.6;cy=2.05;cz=0;dirty=true
 }
 function refreshCamera(){
   updateCamera()
   const aspect=innerWidth/innerHeight
   const w=Math.abs(cos(yaw))*15+Math.abs(sin(yaw))*8.7
   const h=(Math.abs(sin(yaw))*14+Math.abs(cos(yaw))*8.7)*sin(pitch)+1.4
   const tight=innerWidth<=630, rightMargin=!tight&&prep()?Math.min(300,innerWidth*.28):0
   const available=(innerWidth-rightMargin)/innerHeight
   const vertical=tight?(prep()&&panelOpen?.49:.66):.78
   const half=Math.max(h/vertical,w/available*1.04,9)/mag
   const dx=half*aspect*rightMargin/innerWidth
   const dy=half*(tight&&prep()&&panelOpen?-.36:-.025)
   Object.assign(camera,{left:-half*aspect+dx,right:half*aspect+dx,top:half+dy,bottom:-half+dy})
   camera.updateProjectionMatrix();camera.updateMatrixWorld();riverReflection();dirty=false
 }
 function ring(x,z,r,color,stroke=2){
   ctx.beginPath()
   for(let i=0;i<=36;i++)ctx.lineTo(...project(x+cos(TAU*i/36)*r,z+sin(TAU*i/36)*r,.035))
   ctx.strokeStyle=color;ctx.lineWidth=stroke;ctx.stroke()
 }
 function paintUI(){
   const W=innerWidth,H=innerHeight,scale=H/(camera.top-camera.bottom),ratio=Math.min(2,devicePixelRatio)
   if(overlay.width!==Math.round(W*ratio)||overlay.height!==Math.round(H*ratio)){
     overlay.width=Math.round(W*ratio);overlay.height=Math.round(H*ratio);overlay.style.width=W+'px';overlay.style.height=H+'px'
   }
   ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H)
   function label(x,y,t,color,size=14){
     ctx.fillStyle=color;ctx.textAlign='center';ctx.font='bold '+size+'px Segoe UI';ctx.lineWidth=3;ctx.strokeStyle='#101321'
     ctx.strokeText(t,x,y);ctx.fillText(t,x,y)
   }
   if(prep()){
     const change=game.gate!==game.previewGate||planned()
     function drawLine(path,lane,prior){
       if(!path)return
       ctx.save();ctx.lineJoin='round';ctx.lineCap='round'
       ctx.setLineDash(prior?[4,5]:lane?[9,5]:[])
       ctx.beginPath()
       path.forEach((p,i)=>{
         const move=path[1].r===path[0].r?{x:0,z:lane?.15:-.15}:{x:0,z:0}
         const pos=project(p.x+move.x,p.z+move.z,.07)
         if(i===0)ctx.moveTo(...pos);else ctx.lineTo(...pos)
       })
       ctx.strokeStyle=prior?'#e1ddc1b0':'#10191e';ctx.lineWidth=prior?1.7:5.2;ctx.stroke()
       if(!prior){
         ctx.strokeStyle=laneColors[lane];ctx.lineWidth=2.5;ctx.stroke()
         ctx.setLineDash([]);ctx.fillStyle=laneColors[lane]
         for(let i=1;i<path.length;i+=2){
           const p=path[i],q=path[i-1]
           const [x,y]=project(p.x*.58+q.x*.42,p.z*.58+q.z*.42,.08)
           const [rx,ry]=project(p.x,p.z,.08),a=Math.atan2(ry-y,rx-x)
           ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.beginPath();ctx.moveTo(4,0);ctx.lineTo(-4,-4);ctx.lineTo(-4,4);ctx.fill();ctx.restore()
         }
       }
       ctx.restore()
     }
     if(change)game.paths(game.gate,game.works).forEach((path,lane)=>drawLine(path,lane,true))
     game.paths(game.previewGate,game.draftWorks).forEach((path,lane)=>drawLine(path,lane,false))
     if(campaign&&panelOpen){
       // Small pips sit beside the route: keep arrows and uncovered × marks visible.
       ctx.save();ctx.strokeStyle='#162b2a';ctx.fillStyle='#a9ede1';ctx.lineWidth=1
       for(const tile of sightTiles){
         const [x,y]=project(tile.x,tile.z,.08)
         ctx.beginPath();ctx.arc(x,y+5,2.25,0,TAU);ctx.fill();ctx.stroke()
       }
       ctx.restore()
     }
     for(const tile of new Set(exposedTiles.flat())){
       const [x,y]=project(tile.x,tile.z,.08)
       ctx.strokeStyle='#f58c74';ctx.lineWidth=1.8
       ctx.beginPath();ctx.moveTo(x-3,y-3);ctx.lineTo(x+3,y+3);ctx.moveTo(x-3,y+3);ctx.lineTo(x+3,y-3);ctx.stroke()
     }
     if(breachReplay){
       const {at,trail,started}=breachReplay, elapsed=(performance.now()-started)/1000
       if(elapsed>2.4)breachReplay=null
       else{
         const index=Math.min(trail.length-1,Math.floor(elapsed*10))
         const p=trail[index], [x,y]=project(p.x,p.z,.5)
         ring(p.x,p.z,.65,'#ff8b71',3)
         label(x,y,'Thủng tuyến · '+at.toFixed(1)+'s','#ffd4a3',12)
       }
     }
     map.works.forEach((p,i)=>{
       const [x,y]=project(p.x,p.z,.26)
       const code={wall:'▥',perch:'↑',oil:'≈'}
       if(game.draftWorks[i])label(x,y,code[game.draftWorks[i]]+' '+(i+1),'#ffce86',12)
       else label(x,y,'◇ '+(i+1),'#e7d4b0',11)
     })
     if(campaign){
       const [x,y]=project(map.merge.x,map.merge.z,.60)
       label(x,y,'◆','#ffe6b3',14)
     }
     map.entries.forEach((p,i)=>{
       const [x,y]=project(p.x,p.z,.92)
       label(x,y,'Cửa '+(i===0?'Bắc':'Nam'),laneColors[i],12)
     })
     for(const [id,p] of Object.entries(map.gates)){
       const [x,y]=project(p.x,p.z,2.04)
       label(x,y,id+(game.previewGate===id?' · MỞ':' · ĐÓNG'),game.previewGate===id?'#cefbad':'#ffd3aa',12)
     }
     map.pads.slice(0,map.staticPads).forEach((p,i)=>{
       const [x,y]=project(p.x,p.z,.35)
       if(!game.builds[i])label(x,y+3,String(i+1),i===pad?'#ffe0a5':'#f1e9d8',12)
       if(i===pad)ring(p.x,p.z,.7,'#ffda82',2.1)
     })
     const build=game.builds[pad]
     const range=campaign?sightRange:game.towerStats(towerHint||build?.type,pad)?.range
     if(range&&panelOpen)ring(map.pads[pad].x,map.pads[pad].z,range,'#8ed9e9a9',1.7)
     const [x,y]=project(map.workshop.x,map.workshop.z,game.workshop.built?1.6:.35)
     label(x,y,game.workshop.built?'Xưởng':'Đất xưởng','#ecd097',12)
   }
   {
     const [x,y]=project(map.core.x,map.core.z,1.38)
     label(x,y,'LÕI','#a3e4f9',11)
   }
   const focus=game.heroes[selected]
   if(!focus.dead){
     ring(focus.x,focus.z,.61,'#231d1b',4);ring(focus.x,focus.z,.61,'#ffda82',2)
     const [x,y]=project(focus.x,focus.z)
     const v=y-scale*2.12-(reduce?0:2*sin(game.time*4))
     ctx.fillStyle='#ffe197';ctx.beginPath();ctx.moveTo(x-7,v-6);ctx.lineTo(x+7,v-6);ctx.lineTo(x,v+1);ctx.closePath();ctx.fill()
     const walk=point?map.route(map.locate(focus.x,focus.z),point,game.gate,noWall()):focus.command
     if(walk?.length&&!freeze){
       ctx.setLineDash([4,5]);ctx.strokeStyle='#ffda85cd';ctx.lineWidth=1.8
       ctx.beginPath();ctx.moveTo(x,y)
       for(const p of walk)ctx.lineTo(...project(p.x,p.z))
       ctx.stroke();ctx.setLineDash([])
       const dest=walk.at(-1);ring(dest.x,dest.z,.47,'#ffe9af')
     }
   }
   for(const a of [...game.heroes,...game.mobs]){
     if(a.dead)continue
     const [x,y]=project(a.x,a.z),enemy=a.role>=4
     if(a.shield>0)ring(a.x,a.z,.7,'#91e7ff',2)
     if(a.slow>0)ring(a.x,a.z,.54,'#9adcf8',2)
     const top=Math.round(y-scale*(a.elite?2.21:enemy?1.74:1.97)),width=Math.max(16,Math.min(49,scale*.85))
     if(game.phase==='siege'||a.hp!==a.max){
       ctx.fillStyle='#190f17';ctx.fillRect(x-width/2-1,top-1,width+2,6)
       ctx.fillStyle=enemy?'#ef6852':a.shield?'#94e5ff':'#73deb2';ctx.fillRect(x-width/2,top,width*a.hp/a.max,4)
     }
     if(a.boss){
       const condition=a.exposed>0?' · Hở giáp':''
       label(x,top-7,(game.enemyNames[a.role-4]??'Trùm').toUpperCase()+condition,a.exposed>0?'#a0f2ff':'#ffc27b',12)
     }
     else if(a.elite)label(x,top-5,'◆','#ffa850')
     if(!campaign&&a.cast&&!a.cast.done && (a.role===6||a.boss)){
       const b=a.cast.b
       ctx.setLineDash([5,5]);ctx.strokeStyle='#ff886ddd';ctx.lineWidth=a.boss?2.6:1.6
       ctx.beginPath();ctx.moveTo(...project(a.x,a.z,.8));ctx.lineTo(...project(b.x,b.z,.45));ctx.stroke();ctx.setLineDash([])
     }
   }
   if(campaign&&game.phase==='siege'){
     const intents=game.intents()
     intents.forEach(({actor,x,z},i)=>{
       const [ox,oy]=project(actor.x,actor.z,.9),[tx,ty]=project(x,z,.37)
       ctx.setLineDash([5,5]);ctx.strokeStyle='#fb846bd9';ctx.lineWidth=2
       ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(tx,ty);ctx.stroke();ctx.setLineDash([])
       label(ox,oy-26,''+(i+1),'#ffb899')
       ring(x,z,actor.cast.mode==='bomb'?1.38:.42,'#ff8f75',1.8)
     })
     const pending=dispatchPreview()
     if(pending)ring(pending.tile.x,pending.tile.z,.62,'#8beaff',3)
     if(game.floodTime>0||game.floodReady&&freeze)ring(map.merge.x,map.merge.z,4.3,'#77d8ffaa',2)
   }
   for(const e of fx){
     const age=game.time-e.start,t=age/e.life
     const [x,y]=project(e.X,e.Z,.88),[u,v]=project(e.x,e.z,1)
     const hue=e.kind==='heal'?'#90ffd2':e.role===3?'#8ce6ff':e.role>=4?'#ff8c75':'#ffe297'
     ctx.save();ctx.globalAlpha=Math.max(0,1-t*t)
     if(e.kind==='impact'){
       if(!reduce){
         ctx.strokeStyle=hue;ctx.lineWidth=2;ctx.beginPath()
         if(e.role===2||e.role===3||e.role===6||e.role===-2){
            ctx.moveTo(u+(x-u)*Math.min(1,t*4),v+(y-v)*Math.min(1,t*4));ctx.lineTo(x,y)
         }else{
            const angle=Math.atan2(y-v,x-u);ctx.arc(u,v,scale*.91,angle-.9+t,angle+.5+t)
         }
         ctx.stroke()
         for(let i=0;i<9;i++){
           const a=i*2.4,r=scale*(.1+t*.78)*(i%2?.6:1)
           ctx.fillStyle=hue;ctx.fillRect(x+cos(a)*r,y+sin(a)*r,3,3)
         }
       }
       label(x,y-scale*(1+t*.9),'−'+e.value,hue)
     }else if(e.kind==='skill'){
       ring(e.X,e.Z,(.35+2.6*t),hue,3)
       label(x,y-scale*1.5,powers[e.role],hue,16)
     }else if(e.kind==='heal')label(x,y-scale*(1+t),'✚',hue,22)
     else if(e.kind==='gate')label(x,y-scale,'Lõi −'+e.value+'%',hue,17)
     else if(e.kind==='seal')label(x,y-scale,'Ấn giữ lõi','#a3e4f9',15)
     else if(e.kind==='workshop')label(x,y-scale,'Xưởng bị phá','#ff996c',15)
     else if(e.kind==='tower')ring(e.X,e.Z,.35+1.15*t,game.towers[e.value]?.tint??hue,2)
     else if(e.kind==='bomb')ring(e.X,e.Z,1.38*t,'#ffaa80',3)
     else if(e.kind==='miss')label(x,y,'Trượt','#e8b8a0',13)
     else if(e.kind==='jam')label(x,y,'Tháp bị gián đoạn','#ffa17c',13)
     else if(e.kind==='interrupt')label(x,y,'Đã cắt đòn','#9fe4ff',13)
     else if(e.kind==='push')label(x,y,'Đẩy lùi','#9be8ff',13)
     else if(e.kind==='flood')ring(map.merge.x,map.merge.z,4.3*t,'#9be8ff',3)
     ctx.restore()
   }
 }
 function choose(i){if(game.heroes[i].inactive)return;selected=i;point=null;lastHud='';hud()}
 function timingNote(){
   if(game.wave===1)return 'Cùng xuất phát: Bắc 0s · Nam 0s.'
   if(game.wave===2)return 'Cùng đội hình đêm 1. Tốp Nam xuất phát muộn 6s.'
   if(!campaign)return 'Húc Thành xuất phát từ cửa Nam vào giây 6,2.'
   return ['Nỏ địch có thể nhắm xưởng. Dừng trận để xem đường đạn.','Hai hướng có tinh nhuệ. Dùng tháp xuyên giáp.',
     'Pháo Phu khóa ô trên mặt đường. Dời quân khỏi vùng đỏ.','Quân nhẹ và giáp đổi thứ tự xuất hiện.',
     'Đợt hỗn hợp trước cuộc vây hãm cuối.',bossHint()][game.wave-3]
 }
 function bossHint(){
   if(runConfig?.biome==='river')return 'Húc Thành đến giây 74. Máng dầu, tháp sương hoặc tháp chấn làm hở giáp.'
   if(runConfig?.biome==='port')return 'Pháo Đài Nổi đến giây 74. Tách tháp ra. Nỏ canh hoặc lò than làm hở giáp.'
   return 'Xe Kích Sơn đến giây 74. Đặt tháp nỏ, nỏ xuyên hoặc nỏ canh trên bệ cao để làm hở giáp.'
 }
 function biomeNote(){
   if(runConfig?.biome==='river')return 'Triều cao làm chậm quân trên nửa ngoài tuyến Nam. Mực nước đổi mỗi 14 giây.'
   if(runConfig?.biome==='port')return 'Lối bến vòng qua cổng Nam và làm chậm giáp nặng. Xưởng thu 3 vàng mỗi sáng.'
   if(runConfig?.biome==='pass')return 'Đường lưng núi vòng qua cổng Bắc. Vách đá cản bắn thẳng; dùng bệ cao hoặc pháo.'
   return ''
 }
 function incomeNote(){
   const {base,workshop,lost,relic}=game.income
   return 'Bình minh +'+base+' vàng'+(workshop?' · Xưởng +'+workshop:lost?' · Xưởng hỏng, mất '+lost:'')+
     (relic?' · Sổ tiếp tế +'+relic:'')
 }
 function ownedNames(){
   return game.earned.map(id=>game.rewards.find(card=>card.id===id).name).join(' · ')
 }
 function showRewards(){
   const dialog=$('rewards')
   $('rewardTitle').textContent='Qua đêm '+(game.wave-1)+' · Chọn một phần thưởng'
   $('dawnReport').textContent=incomeNote()+' · Lõi '+game.coreHp+'% · Có '+game.gold+' vàng'
   if(campaign)$('dawnReport').textContent+=' · '+game.xp+' điểm kinh nghiệm chung'
   const [north,south]=game.forecast()
   $('nextThreat').textContent='Đêm '+game.wave+' · '+north.count+' quân cửa Bắc, '+south.count+
     ' quân cửa Nam. '+timingNote()
   $('rewardChoices').replaceChildren(...game.offers.map(card=>{
     const button=document.createElement('button')
     button.className='rewardCard'+(card.tower?'':' relic')
     button.dataset.reward=card.id
     const type=document.createElement('small'), name=document.createElement('b')
     const effect=document.createElement('span'), action=document.createElement('strong')
     type.textContent=card.tower?'Nâng cấp · '+game.towers[card.tower].name:card.hero!=null?'Nâng cấp · '+heroes[card.hero]:'Relic'
     name.textContent=card.name;effect.textContent=card.note;action.textContent='Nhận phần thưởng'
     button.append(type,name,effect,action)
     button.onclick=()=>{
       if(!game.claimReward(card.id))return
       dialog.close()
       notify('Đã nhận '+card.name)
       view();hud();$('start').focus()
     }
     return button
   }))
   $('rewardCatalog').open=false
   dialog.showModal()
 }
 $('rewards').oncancel=e=>e.preventDefault()
 $('rewardLibrary').replaceChildren(...game.rewards.map(card=>{
   const item=document.createElement('li'), name=document.createElement('b')
   name.textContent=card.name
   item.append(name,' · '+card.note)
   return item
 }))
 const buttons=game.heroes.map((a,i)=>{
   const b=document.createElement('button');b.className='hero';b.title=heroes[i]+' · '+powers[i]+' — '+help[i]
   b.innerHTML='<kbd>'+(i+1)+'</kbd><canvas width="48" height="54"></canvas><span class="copy"><span class="label">'+heroes[i]+'</span><span class="track" style="display:block"><i class="fill"></i></span><em></em></span>'
   const c=b.querySelector('canvas').getContext('2d')
   cell(c,i,1,'idle',0,-19,-15,86)
   b.onclick=()=>choose(i);$('heroes').appendChild(b);return b
 })
 // Compare first arrivals, not entire waves. Times ignore combat, tide and slows.
 const tenths=n=>(Math.round(n*10)/10).toFixed(1).replace('.',',')
 function leadNote(rows){
   if(rows.some(f=>!Number.isFinite(f.arrival)))return 'Chưa có hai tuyến thông'
   const delta=rows[0].arrival-rows[1].arrival
   if(Math.round(Math.abs(delta)*10)===0)return 'Hai tốp đầu đến cùng lúc'
   return (delta<0?'Bắc':'Nam')+' đến trước '+tenths(Math.abs(delta))+' giây'
 }
 function updateJunction(rows,changed){
   $('junction').hidden=!campaign
   if(!campaign)return
   $('junctionLead').textContent=leadNote(rows)
   $('junctionBase').hidden=false
   $('junctionBase').textContent=changed?'Bản đã chốt ('+game.gate+'): '+leadNote(game.forecast(game.gate,game.works)):
     'Ước tính khi không bị làm chậm hay giao chiến.'
   $('junction').title='So thời điểm quân đầu tiên của mỗi hướng tới ô ◆ trước lõi, chưa tính giao chiến hay hiệu ứng làm chậm.'
 }
 function updateSight(){
   if(!campaign||!prep())return
   const built=game.builds[pad]?.type, type=built??$('towerChoice').value
   const lanes=game.towerSightlines(pad,type)
   sightTiles=[...new Set(lanes.flat())]
   sightRange=game.towerStats(type,pad,game.draftWorks)?.range??0
   const title=document.createElement('b'), note=document.createElement('small')
   title.textContent=(built?'Đã dựng: ':'Xem thử: ')+game.towers[type].name+' · Bệ '+(pad+1)
   note.textContent='● Ô bắn được: Bắc '+lanes[0].length+' · Nam '+lanes[1].length
   $('sightReadout').replaceChildren(title,note)
   $('sightReadout').title='Mỗi hướng đếm riêng các ô đường trong tầm và góc bắn; không phải số địch sẽ trúng.'
 }
 function hud(){
   const siege=game.phase==='siege',a=game.heroes[selected],alive=game.mobs.filter(m=>!m.dead).length
   const remain=game.waves[game.wave-1]-game.spawned+alive
   const rising=game.heroes.some(h=>h.pose==='rise')
   const stamp=[game.phase,game.wave,game.coreHp,game.gate,game.previewGate,game.gold,remain,freeze,rising,selected,pad,panelOpen,...game.builds.map(b=>b?.type),game.workshop.built,game.workshop.dead,...game.structuresOnPad,...game.draftWorks,planned(),game.earned.length,game.orders,...game.heroes.map(h=>[h.hp,Math.ceil(h.ability),h.inactive])].join('/')
   const deployment=prep()?game.heroes.map(h=>[h.home.x,h.home.z]).join('/'):''
   const hudKey=stamp+'|'+deployment
   if(hudKey===lastHud)return
   lastHud=hudKey
   $('hp').style.width=game.coreHp+'%';$('life').textContent=game.coreHp+'%'
   $('plan').hidden=!prep()
   $('planToggle').setAttribute('aria-expanded',String(panelOpen))
   $('planContent').hidden=!panelOpen
   $('goldCount').textContent=game.gold+' vàng'
   if(prep()){
     $('gateA').setAttribute('aria-pressed',String(game.previewGate==='A'))
     $('gateB').setAttribute('aria-pressed',String(game.previewGate==='B'))
     const changed=game.gate!==game.previewGate||planned()
     $('gateApply').disabled=!changed||game.gold<game.workCost()
     $('gateApply').textContent=changed?'Chốt mở '+game.previewGate+(planned()?' và công sự':''):'Đang mở cổng '+game.gate
     const rows=game.forecast()
     updateJunction(rows,changed)
     $('forecast').replaceChildren(...rows.map((f,i)=>{
       const row=document.createElement('div')
       const hint=f.roles.map(id=>heroes[id]).join(', ')
       row.innerHTML='<b>'+(i===0?'Bắc':'Nam')+'</b> · '+f.count+' quân · '+(f.steps==null?'Bị chặn':f.steps+' bước · tới '+f.arrival.toFixed(1)+'s')+'<span>'+hint+'</span>'
       row.title='Giờ tới điểm hợp tuyến khi không bị cản. Tốp đầu xuất phát lúc '+f.first+' giây.'
       return row
     }))
     $('waveTiming').textContent=[timingNote(),biomeNote()].filter(Boolean).join(' ')
     $('pad').value=pad
     for(const type of shops)$(type).disabled=Boolean(game.builds[pad])||game.gold<game.towers[type].cost
     $('workshop').disabled=game.workshop.built||game.gold<4
     $('workshop').textContent=game.workshop.built?'Xưởng đang hoạt động':
       'Xưởng · 4 vàng · +'+(runConfig?.biome==='port'?3:2)+' mỗi sáng'
     $('income').textContent=game.income.base?incomeNote():'Tới điểm hợp tuyến nếu địch đi liên tục.'
     $('earned').hidden=!game.earned.length
     $('earned').textContent=ownedNames()
     if(campaign){
       $('spawnList').replaceChildren(...game.schedule[game.wave-1].map(([time,lane,role])=>{
         const item=document.createElement('li')
         item.textContent=time.toFixed(1)+'s · '+(lane===0?'Bắc':'Nam')+' · '+game.enemyNames[role-4]
         return item
       }))
       $('draftNote').textContent='Chốt tốn '+game.workCost()+' vàng · Còn '+(game.gold-game.workCost())+' vàng.'
       ;[...$('works').children].forEach((input,i)=>input.value=game.draftWorks[i]??'')
       const covered=game.coverage()
       const lines=covered.filter(row=>row.before.some((value,i)=>value!==row.after[i]))
       exposedTiles=game.exposedApproach()
       $('coverage').dataset.uncovered=String(new Set(exposedTiles.flat()).size)
       const bossLane=runConfig?.region===1?1:0
       const bossWeight=campaign&&game.wave===8?2:0
       $('coverage').dataset.covered=String(covered.reduce((sum,row)=>
         sum+row.after[0]+row.after[1]+bossWeight*row.after[bossLane],0))
       $('coverage').textContent=lines.length?lines.map(({i,type,before,after})=>
         (i<map.staticPads?'Bệ '+(i+1):'Ô '+(i-map.staticPads+1))+' '+game.towers[type].name+
         ' · Bắc '+before[0]+' → '+after[0]+' · Nam '+before[1]+' → '+after[1]).join('\n'):
         'Độ phủ tính theo ô đường đi trong tầm và góc bắn.'
       $('coverage').textContent+='\nDấu × trên đường chỉ ô nằm ngoài tầm phòng thủ.'
       $('breachReplay').hidden=!game.nightStats[game.wave-2]?.firstBreach
       ;[...$('recruits').children].forEach((b,i)=>{
          b.hidden=!game.heroes[i].inactive
          b.disabled=game.gold<6||game.heroes.filter(h=>!h.inactive).length>=2
       })
       syncOfferButtons();updateSight()
     }
   }
   $('wave').textContent=(siege?'ĐÊM ':'NGÀY ')+game.wave+'　/　'+games
   $('state').textContent=freeze?'Tạm dừng':siege?remain+' địch còn lại':game.phase==='reward'?'Nhận phần thưởng':game.phase==='won'?'Giữ vững thành':game.phase==='lost'?'Thất thủ':'Bố trí phòng tuyến'
   document.querySelectorAll('#progress i').forEach((el,i)=>el.classList.toggle('on',i<game.wave))
   buttons.forEach((b,i)=>{
     const h=game.heroes[i];b.setAttribute('aria-pressed',String(selected===i))
     b.dataset.hp=String(h.hp)
     b.dataset.maxHp=String(h.max)
     b.hidden=h.inactive
     b.classList.toggle('dead',h.dead);b.querySelector('i').style.width=h.hp*100/h.max+'%'
     b.querySelector('em').textContent=h.dead?'Đã gục':h.ability>0?'Hồi '+Math.ceil(h.ability)+'s':powers[i]
     b.setAttribute('aria-label',heroes[i]+' '+h.hp+'/'+h.max+' HP, '+b.querySelector('em').textContent)
   })
   $('tips').textContent=siege?'Chọn tướng để ra lệnh • Chạm đường lát để điều quân':'Chọn tướng rồi chạm đường lát để bố trí đội hình.'
   $('explain').textContent=freeze?'Trận đang dừng.':siege?(a.dead?'Tướng đã gục. Chọn đồng đội khác.':help[selected]):game.waves[game.wave-1]+' quân đang tập kết. Giữ vững lõi đồn.'
   $('start').disabled=!freeze&&(!(prep()||siege)||rising||siege&&(a.dead||a.ability>0||campaign&&game.orders<1))
   $('start').innerHTML=(freeze?'Tiếp tục':game.phase==='reward'?'Chọn phần thưởng':rising?'Đang hồi phục':siege?powers[selected]+(a.ability>0?' · '+Math.ceil(a.ability)+'s':''):'Bắt đầu đêm '+game.wave)+' <kbd>Space</kbd>'
   $('pause').textContent=freeze?'▶':'Ⅱ';$('pause').setAttribute('aria-pressed',String(freeze))
 }
 function act(){
   if(freeze){togglePause();return}
   if(prep()){
     game.gateReason=$('reason').value
     if(!game.begin())notify('Kiểm tra vàng, đường quân và vị trí tướng trước khi chốt.')
     else{breachReplay=null;view()}
   }
   else if(game.phase==='siege'&&!game.ability(selected))notify('Chưa có mục tiêu, kỹ năng đang hồi hoặc đã hết lệnh.')
   point=null;hud()
 }
 function togglePause(){freeze=!freeze;point=null;dispatchTarget=null;hud()}
 function rotate(n){angle=(angle+n+8)%8;point=null;view()}
 function target(e){
   ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera)
   const hit=ray.ray.intersectPlane(plane,new T.Vector3())
   return hit?map.locate(hit.x,hit.z):null
 }
 canvas.addEventListener('pointermove',e=>{point=e.pointerType==='mouse'&&!freeze?target(e):null
   if(!map.canWalk(point,game.gate,noWall()))point=null})
 canvas.addEventListener('pointerleave',()=>point=null)
 canvas.addEventListener('pointerdown',e=>{
   if(e.button!==0)return
   if(freeze){
     if(campaign&&game.phase==='siege'){
       const close=game.mobs.filter(m=>!m.dead).map(m=>{
         const [x,y]=project(m.x,m.z,.85)
         return {m,d:Math.hypot(x-e.clientX,y-e.clientY)}
       }).sort((a,b)=>a.d-b.d)[0]
       dispatchTarget=close?.d<31?close.m:null
     }
     return
   }
   const click=target(e)
   if(prep()&&click?.type==='P'){
     pad=map.pads.indexOf(click);panelOpen=true;hud();view();return
   }
   if(prep()&&['A','B'].includes(click?.type)){
     game.choice(click.type);panelOpen=true;hud();view();return
   }
   const px=innerHeight/(camera.top-camera.bottom)
   const found=game.heroes.map((a,i)=>{if(a.inactive)return {i,n:Infinity};const [x,y]=project(a.x,a.z);return {i,n:Math.hypot(x-e.clientX,(y-.78*px-e.clientY)*.58)}}).sort((a,b)=>a.n-b.n)[0]
   if(found.n<Math.max(15,.49*px)){choose(found.i);return}
   if(!click||!game.order(selected,click.x,click.z))notify(game.heroes[selected].dead?'Chọn tướng còn đứng.':'Chọn ô đường trống và có lối tới.')
   point=null
 })
 canvas.addEventListener('wheel',e=>{e.preventDefault();mag=clamp(mag*Math.exp(-e.deltaY*.001),.78,1.75);view()},{passive:false})
 $('start').onclick=act;$('left').onclick=()=>rotate(-1);$('right').onclick=()=>rotate(1)
 $('speed').onclick=()=>{speed=speed===1?2:1;$('speed').textContent=speed+'×'}
 $('pause').onclick=togglePause;$('guide').onclick=()=>$('help').showModal()
 document.querySelectorAll('.close,.closeHelp').forEach(b=>b.onclick=()=>b.closest('dialog').close())
 $('restart').onclick=()=>{
   $('result').close();game.reset();$('reason').selectedIndex=0;oldPhase='';fx=[];freeze=false;selected=runConfig?.role??0;timer=0;outcomeLogged=false;pauseMs=0;dispatchTarget=null
   point=null;$('toast').hidden=true;mag=1;angle=7;pad=3;towerHint=null;acc=0;runStarted=performance.now();view();hud()
 }
 $('planToggle').onclick=()=>{panelOpen=!panelOpen;hud();view()}
 $('pad').onchange=()=>{pad=+$('pad').value;hud()}
 map.pads.slice(0,map.staticPads).forEach((p,i)=>$('pad').add(new Option('Bệ '+(i+1),i)))
 for(const id of ['A','B'])$('gate'+id).onclick=()=>{game.choice(id);hud()}
 $('gateApply').onclick=()=>{
   game.gateReason=$('reason').value
   if(!game.applyGate())notify('Tuyến bị chặn, thiếu vàng hoặc có tướng trên ô sẽ đóng.')
   hud()
 }
 for(const type of shops){
   const button=$(type)
   button.onmouseenter=button.onfocus=()=>towerHint=type
   button.onmouseleave=button.onblur=()=>towerHint=null
   button.onclick=()=>{if(game.build(pad,type))notify('Đã dựng '+game.towers[type].name+' tại bệ '+(pad+1));hud()}
 }
 $('workshop').onclick=()=>{if(game.build(-1,'workshop'))notify('Đã dựng xưởng');hud()}

 function syncOfferButtons(){
   const tower=game.towers[$('towerChoice').value], id=$('structureChoice').value
   $('buildTower').disabled=!!game.builds[pad]||game.gold<tower.cost
   if(tower.style==='pierce')$('buildTower').title='Ưu tiên quân giáp. Xuyên tối đa hai mục tiêu, mục tiêu thứ hai chịu nửa sát thương.'
   else if(tower.style==='field')$('buildTower').title='Địch chịu dầu có một khoảng miễn làm chậm bởi dầu. Phối hợp băng hoặc lửa.'
   else $('buildTower').removeAttribute('title')
   $('sellTower').disabled=!game.builds[pad]
   $('buildStructure').disabled=!!game.structuresOnPad[pad]||game.gold<game.structures[id].cost||
     id==='perch'&&map.high.includes(pad)
   $('sellStructure').disabled=!game.structuresOnPad[pad]
   $('buildStructure').title=game.structures[id].note
 }
 $('towerChoice').onchange=()=>{towerHint=$('towerChoice').value;syncOfferButtons();updateSight()}
 $('towerChoice').onfocus=()=>towerHint=$('towerChoice').value
 $('towerChoice').onblur=()=>towerHint=null
 $('structureChoice').onchange=syncOfferButtons
 $('buildTower').onclick=()=>{if(game.build(pad,$('towerChoice').value))notify('Đã dựng tháp');hud()}
 $('buildStructure').onclick=()=>{if(game.build(pad,$('structureChoice').value))notify('Đã dựng công trình');hud()}
 $('sellTower').onclick=()=>{game.removeBuild(pad,false);hud()}
 $('sellStructure').onclick=()=>{game.removeBuild(pad,true);hud()}
 $('clearDraft').onclick=()=>{game.draftWorks=game.works.slice();game.choice(game.gate);hud()}
 $('breachReplay').onclick=()=>{
   const breach=game.nightStats[game.wave-2]?.firstBreach
   if(!breach)return
   breachReplay={...breach,started:performance.now(),trail:reduce?breach.trail.slice(-1):breach.trail}
 }
 $('reason').onchange=()=>game.gateReason=$('reason').value
 map.works.forEach((_,i)=>{
   const input=document.createElement('select')
   input.setAttribute('aria-label','Công sự ô '+(i+1))
   for(const [id,text] of [['','Ô '+(i+1)+' · Đường trống'],['wall','Ô '+(i+1)+' · Tường (3)'],
     ['perch','Ô '+(i+1)+' · Bệ nỏ (6)'],['oil','Ô '+(i+1)+' · Máng dầu (4)']]){
     input.add(new Option(text,id))
   }
   input.onchange=()=>{
     if(!game.draftWork(i,input.value||null)){
       notify('Công sự này chặn đường tới lõi.')
       input.value=game.draftWorks[i]??''
     }
     hud()
   }
   $('works').append(input)
 })
 game.heroes.forEach((_,i)=>{
   const button=document.createElement('button')
   button.textContent=heroes[i]
   button.onclick=()=>{if(game.recruit(i))notify('Đã tuyển '+heroes[i]);hud()}
   $('recruits').append(button)
 })
 function combatTools(){
   const active=campaign&&game.phase==='siege'
   $('combatTools').hidden=!active
   if(!active)return
   const intents=game.intents(), threat=intents[0]
   const name=threat?game.enemyNames[threat.actor.role-4]:''
   const msg=threat?'1 · '+name+' · '+(threat.actor.cast.mode==='bomb'?'Khóa ô':'Đích hiện tại: '+game.targetName(threat.target))+
     ' · '+threat.remaining.toFixed(1)+'s':freeze?'Chạm địch để xem lệnh đẩy.':'P hoặc nút dừng để xem lệnh.'
   if(msg!==lastIntent){$('intent').textContent=msg;lastIntent=msg}
   $('ordersLeft').textContent=game.orders+' lệnh còn lại'+(runConfig.biome==='river'&&Math.floor(game.elapsed/14)%2===1?' · Triều cao':'')
   $('combatTools').dataset.bossInRange=String(game.mobs.some(m=>m.boss&&!m.dead&&map.dist(m,game.heroes[2])<=game.heroes[2].range+2))
   $('combatTools').dataset.elapsed=String(game.elapsed)
   const draft=dispatchPreview()
   const impact=draft?.status==='resolved'?' · Đích khi chạm nếu giữ nguyên lệnh: '+game.targetName(draft.target):
     draft?.status==='cancelled'?' · Đòn sẽ bị hủy':draft?.status==='unknown'?' · Chưa xác định được đích':''
   const pushText=draft?'Đẩy đến ô '+(draft.tile.c+1)+', '+(draft.tile.r+1)+impact:''
   if(pushText!==lastPush){$('pushPreview').textContent=pushText;lastPush=pushText}
   $('pushPreview').hidden=!pushText
   $('push').disabled=!draft
   $('flood').disabled=!game.floodReady||game.orders<1
 }
 $('push').onclick=()=>{
   if(freeze&&game.push(dispatchTarget)){dispatchTarget=null;notify('Đã đẩy lùi')}
   combatTools()
 }
 $('flood').onclick=()=>{if(game.flood())notify('Đã mở cửa xả');hud();combatTools()}
 function finishRun(won){
   $('reportActions').hidden=!campaign
   if(!campaign||outcomeLogged)return
   outcomeLogged=true
   const elapsed=Math.round((performance.now()-runStarted)/1000)
   const report={version:'1.0.3',seed:runConfig.seed,region:runConfig.region,battlefield:runConfig.name,
     layout:runConfig.layout,hero:runConfig.role,variant:runConfig.variant,rule:runConfig.rule,
     won,night:game.wave,core:game.coreHp,seconds:elapsed,paused:Math.round(pauseMs/1000),
     nights:game.nightStats,schedule:game.schedule,actions:game.log.slice()}
   profile.best=Math.max(profile.best,game.wave)
   const newUnlock=won&&profile.wins===0
   if(won)profile.wins++
   profile.history=[{seed:report.seed,night:report.night,won,seconds:elapsed},...profile.history].slice(0,20)
   try{localStorage.setItem(profileKey,JSON.stringify(profile))}catch{profileStored=false}
   $('summary').textContent='Lõi còn '+game.coreHp+'% · Đêm '+game.wave+'/'+games+
     ' · '+Math.floor(elapsed/60)+' phút '+elapsed%60+' giây.'+
     (newUnlock?' Đã mở 8 biến thể tướng, Điều lệ tiên phong và Mùa vây hãm.':'')+
     (!profileStored?' Trình duyệt không lưu được hồ sơ. Có thể tải nhật ký ván.':'')
   $('metrics').replaceChildren(...game.nightStats.map(n=>{
     const row=document.createElement('p')
     row.textContent='Đêm '+n.night+' · Cổng '+n.gate+' · Lõi '+n.hp+'% · Lọt '+(n.breaches[0]+n.breaches[1])+
       ' · '+n.damagingShots+' phát tháp trúng'
     return row
   }))
   $('downloadRun').onclick=()=>{
     const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
     const link=document.createElement('a');link.href=url;link.download='last-citadel-'+report.seed+'.json'
     link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
   }
 }
 $('newRun').onclick=()=>{const url=new URL(location.href);url.search='';location.href=url.href}
 let runStarted=started
 function setupLaunch(){
   const launch=$('launch')
   const region=$('region'), layout=$('layout'), hero=$('initialHero'), variant=$('variant')
   citadelContent.regions.forEach((r,i)=>region.add(new Option(r.name,i)))
   citadelContent.heroes.forEach((h,i)=>hero.add(new Option(h,i)))
   for(const r of citadelContent.rules){
     const option=new Option(r.name,r.id)
     option.disabled=r.id!=='standard'&&!profile.wins;$('rule').add(option)
   }
   region.value=regionId;hero.value=heroId
   function selectMap(){
     const choices=citadelContent.regions[Number(region.value)].names
     const option=new Option('Bốc theo seed','')
     layout.replaceChildren(option,...choices.map((name,i)=>new Option(name,i)))
   }
   function selectVariants(){
     variant.replaceChildren(new Option('Bản gốc',''))
     if(profile.wins)for(const [i,v] of citadelContent.variants[Number(hero.value)].entries()){
       variant.add(new Option(v.name+' · '+v.note,i))
     }
   }
   selectMap();selectVariants()
   region.onchange=selectMap;hero.onchange=selectVariants
   $('runSeed').value=seedId
   $('freshSeed').onclick=()=>{$('runSeed').value=Date.now()>>>0}
   $('runNote').textContent='Đã giữ thành '+profile.wins+' ván · Đêm cao nhất '+profile.best+'. '+
     (profile.wins?'Các biến thể và điều lệ đã mở.':'Sống qua đêm 8 để mở biến thể tướng và điều lệ.')
   $('launchForm').onsubmit=e=>{
     e.preventDefault()
     const form=new FormData(e.currentTarget), query=new URLSearchParams()
     for(const [key,value] of form.entries())if(value!=='')query.set(key,value)
     const url=new URL(location.href);url.search=query.toString();location.href=url.href
   }
   function ruleNote(){
     const choice=citadelContent.rules.find(r=>r.id===$('rule').value)
     $('rule').title=choice?.note??''
   }
   $('rule').onchange=ruleNote;ruleNote()
   if(campaign&&!params.has('seed')){
     launch.oncancel=e=>e.preventDefault()
     launch.showModal()
   }
 }
 setupLaunch()

 const studio=$('studio')
 function options(id,entries){
   for(const [value,title] of Object.entries(entries))$(id).add(new Option(title,value))
 }
 const atlasNames=['Hộ vệ','Công binh','Xạ thủ','Pháp sư','Lính Tro','Tiền Vệ','Nỏ Thủ','Hộ Giáp',
   citadelContent.enemies[8].name,citadelContent.enemies[19].name,citadelContent.enemies[20].name]
 options('who',atlasNames.slice(0,meta.actors.length));options('motion',poses);options('heading',directions)
 let playing=false,clock=0,slot=0
 function showFrame(i){
   slot=i
   const id=+$('who').value,pose=$('motion').value,d=+$('heading').value,clip=meta.clips[pose]
   const c=$('big').getContext('2d');c.clearRect(0,0,96,96)
   cell(c,id,d,pose,i)
   $('count').textContent=(i+1)+' / '+clip.ms.length+' · '+clip.ms[i]+' ms'
   $('readout').textContent=meta.directions[d]+'　·　'+(pose==='skill'&&id<4?powers[id]:poses[pose])+'　·　'+(i===clip.contact?'Chạm đòn':clip.loop?'Lặp liên tục':'Phát lại trong trình xem')
   $('play').textContent=playing?'Dừng':'Phát'
   ;[...$('strip').children].forEach((b,j)=>b.setAttribute('aria-current',String(j===i)))
 }
 function jumpTo(i){
   playing=false
   const clip=meta.clips[$('motion').value]
   i=(i+clip.ms.length)%clip.ms.length
   clock=clip.ms.slice(0,i).reduce((a,b)=>a+b,0)/1000
   showFrame(i)
 }
 function updateStudio(){
   const id=+$('who').value,d=+$('heading').value,pose=$('motion').value
   clock=0;$('strip').replaceChildren()
   meta.clips[pose].ms.forEach((dur,j)=>{
     const b=document.createElement('button'),cn=document.createElement('canvas')
     cn.width=cn.height=96;cell(cn.getContext('2d'),id,d,pose,j)
     b.append(cn);b.onclick=()=>jumpTo(j);b.setAttribute('aria-label','Khung '+(j+1))
     $('strip').append(b)
   });showFrame(0)
 }
 $('inspect').onclick=()=>{
   point=null;$('who').value=selected;$('motion').value='walk';$('heading').value='1'
   playing=!reduce;updateStudio();studio.showModal()
 }
 for(const name of ['who','motion','heading'])$(name).onchange=updateStudio
 $('prev').onclick=()=>jumpTo(slot-1);$('next').onclick=()=>jumpTo(slot+1)
 $('play').onclick=()=>{playing=!playing;showFrame(slot)}
 function key(e){
   if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
   const k=e.key.toLowerCase()
   if(studio.open){
     if(k==='m')studio.close()
     if(e.target.tagName!=='SELECT'&&['arrowleft','arrowright'].includes(k)){jumpTo(slot+(k==='arrowleft'?-1:1));e.preventDefault()}
     return
   }
   if(document.querySelector('dialog[open]'))return
   // Native keyboard activation must win: Space on a gate or <summary> is
   // not permission to start the night. Preserve text/select type-ahead too.
   if(e.defaultPrevented||e.target.closest?.('input,select,textarea,[contenteditable=true]')||
      k===' '&&e.target.closest?.('button,summary,a[href]'))return
   const fn={' ':act,q:()=>rotate(-1),e:()=>rotate(1),m:$('inspect').onclick,p:togglePause,
     r:()=>{angle=7;mag=1;view()},'?':$('guide').onclick,'1':()=>choose(0),'2':()=>choose(1),'3':()=>choose(2),'4':()=>choose(3)}[k]
   if(fn){e.preventDefault();fn()}
 }
 addEventListener('keydown',key)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!freeze&&game.phase==='siege')togglePause()})
 function redrawPausedScene(){
   if(!dirty)return false
   refreshCamera()
   drawUnits()
   paintUI()
   return true
 }
 function advance(dt){
   const now=performance.now()
   if(game.phase==='siege'&&freeze)pauseMs+=now-previousFrame
   previousFrame=now
   if(studio.open){
     if(playing){
       const pose=$('motion').value
       clock=(clock+dt*Number($('tempo').value))%game.duration[pose]
       const frame=game.frame(pose,clock)
       if(slot!==frame)showFrame(frame)
     }
     return redrawPausedScene()
   }
   if($('help').open||$('result').open||$('rewards').open||$('launch').open)return redrawPausedScene()
   if(!freeze){
     acc+=dt*speed
     while(acc>=1/60){game.tick(1/60);acc-=1/60}
     if(oldPhase!==game.phase){
       dirty=true
       if((game.phase==='siege')!==night&&['prep','siege','reward'].includes(game.phase))light()
       if(game.phase==='reward'){
         timer=0;$('toast').hidden=true
         showRewards()
       }
       oldPhase=game.phase
     }
     for(const e of game.events)fx.push({...e,start:game.time,life:e.kind==='skill'?.66:.46})
     game.events.length=0;fx=fx.filter(e=>game.time-e.start<e.life)
     if(timer>0){timer-=dt;if(timer<=0)$('toast').hidden=true}
     if(game.phase==='won'||game.phase==='lost'){
       const won=game.phase==='won'
       const ended=won?game.heroes.every(h=>h.pose!=='victory'):!game.mobs.some(m=>m.dead&&m.t<.54)
       if(ended){
         $('ending').textContent=won?$('siteName').textContent+' đứng vững':'Lõi đồn thất thủ'
         $('summary').textContent=won?'Đã đẩy lùi '+games+' đợt vây hãm. Lõi còn '+game.coreHp+'% độ bền.':'Phòng tuyến vỡ ở đêm '+game.wave+'. Dùng Khiên thành khi bị vây và Gia cố sau khi nhận sát thương.'
         finishRun(won)
         $('result').showModal()
       }
     }
   }
   syncWorld()
   if(dirty)refreshCamera()
   drawUnits();paintUI();hud();combatTools()
   return true
 }
 $('result').oncancel=e=>e.preventDefault()
 onresize=()=>{resize();view()}
 view();resize();hud()
 return advance
}
const advance=mountSiege(heroSheets,characterMeta)
let last=performance.now()
requestAnimationFrame(frame)
}
