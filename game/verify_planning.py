"""Exercise actual first-night planning controls in the offline HTML; no frame simulation."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--file', type=Path, default=root/'Last-Citadel.html')
parser.add_argument('--browser', help='Optional Chromium executable path')
parser.add_argument('--shots', type=Path)
parser.add_argument('--baseline', action='store_true', help='Characterize unpatched 1.0.3')
args = parser.parse_args()
url = args.file.resolve().as_uri()+'?region=0&map=0&seed=1042&hero=2'
if args.shots:
    args.shots.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=args.browser, args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':1440, 'height':900}, offline=True, reduced_motion='reduce')
    errors, external = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type=='error' else None)
    page.on('request', lambda req: external.append(req.url) if req.url.startswith(('http:', 'https:')) else None)
    page.goto(url)
    page.wait_for_selector('body[data-ready=yes]', state='attached', timeout=60000)
    assert page.evaluate('window.stats.environment')=='WebGL2'
    el = lambda id: page.locator('#'+id)
    page.locator('#gateB').click()
    el('towerChoice').select_option('bolt')
    el('towerChoice').focus()
    page.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))')
    if args.shots:
        page.screenshot(path=str(args.shots/('01-before.png' if args.baseline else '02-after.png')))
    el('gateA').focus()
    page.keyboard.press('Space')
    if args.baseline:
        assert el('wave').inner_text().startswith('ĐÊM'), 'expected 1.0.3 to intercept Space on gate'
        print('Baseline reproduced: Space on gate A started night without selecting gate A.')
    else:
        assert el('wave').inner_text().startswith('NGÀY')
        assert el('gateA').get_attribute('aria-pressed')=='true'
        assert 'Nam đến trước 0,4 giây' == el('junctionLead').inner_text()
        assert 'Bắc 0 · Nam 0' in el('sightReadout').inner_text()
        el('gateB').click()
        assert 'Nam đến trước 6,4 giây' == el('junctionLead').inner_text()
        assert 'Nam đến trước 0,4 giây' in el('junctionBase').inner_text()
        assert 'Bắc 4 · Nam 3' in el('sightReadout').inner_text()
        assert el('goldCount').inner_text()=='12 vàng'
        el('buildTower').click()
        assert 'Đã dựng' in el('sightReadout').inner_text()
        el('towerChoice').select_option('oil')
        assert 'Bắc 4 · Nam 3' in el('sightReadout').inner_text()
        summary=page.locator('#construction summary')
        summary.focus(); page.keyboard.press('Space')
        assert page.locator('#construction[open]').count()==1
        assert el('wave').inner_text().startswith('NGÀY')
        page.locator('#works select').first.select_option('wall')
        assert '3 vàng' in el('draftNote').inner_text()
        el('clearDraft').click()
        assert el('gateA').get_attribute('aria-pressed')=='true'
        page.set_viewport_size({'width':390,'height':844})
        el('plan').evaluate('e=>e.scrollTop=0')
        assert el('plan').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        if args.shots: page.screenshot(path=str(args.shots/'03-phone.png'))
        page.set_viewport_size({'width':1440,'height':900})
        el('start').focus(); page.keyboard.press('Space')
        assert el('wave').inner_text().startswith('ĐÊM')
        page.locator('#pause').click()
        assert el('combatTools').is_visible()
        if args.shots: page.screenshot(path=str(args.shots/'04-siege.png'))
        print('PASS native Space, committed/draft ETA and tower lines, build, cancel, narrow HUD, playable siege.')
    assert not errors, errors
    assert not external, external
    print('WebGL2; offline, no external requests or console errors.')
    browser.close()
