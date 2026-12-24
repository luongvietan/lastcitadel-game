const params=new URLSearchParams(location.search)
const legacy=params.get('mode')==='trial'
const bounded=(key,limit,fallback)=>{const raw=params.get(key),n=Number(raw);return raw!==null&&Number.isInteger(n)&&n>=0&&n<limit?n:fallback}
const regionId=bounded('region',3,0), heroId=bounded('hero',4,0)
const seedId=bounded('seed',2**32,1042)
const layoutId=bounded('map',3,Math.floor(citadelContent.random(seedId^0x517cc1b7)()*3))
const profileKey='last-citadel-profile-1'
let profile={wins:0,best:0,history:[]}, profileStored=true
try{
  const data=JSON.parse(localStorage.getItem(profileKey)??'null')
  if(data&&Number.isInteger(data.wins)&&Number.isInteger(data.best)&&Array.isArray(data.history))profile=data
}catch{profileStored=false}
const rule=profile.wins&&citadelContent.rules.some(r=>r.id===params.get('rule'))?params.get('rule'):'standard'
const variantId=profile.wins?bounded('variant',2,-1):-1
const runConfig=legacy?null:citadelContent.campaign(regionId,layoutId,seedId,heroId,variantId,rule)
const biomeGrade=runConfig?.biome==='pass'?[.13,0,0]:runConfig?.biome==='port'?[.4,0,0]:[.25,0,.18]
