"""Exercise the packaged campaign through its normal launcher and controls."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--file',type=Path,default=root/'Last-Citadel.html')
parser.add_argument('--shots',type=Path)
parser.add_argument('--late-sample',action='store_true')
args=parser.parse_args()
if args.shots:args.shots.mkdir(exist_ok=True,parents=True)
def shot(page,name):
    if args.shots:page.screenshot(path=str(args.shots/(name+'.jpg')),quality=88)

errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1280,'height':720},offline=True,
                          accept_downloads=True,reduced_motion='reduce')
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.add_init_script("""(()=>{
      const frame=window.requestAnimationFrame.bind(window)
      let last=0,clock=0
      window.requestAnimationFrame=callback=>frame(now=>{
        const elapsed=last?now-last:0
        last=now
        clock+=window.__fastReplay?.155*1000:elapsed
        callback(clock)
      })
    })()""")
    page.goto(args.file.resolve().as_uri())
    page.wait_for_selector('body[data-ready=yes]',state='attached',timeout=25000)
    assert page.locator('#launch').is_visible()
    assert page.locator('#region option').count()==3
    page.locator('#initialHero').select_option('2')
    page.locator('#layout').select_option('0')
    shot(page,'v1-launch')
    page.locator('#launchForm button[type=submit]').click()
    page.wait_for_selector('body[data-ready=yes]',state='attached',timeout=25000)
    assert 'Đồn Hạ Lưu' in page.title()
    assert page.locator('#towerChoice option').count()==8
    assert page.locator('#structureChoice option').count()==9
    assert page.locator('.hero:visible').count()==1
    # Click the actual deployment tile (column 2, row 1) at the initial camera.
    uncovered=page.locator('#coverage').get_attribute('data-uncovered')
    screen=page.evaluate("""()=>{
      const yaw=-Math.PI/4,pitch=.75,aspect=innerWidth/innerHeight
      const rightMargin=Math.min(300,innerWidth*.28)
      const w=Math.abs(Math.cos(yaw))*15+Math.abs(Math.sin(yaw))*8.7
      const h=(Math.abs(Math.sin(yaw))*14+Math.abs(Math.cos(yaw))*8.7)*Math.sin(pitch)+1.4
      const half=Math.max(h/.78,w/((innerWidth-rightMargin)/innerHeight)*1.04,9)
      const shift=half*aspect*rightMargin/innerWidth
      const camera=new THREE.OrthographicCamera(-half*aspect+shift,half*aspect+shift,half*.975,-half*1.025,1,155)
      camera.position.set(.6+60*Math.cos(pitch)*Math.sin(yaw),2.05+60*Math.sin(pitch),60*Math.cos(pitch)*Math.cos(yaw))
      camera.lookAt(.6,2.05,0);camera.updateMatrixWorld()
      const p=new THREE.Vector3(-8,1.55,-6).project(camera)
      return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2}
    }""")
    page.mouse.click(screen['x'],screen['y'])
    page.wait_for_function("old=>document.querySelector('#coverage').dataset.uncovered!==old",arg=uncovered,timeout=3000)
    assert page.locator('#coverage').get_attribute('data-uncovered')=='15'
    shot(page,'v103-coverage')
    page.reload()
    page.wait_for_selector('body[data-ready=yes]',state='attached',timeout=25000)
    page.locator('#construction summary').click()
    page.locator('#works select').first.select_option('wall')
    assert '3 vàng' in page.locator('#draftNote').inner_text()
    page.locator('#clearDraft').click()
    assert 'tốn 0 vàng' in page.locator('#draftNote').inner_text()
    page.locator('#works select').nth(2).select_option('perch')
    assert 'tốn 6 vàng' in page.locator('#draftNote').inner_text()
    assert 'Bắc' in page.locator('#coverage').inner_text()
    shot(page,'v101-construction')
    page.locator('#clearDraft').click()
    page.locator('#construction summary').click()
    shot(page,'v1-fortress')
    page.set_viewport_size({'width':390,'height':844})
    page.locator('#planToggle').click()
    assert page.locator('#plan').evaluate('e => e.scrollWidth <= e.clientWidth+1')
    shot(page,'v1-mobile')
    page.locator('#planToggle').click()
    page.set_viewport_size({'width':1024,'height':620})
    page.locator('#gateB').click()
    page.locator('#pad').select_option('3')
    page.locator('#towerChoice').select_option('bolt')
    page.locator('#buildTower').click()
    page.locator('#pad').select_option('4')
    page.locator('#towerChoice').select_option('mortar')
    page.locator('#buildTower').click()
    assert page.locator('#goldCount').inner_text()=='1 vàng'
    page.locator('#start').click()
    page.wait_for_selector('#combatTools',state='visible')
    page.locator('#pause').click()
    assert page.locator('#ordersLeft').inner_text()=='6 lệnh còn lại'
    page.locator('#pause').click()
    page.locator('#speed').click()
    page.evaluate(r"""()=>{
      window.__fastReplay=true
      const get=id=>document.getElementById(id)
      const build=(slot,id)=>{
        get('pad').value=slot;get('pad').dispatchEvent(new Event('change'))
        get('towerChoice').value=id;get('towerChoice').dispatchEvent(new Event('change'))
        if(!get('buildTower').disabled)get('buildTower').click()
      }
      const upgrade=(slot,id)=>{
        get('pad').value=slot;get('pad').dispatchEvent(new Event('change'))
        get('structureChoice').value=id;get('structureChoice').dispatchEvent(new Event('change'))
        if(!get('buildStructure').disabled)get('buildStructure').click()
      }
      const wait=()=>new Promise(r=>setTimeout(r,330))
      window.runProof=(async()=>{
        let claims=0,lastDay=1
        for(let attempt=0;attempt<1500;attempt++){
          if(get('result').open)return claims
          if(get('rewards').open){
            if(!claims)await new Promise(r=>setTimeout(r,1800))
            const cards=[...get('rewardChoices').children]
            if(cards.length!==3)throw Error('Expected 3 rewards')
            const card=cards.find(c=>c.dataset.reward==='ledger')??cards[0]
            card.click();claims++
          }else{
            const day=+get('wave').textContent.match(/\d+/)[0]
            const prep=!get('plan').hidden,button=get('start')
            if(prep&&!button.disabled&&day>lastDay){
              lastDay=day
              get(day%2===0?'gateA':'gateB').click()
              if(day===2){get('recruits').children[1].click()}
              else{
                if(day===3){
                  const work=get('works').children[1]
                  work.value='oil';work.dispatchEvent(new Event('change'))
                  if(!get('gateApply').disabled)get('gateApply').click()
                }
                for(const [slot,type] of [[6,'frost'],[1,'spear'],[2,'bell'],[5,'oil'],[0,'watch'],[7,'cinder']])build(slot,type)
                get('workshop').click()
                if(day===8&&parseInt(get('goldCount').textContent,10)>=6){
                  get('pad').value='3';get('pad').dispatchEvent(new Event('change'))
                  get('sellTower').click();build(3,'bell')
                }
                if(day>=4){upgrade(3,'forge');upgrade(6,'magazine');upgrade(7,'beacon')}
                get('gateA').click();const a=parseInt(get('coverage').dataset.covered,10)
                get('gateB').click();const b=parseInt(get('coverage').dataset.covered,10)
                get(a>b?'gateA':b>a?'gateB':(day%2===0?'gateA':'gateB')).click()
              }
              button.click()
            }else if(!prep){
              const orders=parseInt(get('ordersLeft').textContent,10)
              const engineer=get('heroes').children[1]
              const mark=get('combatTools').dataset
              if(parseInt(get('life').textContent,10)<89||
                 orders>3&&+engineer.dataset.hp>0&&+engineer.dataset.hp<.56*+engineer.dataset.maxHp){
                engineer.click()
                if(!button.disabled)button.click()
              }
              if(day===8&&+mark.elapsed>=73?mark.bossInRange==='true':orders>3||day<8&&+mark.elapsed>59){
                get('heroes').children[2].click()
                if(!button.disabled)button.click()
              }
            }
          }
          await wait()
        }
        throw Error('Campaign did not finish')
      })()
    }""")
    page.wait_for_selector('#rewards[open]',timeout=45000)
    shot(page,'v1-rewards')
    if args.late_sample:
        page.wait_for_function("""()=>{
          const night=document.getElementById('wave').textContent
          const remaining=parseInt(document.getElementById('state').textContent,10)
          return night.startsWith('ĐÊM 8')&&remaining>=12&&remaining<=24
        }""",timeout=180000)
        page.evaluate('window.__fastReplay=false')
        page.set_viewport_size({'width':1920,'height':1080})
        page.locator('#speed').click()
        sample=page.evaluate("""()=>new Promise(resolve=>{
          const samples=[]
          function record(now){
            samples.push(now)
            if(samples.length<120){requestAnimationFrame(record);return}
            const frames=samples.slice(4).map((n,i)=>n-samples[i+3]).sort((a,b)=>a-b)
            const ctx=document.createElement('canvas').getContext('webgl2')
            const ext=ctx?.getExtension('WEBGL_debug_renderer_info')
            resolve({p50:frames[Math.floor(frames.length*.5)],p95:frames[Math.floor(frames.length*.95)],
              renderer:ext?ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown'})
          }
          requestAnimationFrame(record)
        })""")
        print('1080p, night 8:',sample,flush=True)
        shot(page,'v102-night-8')
        page.locator('#speed').click()
        page.evaluate('window.__fastReplay=true')
        page.set_viewport_size({'width':1024,'height':620})
    page.wait_for_selector('#result[open]',timeout=340000)
    assert page.evaluate('window.runProof')==7
    assert 'đứng vững' in page.locator('#ending').inner_text(),page.locator('#summary').inner_text()
    assert page.locator('#metrics p').count()==8
    shot(page,'v1-result')
    with page.expect_download() as handle:page.locator('#downloadRun').click()
    report=json.loads(Path(handle.value.path()).read_text('utf8'))
    assert report['won'] and len(report['nights'])==8 and report['seed']==1042
    first_gate=next(action for action in report['actions'] if action['kind']=='layout')
    assert first_gate['gate']=='B' and first_gate['reason']=='Tách hai tốp'
    page.locator('#newRun').click()
    page.wait_for_selector('#launch[open]',timeout=25000)
    assert 'Đã giữ thành 1 ván' in page.locator('#runNote').inner_text()
    assert page.locator('#variant option').count()==3
    assert page.locator('#rule option:disabled').count()==0
    assert not errors,errors
    print('PASS Chrome 8 nights, 7 reward selections, log export and unlocks')
    browser.close()
