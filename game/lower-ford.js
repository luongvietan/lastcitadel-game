// Both the level renderer and the battle use these authored F1 coordinates.
function makeLowerFord(config=null) {
  let rows = [
    '####P###P####',
    'U.....A....##',
    '##.#######.##',
    '##.#######.##',
    '##.P#####P.C#',
    '##.#######.##',
    '##.#######.##',
    'V.....B....##',
    '####P###P####'
  ]
  let spawnCol=2, mergeCol=10, north=1, south=7
  if(config){
    const templates=[
      [2,10,1,7],[1,9,1,7],[3,10,1,7],
      [1,10,2,7],[2,9,1,6],[3,9,2,7],
      [2,10,1,6],[1,9,2,6],[2,9,1,7]
    ]
    ;[spawnCol,mergeCol,north,south]=templates[config.region*3+config.layout]
    const grid=Array.from({length:9},()=>Array(13).fill('#'))
    for(const row of [north,south])for(let c=0;c<=mergeCol;c++)grid[row][c]='.'
    for(let r=north;r<=south;r++)for(const c of [spawnCol,mergeCol])grid[r][c]='.'
    for(let c=mergeCol;c<=11;c++)grid[4][c]='.'
    grid[north][0]='U';grid[south][0]='V';grid[north][6]='A';grid[south][6]='B';grid[4][11]='C'
    for(let c=3;c<=5;c++){grid[north+1][c]='.';grid[south-1][c]='.'}
    // Two inner bends can be redirected independently of the linked gates.
    for(let c=7;c<mergeCol;c++){
      grid[north+1][c]='.'
      grid[south-1][c]='.'
    }
    if(config.region===1){
      // A dock road bypasses the southern gate, at the cost of a longer exposed approach.
      const dock=south===7?8:7
      for(let c=5;c<=7;c++)grid[dock][c]='.'
      grid[south][5]='.';grid[south][7]='.'
      if(dock>south+1)for(const c of [5,7])grid[south+1][c]='.'
    }
    if(config.region===2){
      // The ridge joins the eastern approach at a different point from the lower road.
      const ridge=north+2
      for(let c=6;c<=mergeCol;c++)if(c!==7||ridge!==4)grid[ridge][c]='.'
      grid[north+1][6]='.'
      if(ridge===4)grid[ridge][7]='.'
    }
    if(config.region===0&&config.layout===2){
      // A later crossing between the approaches is shorter to the closed gate.
      for(let r=north+1;r<south;r++)grid[r][5]='.'
    }
    if(config.region===1&&config.layout===2){
      // The outer quay has a second crossover between the two harbor entries.
      for(let r=north+1;r<south;r++)grid[r][1]='.'
    }
    const pads=[[4,north-1],[8,north-1],[spawnCol+1,4],[mergeCol-1,4],[4,south+1],[8,south+1]]
    for(const [c,r] of pads)grid[r][c]='P'
    // An inland socket and a rear bastion are deliberately out of the same firing lanes.
    if(config.region===2&&grid[4][7]==='.')grid[0][11]='P'
    else grid[4][7]='P'
    grid[5][11]='P'
    rows=grid.map(row=>row.join(''))
  }
  const step = 2, ground = 1.55
  const cells = rows.flatMap((row, r) => Array.from(row, (type, c) => ({
    type, r, c, x: (c - 6) * step, z: (r - 4) * step
  })))
  const core = cells.find(cell => cell.type === 'C')
  const gates = Object.fromEntries(['A', 'B'].map(id => [id, cells.find(cell => cell.type === id)]))
  const entries = ['U', 'V'].map(id => cells.find(cell => cell.type === id))
  const pads = cells.filter(cell => cell.type === 'P')
  const homes = [[mergeCol-1,north],[mergeCol-1,south],[mergeCol,3],[mergeCol,5]].map(([c,r]) => at(c,r))
  const merge=at(mergeCol,4)
  const works=config?[at(4,north),at(4,south),at(8,north),at(8,south),at(4,north+1),at(4,south-1)]:[]
  const staticPads=pads.length
  pads.push(...works)
  const workshop = {x:6,z:.7,hp:70}
  if(config){
    const liveCells=cells.filter(p=>p.type!=='#')
    const preference=config.region===1?{x:2,z:2}:config.region===2?{x:2,z:-.5}:{x:5,z:2}
    let best=Infinity
    for(let x=1.5;x<=9.5;x+=.25)for(let z=-9.5;z<=10.0;z+=.25){
      if(liveCells.some(p=>Math.abs(p.x-x)<2.20&&Math.abs(p.z-z-.10)<2.20))continue
      if(x<3.4&&Math.abs(z)<3.8)continue
      if(!liveCells.some(p=>p.type!=='P'&&Math.hypot(x-p.x,z-p.z)<=4.5))continue
      const score=Math.hypot(x-preference.x,z-preference.z)
      if(score<best){best=score;workshop.x=x;workshop.z=z}
    }
    if(!Number.isFinite(best))throw Error('Bản đồ thiếu chỗ trống cho xưởng')
  }
  const high=config?(config.region===2?[0,1,4,6]:[1,4]):[]
  const cover=config?.region===2?[at(6,north+1),at(6,south-1),at(8,3),
    ...(config.layout===2?[at(5,3),at(7,5)]:[])].filter(p=>p?.type==='#'):[]
  const biome=config?.biome??['river','port','pass'][config?.region]
  const shallows=biome==='river'?cells.filter(p=>p.type==='.'&&(
    p.r===south&&p.c>=3&&p.c<=5||config.layout===2&&p.c===5&&p.r>=4&&p.r<south)): []
  const docks=biome==='port'?cells.filter(p=>p.r>south&&p.c>=5&&p.c<=7&&p.type==='.'): []
  const ridges=biome==='pass'?cells.filter(p=>p.type==='.'&&
    (p.r===north+1&&p.c===6||p.r===north+2&&p.c>=6&&p.c<mergeCol)): []
  const opposite = gate => gate === 'A' ? 'B' : 'A'
  const canWalk = (cell, gate, blocked=[]) => Boolean(cell && ('.UVC'+gate).includes(cell.type) && !blocked.includes(cell))
  const field = gate => cells.filter(cell => canWalk(cell, gate))
  const locate = (x,z) => at(Math.round(x / step + 6), Math.round(z / step + 4))
  const dist = (a,b) => Math.hypot(b.x - a.x,b.z - a.z)

  function at(c,r){
    return r >= 0 && r < rows.length && c >= 0 && c < rows[0].length ? cells[r * rows[0].length + c] : undefined
  }
  function route(start, goal, gate, blocked=[]){
    if(!canWalk(start,gate,blocked) || !canWalk(goal,gate,blocked))return null
    const queue = [start], prev = new Map([[start,null]])
    for(let i=0; i<queue.length; i++){
      const from = queue[i]
      if(from===goal){
        const found = []
        for(let cell=goal;cell;cell=prev.get(cell))found.push(cell)
        return found.reverse()
      }
      for(const [dc,dr] of [[0,-1],[1,0],[0,1],[-1,0]]){
        const next=at(from.c+dc,from.r+dr)
        if(canWalk(next,gate,blocked)&&!prev.has(next)){prev.set(next,from);queue.push(next)}
      }
    }
    return null
  }
  const routes = Object.fromEntries(['A','B'].map(gate => [gate, entries.map(entry => route(entry,core,gate))]))
  return {rows,step,ground,cells,core,gates,entries,pads,staticPads,homes,workshop,opposite,field,locate,canWalk,route,routes,dist,merge,works,high,cover,shallows,docks,ridges,config}
}
const lowerFord=makeLowerFord()

if(typeof module!=='undefined') module.exports=Object.assign(lowerFord,{makeLowerFord})
