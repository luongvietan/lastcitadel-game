"""Check the actual single-file game offline in installed Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import argparse, json, numpy as np
ROOT=Path(__file__).resolve().parents[1]
ART=ROOT/'pixel_chars/Ho-Phong/motion'
parser=argparse.ArgumentParser()
parser.add_argument('--file',type=Path,default=ROOT/'Last-Citadel.html')
parser.add_argument('--shots',type=Path)
parser.add_argument('--play',action='store_true')
args=parser.parse_args()
meta=json.loads((ART/'motion.json').read_text(encoding='utf-8'))
for role in meta['actors']:
    im=np.array(Image.open(ART/(role+'.png')))
    assert im.shape==(3456,1536,4)
    visible=im[:,:,3]>0
    count=0
    for name,clip in meta['clips'].items():
        for d in range(8):
            y=(clip['row']+d)//2*96
            for f in range(8):
                x=(f+8*(d%2))*96
                mask=visible[y:y+96,x:x+96]
                assert mask.any()==(f<len(clip['ms']))
                assert not mask[[0,-1]].any() and not mask[:,[0,-1]].any()
                count+=int(mask.any())
    print(role,count,'frames, no edge clips',flush=True)
def capture(page,name):
    if args.shots:
        args.shots.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(args.shots/(name+'.jpg')),quality=91)
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1280,'height':720},offline=True)
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    url=args.file.resolve().as_uri()
    page.goto(url+'?mode=trial')
    page.wait_for_selector('body[data-ready=yes]',state='attached',timeout=25000)
    assert page.evaluate('window.stats.environment')=='WebGL2'
    capture(page,'ha-luu-prep')
    assert 'Đồn Hạ Lưu' in page.title()
    assert 'Bắc · 6 quân · 14 bước' in page.locator('#forecast').inner_text()
    page.locator('#gateB').click()
    assert 'Bắc · 6 quân · 20 bước' in page.locator('#forecast').inner_text()
    assert 'Chốt mở B' in page.locator('#gateApply').inner_text()
    capture(page,'ha-luu-preview')
    page.locator('#gateApply').click()
    assert page.locator('#gateApply').inner_text()=='Đang mở cổng B'
    page.locator('#pad').select_option('2')
    page.locator('#bolt').click()
    assert page.locator('#goldCount').inner_text()=='3 vàng'
    page.keyboard.press('m')
    page.wait_for_selector('#studio[open]')
    page.locator('#strip button').first.click()
    checks=page.evaluate("""()=>{
      const pick=(id,v)=>{let el=document.getElementById(id);el.value=v;el.dispatchEvent(new Event('change'))}
      const studio=document.querySelector('#studio'),sprite=studio.querySelector('#big'),ctx=sprite.getContext('2d',{willReadFrequently:true})
      let count=0,angles=0
      for(let id=0;id<studio.querySelector('#who').length;id++){
        pick('who',id)
        for(const opt of Array.from(studio.querySelector('#motion').options)){
          pick('motion',opt.value)
          const signatures=new Set()
          for(let d=0;d<8;d++){
            pick('heading',d)
            let seq=''
            for(const btn of studio.querySelectorAll('#strip button')){
              btn.click()
              const pixels=new Uint32Array(ctx.getImageData(0,0,96,96).data.buffer)
              let hash=0,ink=0
              for(const pixel of pixels)if(pixel){hash=Math.imul(hash^pixel,16777619);ink++}
              if(ink<200)throw Error('Missing sprite '+[id,opt.value,d,count])
              seq+=hash+'/';count++
            }
            signatures.add(seq);angles++
          }
          if(signatures.size!==8)throw Error('Duplicate direction '+[id,opt.value])
        }
      }
      return {count,angles}
    }""")
    assert checks==dict(count=len(meta['actors'])*528,angles=len(meta['actors'])*72),checks
    print('Inspector PASS',checks,flush=True)
    page.locator('#who').select_option('8')
    page.locator('#motion').select_option('attack')
    page.locator('#heading').select_option('1')
    page.locator('#strip button').nth(4).click()
    assert '5 / 8' in page.locator('#count').inner_text()
    capture(page,'ha-luu-ram')
    page.keyboard.press('Escape')
    page.keyboard.press('2')
    assert page.locator('.hero').nth(1).get_attribute('aria-pressed')=='true'
    for i in range(8):
        page.keyboard.press('e')
        page.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>done(true)))')
        assert page.evaluate("document.body.dataset.ready")=="yes"
    page.keyboard.press('r')
    page.keyboard.press('p')
    assert page.locator('#pause').get_attribute('aria-pressed')=='true'
    page.keyboard.press('p')
    page.locator('#guide').click()
    page.locator('.closeHelp').click()
    page.set_viewport_size({'width':390,'height':844})
    page.wait_for_timeout(350)
    capture(page,'ha-luu-portrait')
    page.locator('#inspect').click()
    assert page.locator('#studio').evaluate('e=>e.scrollWidth<=e.clientWidth+1')

    page.keyboard.press('Escape')
    page.set_viewport_size({'width':1280,'height':720})
    page.locator('#start').click()
    assert page.locator('#plan').is_hidden()
    page.keyboard.press('1');page.keyboard.press('Space')
    assert page.locator('#start').is_disabled()
    page.wait_for_timeout(2800)
    capture(page,'ha-luu-night')
    if args.play:
        page.locator('#speed').click()
        claims=[]
        for i in range(375):
            if page.locator('#result').is_visible():break
            if page.locator('#rewards').is_visible():
                assert page.locator('#rewardChoices button').count()==3
                if not claims:
                    assert 'Tốp Nam xuất phát muộn 6s' in page.locator('#nextThreat').inner_text()
                    capture(page,'ha-luu-rewards')
                    page.keyboard.press('Escape')
                    assert page.locator('#rewards').is_visible()
                    page.locator('#rewardCatalog summary').click()
                    assert page.locator('#rewardLibrary li').count()==9
                    page.locator('#rewardCatalog summary').click()
                    page.set_viewport_size({'width':390,'height':844})
                    assert page.locator('#rewards').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
                    capture(page,'ha-luu-rewards-portrait')
                    page.set_viewport_size({'width':1280,'height':720})
                card=page.locator('#rewardChoices .relic')
                claims.append(card.locator('b').inner_text())
                card.click()
                assert page.locator('#rewards').is_hidden()
                assert claims[-1] in page.locator('#earned').text_content()
                continue
            page.evaluate("""()=>{
              const $=id=>document.getElementById(id);
              const button=$('start'), wave=$('wave').textContent;
              if(wave.startsWith('NGÀY')){
                const two=wave.includes('2');
                $(two?'gateA':'gateB').click();
                $('pad').value=two?'3':'5';
                $('pad').dispatchEvent(new Event('change'));
                $(two?'oil':'bolt').click();
                if(!button.disabled)button.click();
                return;
              }
              for(const hero of document.querySelectorAll('.hero')){hero.click();if(!button.disabled)button.click()}
            }""")
            page.wait_for_timeout(270)
        page.wait_for_selector('#result[open]',timeout=8000)
        assert len(set(claims))==2
        capture(page,'ha-luu-end')
        print('Browser end:',page.locator('#ending').inner_text(),flush=True)
        assert 'đứng vững' in page.locator('#ending').inner_text()
        page.locator('#restart').click()
        assert page.locator('#life').inner_text()=='100%'
        assert '1' in page.locator('#wave').inner_text()
        assert page.locator('#goldCount').inner_text()=='8 vàng'
    assert not errors,errors
    print('PASS offline Chrome, camera, controls, night, skill, rewards, portrait. No console errors.',flush=True)
    b.close()
