"""Render the motion atlas proof, without retiming or tweening the sprites."""
import argparse,base64,json,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
folder=root/'pixel_chars/Ho-Phong/motion'
data=json.loads((folder/'motion.json').read_text('utf8'))
parser=argparse.ArgumentParser()
parser.add_argument('--enemies',action='store_true')
args=parser.parse_args()
if args.enemies:
    actors=data['actors'][4:]
    roles=['Lính Tro','Tiền Vệ','Nỏ Thủ','Hộ Giáp','Húc Thành','Pháo Đài Nổi','Xe Kích Sơn']
    title='ĐỒN HẠ LƯU  /  8 HƯỚNG'
else:
    actors=data['actors'][:4]
    roles=['Hộ vệ','Công binh','Xạ thủ','Pháp sư']
    title='HỔ PHONG  /  8 HƯỚNG'
images=['data:image/png;base64,'+base64.b64encode((folder/(n+'.png')).read_bytes()).decode() for n in actors]
schedule=[('idle',1),('walk',3),('run',4),('attack',2),('skill',2),('hit',2),('down',1),('rise',1),('victory',1)]
clips=data['clips']
frames=[]
for name,num in schedule:
    ms=clips[name]['ms']
    for i in range(round(sum(ms)*num*.03)):
        time=i*1000/30%sum(ms)
        j=0
        while j<len(ms)-1 and time>=ms[j]:
            time-=ms[j];j+=1
        frames.append((name,j))
out=root/('Last-Citadel-Enemy-Motion.mp4' if args.enemies else 'Last-Citadel-Motion.mp4')
if args.enemies:
    frames=[(name,f) for name,f in frames if name in ('idle','walk','run','attack','hit','down')]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    t=b.new_page()
    t.set_content(f'<canvas width="1440" height="{156+len(roles)*180}"></canvas>')
    t.evaluate("""async ([src,meta,roles,title])=>{
      const imgs=await Promise.all(src.map(async url=>{let i=new Image;i.src=url;await i.decode();return i}))
      const cv=document.querySelector('canvas'),c=cv.getContext('2d')
      const titles={idle:'Đứng nghỉ',walk:'Đi bộ',run:'Chạy',attack:'Tấn công',skill:'Kỹ năng',hit:'Trúng đòn',down:'Gục ngã',rise:'Đứng dậy',victory:'Chiến thắng'}
      const dir=['Nam','Đông nam','Đông','Đông bắc','Bắc','Tây bắc','Tây','Tây nam']
      const gold='#e9c381',ivory='#fff0d2'
      function label(text,x,y,size,col=ivory,align='left',font='Segoe UI'){
          c.font='600 '+size+'px '+font;c.fillStyle=col;c.textAlign=align;c.fillText(text,x,y)
      }
      window.frame=(pose,f)=>{
        c.imageSmoothingEnabled=false
        c.fillStyle='#101e25';c.fillRect(0,0,cv.width,cv.height)
        label('LAST CITADEL',44,61,32,ivory,'left','Times New Roman')
        label(title,344,59,16,gold)
        label(titles[pose],1246,62,32,ivory,'right','Times New Roman')
        label('0'+(f+1)+'  /  0'+meta.clips[pose].ms.length,1394,59,20,gold,'right')
        c.fillStyle='#656052';c.fillRect(44,89,1352,1)
        for(let d=0;d<8;d++){
          const x=262+d*149
          label(dir[d],x,131,17,gold,'center')
        }
        for(let r=0;r<roles.length;r++){
          const y=150+r*180
          c.fillStyle=r%2?'#14262e':'#1b3036';c.fillRect(42,y,1356,177)
          label('0'+(r+1),64,y+70,15,gold)
          label(roles[r],64,y+106,25,ivory,'left','Times New Roman')
          for(let d=0;d<8;d++){
            const x=262+d*149
            c.fillStyle='#0a171dbb';c.beginPath();c.ellipse(x,y+145,31,9,0,0,Math.PI*2);c.fill()
            const u=(d%2*8+f)*96,v=Math.floor((meta.clips[pose].row+d)/2)*96
            c.drawImage(imgs[r],u,v,96,96,x-96,y-7,192,192)
          }
        }
        return cv.toDataURL('image/png').split(',')[1]
      }
    }""",[images,data,roles,title])
    if args.enemies:
        (root/'pixel_chars/Ha-Luu/enemy-sprites.png').write_bytes(base64.b64decode(t.evaluate("frame('idle',0)")))
    encoder=['libx264','-threads','4','-crf','15','-pix_fmt','yuv420p'] if b'libx264' in subprocess.check_output(['ffmpeg','-hide_banner','-encoders']) else ['h264_mf','-b:v','7500k','-pix_fmt','nv12']
    process=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-c:v','png','-i','-','-an','-c:v',*encoder,'-movflags','+faststart',str(out)],stdin=subprocess.PIPE)
    cache={}
    for key in frames:
        if key not in cache:
            cache[key]=base64.b64decode(t.evaluate('key=>frame(...key)',key))
        process.stdin.write(cache[key])
    process.stdin.close()
    assert process.wait()==0
    b.close()
print(len(frames),'frames',len(cache),'atlas steps',out.stat().st_size,'bytes')

