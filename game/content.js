const citadelContent = (() => {
  const regions=[
    {id:'river',name:'Thành Sông',names:['Đồn Hạ Lưu','Bến Lau','Vực Lũ'],boss:8},
    {id:'port',name:'Phố Cảng',names:['Kho Muối','Bến Cạn','Vịnh Hẹp'],boss:19},
    {id:'pass',name:'Đèo Núi',names:['Đèo Sương','Yên Đá','Cửa Tuyết'],boss:20}
  ]
  const heroes=['Hộ vệ','Công binh','Xạ thủ','Pháp sư']
  const variants=[
    [{name:'Thành Đồng',hp:1.25,bulwark:true,tint:0xffca9d,note:'Khiên thành giảm thêm 8 sát thương cho lõi ở lần bị đánh tiếp theo.'},
      {name:'Tiên Phong',speed:1.2,stagger:true,tint:0xf3eb9d,note:'Đòn thường làm chậm trong 0,9 giây.'}],
    [{name:'Thợ Cả',heal:1.4,repair:true,tint:0xecaa7f,note:'Gia cố có thể sửa xưởng và hồi phục mạnh hơn.'},
      {name:'Thợ Mìn',blast:true,tint:0xffcabb,note:'Gia cố gây sát thương quanh Công binh.'}],
    [{name:'Mắt Ưng',range:1.35,sniper:true,tint:0xd9e08b,note:'Ưu tiên trùm và tinh nhuệ trong tầm.'},
      {name:'Thợ Săn',period:.8,hunter:true,tint:0xcaffed,note:'Ưu tiên quân chạy nhanh tới lõi.'}],
    [{name:'Sương Giá',slow:1.5,ice:true,tint:0x99e9ff,note:'Băng trận cắt đòn nỏ hoặc pháo đang lấy đà.'},
      {name:'Lam Hỏa',fire:true,tint:0xe7aaff,note:'Đòn thường và Băng trận làm địch bốc cháy.'}]
  ]
  const profiles=[
    // id, tên, atlas, máu, đòn, tầm, tốc độ, chu kỳ tấn công, sát thương lõi, màu, hành vi
    [4,'Lính Tro',4,56,13,1.55,2.55,1.35,13,0xffffff,'melee'],
    [5,'Tiền Vệ',5,35,9,1.23,4.45,1.15,11,0xffffff,'runner'],
    [6,'Nỏ Thủ',6,52,16,4.75,2.25,2.1,15,0xffffff,'line'],
    [7,'Hộ Giáp',7,139,22,1.72,1.92,1.62,25,0xffd4a4,'armor',true],
    [8,'Húc Thành',8,515,27,2.6,1.43,2.45,26,0xffffff,'ram',false,true],
    [9,'Đạo Tặc',5,41,17,1.4,3.35,1.8,11,0xdfb8ff,'raids'],
    [10,'Xạ Liên',6,45,9,4.15,2.67,1.24,15,0x92facb,'line'],
    [11,'Lính Khiên',7,76,11,1.3,2.1,1.9,14,0xbcefff,'armor'],
    [12,'Kẻ Thổi Tù Và',4,55,9,1.25,2.8,2.1,10,0xfff0a8,'rally'],
    [13,'Gác Đầm',4,71,14,1.57,2.05,1.55,15,0x96d8a3,'regenerate'],
    [14,'Pháo Phu',6,48,18,5,1.9,2.8,17,0xf5a876,'bomb'],
    [15,'Đao Lửa',4,62,14,1.8,2.85,1.45,17,0xff8e78,'burn'],
    [16,'Nỏ Đồng',6,142,22,5.3,2,2.25,25,0xffd989,'line',true],
    [17,'Bóng Cát',5,110,19,1.72,4.65,1.17,23,0xf9d08e,'dash',true],
    [18,'Ngự Hỏa',7,154,24,2,2.1,1.75,27,0xff9874,'burn',true],
    [19,'Pháo Đài Nổi',9,525,21,7.1,1.57,3.8,20,0xffffff,'bomb',false,true],
    [20,'Xe Kích Sơn',10,625,30,5,1.26,3.05,28,0xffffff,'line',false,true]
  ]
  const enemies=Object.fromEntries(profiles.map(([id,name,art,hp,power,range,speed,period,breach,tint,style,elite=false,boss=false])=>
    [id,{id,name,art,stats:[hp,power,range,speed,period,breach],tint,style,elite,boss}]))
  const towers={
    bolt:{name:'Tháp nỏ',cost:5,range:5.9,damage:23,interval:1.07,style:'shot',tint:'#f4ca7b'},
    mortar:{name:'Pháo đá',cost:6,range:5.3,damage:19,interval:1.85,style:'area',tint:'#fc9870'},
    oil:{name:'Máng dầu',cost:4,range:3.3,damage:2,interval:.5,style:'field',tint:'#a7e29e'},
    spear:{name:'Nỏ xuyên',cost:7,range:6.1,damage:30,interval:1.95,style:'pierce',tint:'#bbc5ff'},
    frost:{name:'Tháp sương',cost:6,range:4.75,damage:10,interval:.94,style:'frost',tint:'#8beeff'},
    cinder:{name:'Lò than',cost:7,range:4.9,damage:14,interval:1.15,style:'burn',tint:'#ff8165'},
    watch:{name:'Nỏ canh',cost:7,range:7.4,damage:23,interval:1.5,style:'boss',tint:'#f8e28b'},
    bell:{name:'Tháp chấn',cost:8,range:4.25,damage:12,interval:2,style:'shock',tint:'#e4adff'}
  }
  const structures={
    gate:{name:'Cổng liên động',cost:0,note:'Mở một cửa và đóng cửa kia.'},
    workshop:{name:'Xưởng',cost:4,note:'+2 vàng mỗi sáng nếu còn nguyên.'},
    wall:{name:'Tường chắn',cost:3,note:'Chặn một ô đường có nhánh vòng.'},
    perch:{name:'Bệ cao',cost:3,note:'Tháp trên bệ vượt lan can và tăng 1,5 tầm.'},
    sluice:{name:'Cửa xả',cost:4,note:'Xả hào một lần mỗi đêm để làm chậm đoàn địch.'},
    store:{name:'Kho dự trữ',cost:5,note:'+1 vàng mỗi sáng.'},
    infirmary:{name:'Trạm cứu thương',cost:6,note:'Mỗi 6 giây hồi 12 máu cho tướng còn đứng gần bệ.'},
    beacon:{name:'Đèn hiệu',cost:5,note:'Các tháp lân cận tăng 1 tầm.'},
    palisade:{name:'Chông giữ chân',cost:4,note:'Làm chậm địch khi đi qua hai ô quanh bệ.'},
    forge:{name:'Lò rèn',cost:7,note:'Các tháp lân cận gây thêm 5 sát thương.'},
    cistern:{name:'Bể dập lửa',cost:5,note:'Giảm một nửa sát thương cháy lên tướng gần bệ.'},
    magazine:{name:'Kho đạn',cost:7,note:'Tháp lân cận giảm 15% thời gian giữa hai phát.'}
  }
  const specials={
    bolt:[['Nhắm lính nhẹ','Thêm 8 sát thương vào quân không mặc giáp.',{light:8}],['Phát mở màn','Phát đầu mỗi đêm thêm 12 sát thương.',{first:12}],['Dây tời nhanh','Bắn nhanh hơn 16% khi lính đang chạy về lõi.',{nearCore:.84}]],
    mortar:[['Đạn mảnh','Bán kính nổ tăng 0,75.',{blast:.75}],['Đạn nặng','Vụ nổ với ít nhất 3 địch tăng 8 sát thương lên mỗi địch.',{cluster:8}],['Hãm xung','Sau nổ, làm chậm 1,1 giây.',{windSlow:1.1}]],
    oil:[['Dầu đặc','Làm chậm lâu thêm 0,8 giây.',{slow:.8}],['Nhiên liệu bén','Gây thêm 5 sát thương vào địch đang cháy.',{burning:5}],['Vành máng','Tăng 0,65 bán kính vùng phủ.',{range:.65}]],
    spear:[['Mũi xuyên giáp','Thêm 10 sát thương lên địch mặc giáp.',{armorPower:10}],['Giá xạ thẳng','Hành lang xuyên rộng thêm 0,42.',{pierceWidth:.42}],['Nỏ góc cao','Thêm 8 sát thương khi đặt ở bệ cao.',{raisedPower:8}]],
    frost:[['Sương dày','Làm chậm lâu thêm 0,9 giây.',{slow:.9}],['Băng giòn','Gây thêm 8 sát thương vào địch đã bị làm chậm.',{slowed:8}],['Băng lan','Làm chậm thêm quân quanh mục tiêu trong bán kính 1,5.',{spread:1.5}]],
    cinder:[['Than đỏ','Địch trúng đòn cháy thêm 2 giây.',{burnTime:2}],['Đón gió','Thêm 8 sát thương vào địch đang cháy.',{burning:8}],['Lửa rình','Đòn đầu đêm làm chậm 1,4 giây.',{firstSlow:1.4}]],
    watch:[['Dấu săn trùm','Thêm 14 sát thương lên trùm.',{bossPower:14}],['Mắt gác','Tăng 1,4 tầm khi đặt ở bệ cao.',{highRange:1.4}],['Đạn chặn','Đánh trùm đang lấy đà gây thêm 12 sát thương.',{windup:12}]],
    bell:[['Tiếng rung','Tăng 0,7 bán kính chấn.',{range:.7}],['Làn chấn','Thêm 6 sát thương mỗi địch nếu ba địch cùng trong vùng.',{cluster:6}],['Chuông kháng giáp','Thêm 8 sát thương vào địch giáp.',{armorPower:8}]]
  }
  const upgrades=Object.entries(towers).flatMap(([tower,t])=>[
    ['Ống ngắm','Tăng 1 tầm.',{range:1}],['Dây kéo','Giảm 12% thời gian giữa hai phát.',{interval:.88}],
    ['Nòng rèn','Tăng 4 sát thương.',{damage:4}],...specials[tower]
  ].map(([name,note,values],i)=>({id:tower+'-u'+i,tower,name:t.name+' · '+name,note,...values})))
  upgrades.push(...heroes.flatMap((name,hero)=>[
    ['Giáp','Thêm 22 máu tối đa.',{hp:22}],['Vũ khí','Thêm 5 sát thương tự đánh.',{power:5}],['Huấn luyện','Thêm 0,8 tầm đánh.',{range:.8}]
  ].map(([label,note,values],i)=>({id:'hero-'+hero+'-'+i,hero,name:name+' · '+label,note,...values}))))
  const relics=[
    {id:'seal',name:'Ấn giữ lõi',note:'Giảm tối đa 16 sát thương ở lần đầu lõi bị đánh mỗi đêm.'},
    {id:'ledger',name:'Sổ tiếp tế',note:'Nhận 3 vàng ngay và thêm 2 vàng mỗi sáng.'},
    {id:'bell',name:'Chuông trực',note:'Hồi kỹ năng của cả đội trong 6 giây.'}
  ]
  const sigils={
    opening:['Kíp xung phong','Thêm 10 sát thương trong 15 giây đầu mỗi đêm.',{opening:10}],
    core:['Bùa áp tải','Thêm 10 sát thương khi địch đến gần lõi.',{core:10}],
    boss:['Thẻ săn trùm','Thêm 12 sát thương lên xe vây thành.',{boss:12}],
    restore:['Dây chuyền','Hồi 1% lõi mỗi lần tháp hạ địch.',{restore:1}],
    gateSlow:['Lưới ngầm','Làm chậm lâu thêm 0,9 giây ở tuyến A.',{gate:'A',gateSlow:.9}],
    gatePower:['Họng ngầm','Thêm 7 sát thương ở tuyến B.',{gate:'B',gatePower:7}],
    bounty:['Dấu chiến lợi phẩm','Tháp hạ 3 địch đổi 1 vàng.',{bounty:3}],
    high:['Thấu kính','Tăng 1,4 tầm khi đặt ở bệ cao.',{high:1.4}],
    squad:['Cờ tiếp viện','Thêm 5 sát thương khi hai tướng cùng đứng.',{squad:5}]
  }
  const relicTypes={
    bolt:['opening','core','bounty','gatePower'],mortar:['opening','restore','squad','gatePower'],
    oil:['gateSlow','bounty','restore','core'],spear:['high','boss','gatePower'],
    frost:['gateSlow','squad','restore'],cinder:['opening','bounty','high'],
    watch:['high','boss','core'],bell:['gateSlow','squad','restore']
  }
  for(const [key,options] of Object.entries(relicTypes))for(const effect of options){
    const [name,note,values]=sigils[effect]
    relics.push({id:key+'-'+effect,name:name+' · '+towers[key].name,note,tower:key,...values})
  }
  const rules=[
    {id:'standard',name:'Tiêu chuẩn',note:'12 vàng ban đầu.'},
    {id:'pioneer',name:'Công binh tiên phong',note:'Bắt đầu với một bệ cao, còn 10 vàng.'},
    {id:'hard',name:'Mùa vây hãm',note:'Địch tăng 20% máu, khởi đầu 14 vàng.'}
  ]
  function random(seed){
    let state=seed>>>0
    return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  }
  function campaign(region,layout,seed,role=0,variant=-1,rule='standard'){
    const rng=random(seed^0xbb67ae85)
    const names=regions[region]
    const pairs=[
      [0,0,4],[1.25,0,4],[2.5,0,4],[3.75,0,4],[5,0,5],[6.25,0,4],
      [0,1,4],[1.25,1,5],[2.5,1,4],[3.75,1,4],[5,1,5]
    ]
    const nights=[0,6].map(delay=>pairs.map(([t,lane,id])=>[t+lane*delay,lane,id]).sort((a,b)=>a[0]-b[0]))
    const threats=[
      [4,6,5,9,6,10,9],[4,11,12,7,5,10,13],[14,11,14,16,4],
      [5,17,11,13,4,6,15],[13,15,18,16,17,12,14],[7,10,14,15,16,5,18]
    ]
    for(let day=0;day<threats.length;day++){
      const enemies=threats[day], wave=[]
      const count=day===2?24:34+day*3
      for(let i=0;i<count;i++){
        const group=Math.floor(i/6), within=i%6
        const lane=within<4?(group+day+layout)%2:1-(group+day+layout)%2
        const start=group*(97/Math.floor((count-1)/6))
        const id=enemies[(i+Math.floor(rng()*3))%enemies.length]
        wave.push([+(start+within*(day===2?1.08:.56)+rng()*.4).toFixed(2),lane,id])
      }
      // Every family appears in the authored season. The region supplies the final boss.
      enemies.forEach((id,i)=>{wave[i][2]=id})
      if(day>=3){
        // Tight escorts protect the heavy units from isolated nỏ fire.
        const flank=(day+layout+region)%2
        wave.push([29,flank,11],[29.22,flank,7],[29.45,flank,12])
      }
      if(day===5){
        const lane=region===1?1:0
        wave.push([69,lane,11],[69.4,lane,7],[70,lane,12],[74,lane,names.boss],
          [74.3,lane,7],[75,lane,17],[75.5,1-lane,16])
      }
      nights.push(wave.sort((a,b)=>a[0]-b[0]))
    }
    return {region,layout,seed,role,variant,rule,nights,name:names.names[layout],biome:names.id,challenge:rule==='hard'}
  }
  return {regions,heroes,variants,enemies,towers,structures,upgrades,relics,rules,random,campaign}
})()

if(typeof module!=='undefined') module.exports=citadelContent
