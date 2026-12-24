"""Build the offline siege with a new board and the approved HD-2D material kit."""
from pathlib import Path
import base64
import json
import re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
MOTION = ROOT / 'pixel_chars/Ho-Phong/motion'

def read(path):
    return path.read_text(encoding='utf-8-sig')

def build():
    reference = read(ROOT / 'Thanh-Ho-Phong.html')
    assets = re.findall(r'<script(?: [^>]*)?>.*?</script>', reference, re.S)[:3]
    scene = reference.rsplit('<script>', 1)[1].split('</script>')[0]
    def span(start, end):
        return scene[scene.index(start):scene.index(end, scene.index(start))]
    info = json.loads(read(MOTION / 'motion.json'))
    sheets = ['data:image/png;base64,' + base64.b64encode((MOTION / (name + '.png')).read_bytes()).decode()
              for name in info['actors']]
    opening = span('const $=', 'async function inflate()') + f'''
const heroSheets = {json.dumps(sheets)};
Promise.all([load($('atlas').textContent), load($('trees').textContent), Promise.all(heroSheets.map(load))])
  .then(start).catch(error=>{{ $('wait').textContent='Không mở được cảnh. Hãy dùng Chrome hoặc Edge có WebGL 2.'; console.error(error) }});
function start([atlas,trees,heroSheets]){{
'''
    renderer = span('const scene=new', 'function slit(').replace(
        'Cầu đá qua sông dẫn tới cổng Thành Hổ Phong. Nhấn I để xem hướng dẫn.', 'Đồn Hạ Lưu. Nhấn M để xem bộ động tác.')
    plants = span('const shrubs=', 'for(let s of [-1,1]){\n box(grass,s*32')
    instances = 'const dummy=new T.Object3D;\n' + span('const stands=', 'const time=')
    water = 'const time={value:0},dark={value:0};\n' + span('const mirror=new', 'const leaves=')
    water = water.replace('water.visible=false;leaves.visible=false;', 'water.visible=false;')
    water = water.replace('water.visible=leaves.visible=true;', 'water.visible=true;')
    # Material and effects only. Geometry, camera framing and light positions are new.
    post = span('const target=new', 'const angles=').replace('dof:{value:1}', 'dof:{value:0}')
    post = re.sub(r"\$\('light'\)\.setAttribute\('aria-pressed',String\(night\)\);", '', post)
    post = post.replace('uniforms.grade.value.set(smooth(7.6,12,cz),lane,sluice);','uniforms.grade.value.set(...biomeGrade);')
    frame = '''function frame(now){
 requestAnimationFrame(frame);
 if(document.body.dataset.ready==='lost'){last=now;return}
 const dt=clamp((now-last)*.001,0,.16);last=now;
 if(!advance(dt)&&!dirty)return;
 if(!paused)time.value+=dt;
 const t=time.value;
''' + span(' for(let o of pennants)', ' fall.forEach') + span(' renderer.setRenderTarget(target);renderer.render(scene,camera);','const fingers=')
    code = '\n'.join([read(HERE / 'content.js'),read(HERE / 'lower-ford.js'),read(HERE / 'battle.js'),'const characterMeta='+json.dumps(info)+';',
                      opening,renderer,plants,read(HERE / 'setup.js'),read(HERE / 'terrain.js'),instances,water,post,frame,read(HERE / 'view.js')])
    doc = read(HERE / 'siege.html').replace('<!--BUNDLE-->',''.join(assets)+'<script>\n'+code+'\n</script>')
    out = ROOT / 'Last-Citadel.html'
    out.write_text(doc, encoding='utf-8', newline='\n')
    print(out.name, out.stat().st_size)

if __name__ == '__main__':
    build()
