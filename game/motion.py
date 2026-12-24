"""Bake Hổ Phong motion from NB3's studio_64 3D joints and directional costume art."""
from pathlib import Path
from math import sin, cos, pi, radians
from functools import lru_cache
import importlib.util
import json, shutil, tempfile
import numpy as np
from ram import paint_ram
from PIL import Image, ImageDraw

ROOT=Path(__file__).resolve().parents[1]
ART=ROOT/'pixel_chars/Ho-Phong'
OUT=ART/'motion'
TOOLS=ROOT/'.agents/skills/nb3-pixel-character-craft/tools'
NAMES=['ho-ve','cong-binh','xa-thu','phap-su','raider','runner','arbalist','breaker','ram','bombard-barge','ridge-launcher']
DIRS=['S','SE','E','NE','N','NW','W','SW']
# Each duration is in milliseconds. The game consumes the same timeline as the inspector.
DUR={'idle':[175,140,140,180,180,145,145,175],'walk':[92]*8,'run':[61]*8,
     'attack':[95,83,76,52,68,94,110,112],'skill':[110,110,95,100,83,125,130,140],
     'hit':[48,57,64,81],'down':[80,82,86,95,96,105,110,150],
     'rise':[100,94,90,82,90,105],'victory':[112,98,90,160,180,145,122,117]}
CELL=96
PIVOT=(48,76)
def module(path):
    spec=importlib.util.spec_from_file_location(path.stem,path)
    mod=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

# The upstream builder creates scratch directories on import. Isolate them.
with tempfile.TemporaryDirectory() as folder:
    temp=Path(folder)/'tools'
    temp.mkdir()
    rig=module(Path(shutil.copy(TOOLS/'build_mannequin_library.py',temp)))
    keyer=module(Path(shutil.copy(TOOLS/'extract_nb3_strip.py',temp)))

class Skeleton:
    """Record joint endpoints before the NB3 mannequin is rasterized."""
    def __init__(self,*_):
        self.joints={}
    def draw_ellipsoid(self,p,*_args,**_kw):
        pass
    def draw_capsule(self,p,q,ra,rb,yaw,part,*_args,**_kw):
        self.joints.setdefault(part,[p]).append(q)
    def finalize_pixel_art(self,d,head,*_):
        return [head]+[self.joints[part] for part in (rig.PID_R_LEG,rig.PID_L_LEG,rig.PID_R_ARM,rig.PID_L_ARM)]
rig.PixelZCanvas=Skeleton

@lru_cache(None)
def joints(clip,f,d):
    return rig.build_frame(rig.ARCHETYPES['studio_64'],.4472,clip,f,d,d*45)

# Normalize only the head tiles. The torso, feet, arms, equipment and cape are drawn
# from the pose projected in each view. Western views reverse the head art only.
@lru_cache(None)
def heads():
    raw=np.array(Image.open(ART/'raw/heads.png').convert('RGB'))
    data=keyer.remove_magenta_and_defringe(raw)
    out=[]
    for r in range(4):
        row=[]
        for col in range(5):
            x,y=round(171+col*265),round(165+r*262)
            sub=data[y-124:y+124,x-123:x+123].copy()
            # Ignore isolated outline flecks introduced by the key.
            a=sub[:,:,3]>0
            xx=np.where(a.sum(axis=0)>5)[0]; yy=np.where(a.sum(axis=1)>5)[0]
            box=sub[yy[0]:yy[-1]+1,xx[0]:xx[-1]+1]
            w=[20,21,21,21][r]-(1 if col==2 else 0)
            h=[19,22,21,20][r]
            head=Image.fromarray(box).resize((w,h),Image.Resampling.NEAREST)
            row.append(head)
        out.append(row)
    return out

@lru_cache(None)
def enemy_heads():
    raw=np.array(Image.open(ROOT/'pixel_chars/Ha-Luu/enemy-heads.png').convert('RGB'))
    rgba=keyer.remove_magenta_and_defringe(raw)
    # The generated card has a dark magenta fringe around some outlines.
    r,g,b,a=rgba.astype(np.int16).transpose(2,0,1)
    fringe=(a>0)&(r>55)&(g<20)&(b>r*.7)&(b>45)
    rgba[fringe,:3]=(31,23,37)
    height,width,_=rgba.shape
    result=[]
    for i in range(4):
        row=[]
        for j in range(5):
            sub=Image.fromarray(rgba[i*height//4:(i+1)*height//4,j*width//5:(j+1)*width//5])
            box=sub.getbbox()
            w,h=[(21,21),(18,21),(23,20),(23,24)][i]
            row.append(sub.crop(box).resize((w-(1 if j==2 else 0),h),Image.Resampling.NEAREST))
        result.append(row)
    return result

def rgb(s):return tuple(bytes.fromhex(s))+(255,)
ink=rgb('201729')
def ramp(s):return [rgb(c) for c in s.split()]
iron=ramp('30283f 50516a 858ba2 b9c3d1 fff3de')
gold=ramp('512c2a 95542f c98642 f5be62 ffe4a0')
leather=ramp('311d26 542e27 834632 b66d43 dca062')
red=ramp('42182c 771f34 ab2b3a e34c44 ff9871')
pine=ramp('16262b 1f403a 32614a 599269 9cc485')
navy=ramp('211d39 34305d 44538e 6a7dbe a9bdeb')
snow=ramp('4a4467 777397 b0a6b6 e5d6d0 fff7e4')
frost=ramp('164263 257799 3ac4de 93eff9 f6fff9')
skin=ramp('813a32 a56141 d28a57 f1af73 ffdeb3')
coal=ramp('201928 30273e 504259 786479 a09090')
rust=ramp('311922 59302c 954b3c c5774e f4b574')
blued=ramp('14292e 234453 2f657a 4d98ac b8e0df')
soot=ramp('181820 29272e 4a484a 777775 bbb6a7')
ivory=ramp('423932 6d5e51 a9997e dfcdb0 fef1dc')
def mix(a,b,t):return tuple(i+(j-i)*t for i,j in zip(a,b))
def add(a,b):return tuple(i+j for i,j in zip(a,b))

def paint(role,d,move,f):
    im=Image.new('RGBA',(CELL,CELL))
    dr=ImageDraw.Draw(im)
    th=pi*d/4
    sx,cz=sin(th),cos(th)
    back=d in (3,4,5)
    def pt(v):
        x,y,z=v
        return round(48+cz*x+sx*z),round(75-y*.8944+(z*cz-x*sx)*.4472)
    def poly(c,*points):
        dr.polygon([(round(x),round(y)) for x,y in points],fill=c)
    def line(c,*points,k=1):
        dr.line([(round(x),round(y)) for x,y in points],fill=c,width=k,joint='curve')
    def rect(x,y,w,h,c):
        x,y=round(x),round(y);dr.rectangle((x,y,x+w-1,y+h-1),fill=c)
    def oval(x,y,w,h,c):
        dr.ellipse((round(x-w),round(y-h),round(x+w),round(y+h)),fill=c)
    def gem(x,y,p,size=3):
        poly(ink,(x,y-size-2),(x+size+1,y),(x,y+size+2),(x-size-1,y))
        poly(p[2],(x,y-size-1),(x+size,y),(x,y+size+1),(x-size,y))
        line(p[4],(x-size+1,y),(x,y-size),(x,y))
        line(p[1],(x,y+size),(x+size-1,y))
    def segment(a,b,w,p,lit=1):
        # Tapered cloth/plate facets around an articulated bone.
        x,y=a;u,v=b
        line(ink,a,b,k=2*w+2)
        for q in [a,b]:oval(*q,w,w,ink)
        line(p[1],a,b,k=2*w)
        for q in [a,b]:oval(*q,w-1,w-1,p[1])
        line(p[1+lit],(x-1,y-1),(u-1,v-1),k=max(1,2*w-3))
        line(p[2+lit],(x-1,y-1),(round(x*.6+u*.4)-1,round(y*.6+v*.4)-1),k=max(1,w-2))
    def trim(v,w,p):
        x,y=pt(v);rect(x-w,y,2*w+1,2,p[1]);rect(x-w+1,y,2*w-1,1,p[3]);rect(x-w+2,y,2,1,p[4])

    if role>=8:
        return paint_ram(d,move,f,['ram','barge','launcher'][role-8])
    cloak=[red,leather,pine,navy,rust,rust,blued,rust][role]
    plate=[iron,gold,leather,navy,soot,rust,blued,ivory][role]
    phase=2*pi*f/8
    locom=move in ('walk','run')
    action=move in ('attack','skill')
    special=move=='skill'
    win=move=='victory'
    h0,rleg,lleg,rarm,larm=joints(move if locom else 'idle',f if locom or move=='idle' else 0,d)
    effort=[0,.26,.69,1,.96,.65,.3,0][f] if action or win else 0
    impact=[0,-.12,-.35,-.55,1,.65,.18,0][f] if action else 0
    recoil=[.35,1,.68,.07][f] if move=='hit' else 0
    fall=([0,.1,.28,.51,.73,.89,.98,1][f] if move=='down' else [1,.9,.67,.38,.13,0][f] if move=='rise' else 0)
    lift=([0,1,3,5,5,3,1,0][f] if win else 0)
    if role==5:
        # The runner carries its weight forward, with a low hood and long scarf.
        h0=add(h0,(0,-3,1.8))
    dip=fall*16+recoil*3+effort*(2 if action else 0)-lift
    lean=(2.3 if role==5 else 0)+impact*(5 if role in (0,1,4) else 2.7)-recoil*5+fall*7
    bob=h0[1]-50.1
    def pose(v):
        x,y,z=v
        return (x,y-dip,z+lean*min(1,max(0,(y-20)/16)))
    neck=pose((0,39+bob,h0[2]*.72))
    hip=pose((0,21+bob,0))
    hx,hy=pt(hip)
    X,Y=pt(neck)
    Y-=1
    def leg(points,side):
        top,knee,ankle,toe=points
        if fall>0:
            knee=mix(knee,(side*5,3,7),fall)
            ankle=mix(ankle,(side*5,2,-4),fall)
            toe=mix(toe,(side*6,1,-7),fall)
        if lift:
            knee=add(knee,(0,lift+1,1));ankle=add(ankle,(0,lift+1,-1));toe=add(toe,(0,lift,-1))
        if action:
            knee=add(knee,(0,-effort,effort*1.6))
        lit=int(side*sx<=0)
        segment(pt(pose(top)),pt(knee),3,coal,lit)
        boot=iron if role==0 else leather if role in (1,2) else coal
        if role==7:boot=ivory
        segment(pt(knee),pt(ankle),2 if role==5 else 4 if role==7 else 3,boot,lit)
        trim(mix(knee,ankle,.28),3,gold if role in (0,1,3) else leather)
        ax,ay=pt(ankle);tx,ty=pt(toe)
        segment((ax,ay),(tx,ty),3,boot,lit)
        rect(tx-3,ty+2,7,2,ink);rect(tx-2,ty,4,1,boot[3])
    def fabric():
        drift=round(1.6*sin(phase-.6)) if locom else round(sin(phase)) if move=='idle' else 0
        tail=8+(6 if move=='run' else 2 if move=='walk' else 0)+impact*3
        end=pose((drift,9+bob+abs(drift)+fall*9,-tail))
        a,b=pt(end)
        b=min(72 if role==4 else 77,b)
        if role==5:
            crest=pt(pose((0,40+bob,-3)))
            tail=pt(pose((2+drift,35+bob+abs(drift)+fall*10,-15-(4 if locom else 0))))
            poly(ink,crest,(tail[0],tail[1]-5),(tail[0]+2,tail[1]+3),(crest[0]-4,crest[1]+5))
            poly(gold[2],crest,(tail[0],tail[1]-4),(tail[0],tail[1]+1),(crest[0]-2,crest[1]+3))
            line(gold[4],(crest[0],crest[1]+1),(tail[0],tail[1]-2))
            return
        if role==1:
            a,b=pt(pose((0,26+bob,-6)))
            rect(a-8,b-9,16,15,ink);rect(a-7,b-8,14,13,leather[2])
            for off in (-5,3):rect(a+off,b-8,2,13,leather[0]);rect(a+off,b-2,2,3,gold[3])
            rect(a-7,b-7,14,2,leather[3]);rect(a-6,b+1,12,1,leather[1])
            return
        w=6 if role==4 else 9 if role==7 else 10 if role!=3 else 12
        for delta,p in [(1,ink),(0,cloak[1])]:
            poly(p,(X-7-delta,Y-1),(X+7+delta,Y),(a+w+delta,b-3),(a+5,b+delta),(a,b-3+delta),(a-5,b+1+delta),(a-w-1-delta,b-2))
        for off in [-7,-2,4]:
            poly(cloak[2],(X+off*.6,Y+3),(a+off-2,b-4),(a+off+2,b-2))
        line(cloak[3],(X-5,Y+1),(a-8,b-5));line(gold[2],(a-9,b-3),(a-5,b-1),(a,b-5))
        if role==2:
            for i in range(3):
                bx,by=pt(pose((-6+i*2,45+i%2*2,-8)))
                line(ink,(bx,by),(X+1,Y+12),k=3);rect(bx-1,by-3,2,5,snow[3])
        if role==3:
            # Trailing locks are behind the shoulders from the front.
            tail_x=a-round(sx*4)
            poly(snow[1],(X-8,Y-4),(X+8,Y-4),(tail_x+7,b-10),(tail_x+3,b-6),(tail_x,b-10),(tail_x-6,b-7),(tail_x-9,b-11))
            for i in (-6,0,5):line(snow[3],(X+i,Y-4),(tail_x+i-2,b-11),k=3)
    def torso():
        w=[9,8,7,7,9,6,8,12][role]
        col=[iron,leather,coal,navy,soot,leather,blued,ivory][role]
        h=10 if role==3 else 4 if role==1 else 2
        for pad,c in [(1,ink),(0,col[1])]:
            poly(c,(X-w-pad,Y+2),(X+w+pad,Y+2),(hx+w-2+pad,hy-6),(hx+w+2+pad,hy+h),(hx+1,hy+h+2+pad),(hx-w-2-pad,hy+h),(hx-w+2-pad,hy-7))
        poly(col[2],(X-w+1,Y+2),(X+w-2,Y+3),(hx+3,hy-7),(hx-w+2,hy-6))
        line(col[3],(X-w+2,Y+4),(X-1,Y+7),(X+5,Y+4),k=2)
        if role==4:
            line(soot[4],(X-6,Y+4),(X-5,Y+10),(X+5,Y+15),k=2)
            poly(rust[1],(hx-3,hy-5),(hx+4,hy-7),(hx+4,hy+5),(hx-3,hy+3))
            line(rust[3],(hx-3,hy-5),(hx-2,hy+3))
            for dx,dy in [(-3,5),(4,8),(1,11)]:
                rect(X+dx,Y+dy,2,2,soot[1])
        elif role==5:
            line(rust[2],(X-4,Y+4),(hx+5,hy-3),k=4)
            rect(hx-6,hy,4,4,gold[2])
        elif role==6:
            for off in (2,5,8):
                line(blued[0],(X-7,Y+off),(X+5,Y+off+3),k=2)
                line(blued[3],(X-6,Y+off-1),(X-1,Y+off))
            for dx in (-5,3):
                rect(hx+dx,hy-2,3,5,leather[2])
                rect(hx+dx,hy-3,3,2,gold[2])
        if role==7:
            for off in (2,5,8):
                line(ivory[0],(X-10,Y+off),(X,Y+off+3),(X+9,Y+off),k=2)
                line(ivory[4],(X-9,Y+off-1),(X-1,Y+off+1))
                for dx in (-8,6):rect(X+dx,Y+off-2,1,2,gold[4])
        if role==0:line(iron[4],(X-6,Y+3),(X-2,Y+5),(X+1,Y+5))
        if role==1 or role==2:line(leather[0],(X-6,Y),(hx+5,hy-5),k=3);line(leather[3],(X-6,Y),(hx+5,hy-5))
        if role==3:
            poly(snow[3],(hx,hy-7),(hx+4,hy+h+1),(hx-4,hy+h+1))
            for i in (-1,1):line(gold[3],(hx+i,hy-6),(hx+i*6,hy+h+1))
        rect(hx-w,hy-6,w*2+1,5,ink);rect(hx-w,hy-5,w*2+1,3,leather[2])
        bx=hx+round(3*sx)
        rect(bx-2,hy-6,5,5,gold[2]);rect(bx-1,hy-5,3,3,leather[0]);rect(bx-2,hy-6,4,1,gold[4])
        if role in (1,2):
            rect(hx-7,hy-4,5,6,leather[0]);rect(hx-7,hy-4,5,3,leather[3]);rect(hx-5,hy-3,1,2,gold[4])
            line(red[2],(hx+5,hy-5),(hx+6,hy+2),(hx+4,hy+5),k=2)
    def collar():
        p=[red,gold,pine,frost,rust,rust,blued,rust][role]
        line(p[0],(X-8,Y),(X,Y+4),(X+7,Y+1),k=6)
        line(p[2],(X-8,Y),(X,Y+3),(X+7,Y),k=4)
        line(p[3],(X-7,Y-1),(X-1,Y+2),(X+5,Y))
        if role in (2,3):gem(X+round(4*sx),Y+4,gold,2)
    def head():
        a,b=pt(pose(h0));b+=round(2*fall)
        tile=(heads()[role] if role<4 else enemy_heads()[role-4])[min(d,8-d)]
        if d>4:tile=tile.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        off=(tile.width//2,tile.height//2+(1 if role==1 else 0))
        im.alpha_composite(tile,(a-off[0],b-off[1]))
    def arm(points,side):
        sh,el,hand=map(pose,points)
        # Fixed equipment hands in actor-local coordinates, including rear views.
        weapon=side==(-1 if role in (0,1,4,5,7) else 1)
        if weapon:
            hand=add(hand,(side*1.8,3,4 if role!=1 else 0))
            if role in (2,3):
                # A carried bow or staff stays forward while the free arm swings.
                hand=mix(hand,pose((11,27+bob,12)),.75 if locom else .55)
                # Carry forward on the far-side diagonal so the tip clears the cloak.
                if d==3:hand=add(hand,(-5,2,9))
                el=mix(el,pose((10,30+bob,5)),.55)
        if win:
            height=1 if weapon and role==3 else -5 if weapon and role==0 else 11
            hand=mix(hand,add(sh,(side*6,height,5)),effort)
            el=mix(el,add(sh,(side*4,5,3)),effort)
        if recoil:
            hand=add(hand,(side*2,recoil*6,-recoil*3))
        if action:
            power=1 if special else .78
            if role in (2,6):
                aim=(side*4,35+5*special,19 if weapon else 3)
                if not weapon:aim=(-6,37,3 if f<4 else -6)
                hand=mix(hand,aim,effort)
                el=mix(el,(side*10,34,9 if weapon else -6),effort)
            elif weapon:
                wind=effort if f<4 else 0
                reach=effort if f>=4 else 0
                if role in (1,4,5,7):
                    # Overhead windup followed by a fast downward hammer cut.
                    aim=((-11,48,-4) if f<4 else (-6,25,19))
                elif role==0:
                    aim=(-4,34+3*special,5 if f<4 else 21+4*special)
                else:
                    aim=(11,44,0) if f<4 else (6,35,19)
                if special and role==1:aim=(-10,44,-1) if f<4 else (-8,22,11)
                if special and role==0:aim=(-7,31,12)
                hand=mix(hand,aim,effort)
                el=mix(el,(side*11,29+power*wind*10,reach*11),effort)
            else:
                hand=mix(hand,(side*10,36 if special else 31,10-12*impact),effort)
                el=mix(el,(side*11,29,3-5*impact),effort)
        if special and role==1 and not weapon:
            hand=mix(hand,(8,24,12),effort)
        if role in (2,3) and weapon and d==3:
            hand=add(hand,(-2,0,3))
        if fall:
            hand=mix(hand,(side*9,3,9),fall)
            el=mix(el,(side*9,12,6),fall)
        a,b,c=pt(sh),pt(el),pt(hand);x,y=c
        lit=int(side*sx<=0)
        segment(a,b,3,plate,lit);segment(b,c,3,iron if role==0 else leather if role in (1,2) else coal,lit)
        trim(mix(el,hand,.72),2,gold)
        u,v=a
        radius=8 if role==7 else 3 if role==5 else 5
        oval(u,v,radius,radius-1,ink);oval(u,v,radius-1,radius-2,plate[1])
        oval(u-1,v-1,radius-2,radius-2,plate[2+lit])
        if role==7:
            poly(ink,(u-7,v+2),(u-8,v-3),(u-2,v-7),(u+5,v-6),(u+8,v-2),(u+4,v+2),(u,v+7))
            poly(ivory[2],(u-6,v+1),(u-7,v-3),(u-2,v-6),(u+5,v-5),(u+7,v-2),(u+3,v+1),(u,v+6))
            line(ivory[4],(u-5,v-3),(u-2,v-5),(u+4,v-4),k=2)
            line(rust[1],(u-5,v+1),(u,v+3),(u+4,v))
        line(plate[4],(u-3,v-1),(u-2,v-3),(u+1,v-3));line(gold[2],(u-4,v+2),(u,v+4),(u+4,v+2))
        if weapon:
            if role==0:
                x-=round(cz*2);y+=1
                w=max(3,round(9*abs(cos(th-.56))))
                for pad,p in [(2,ink),(1,gold[3]),(0,red[1])]:
                    poly(p,(x-w-pad,y-8-pad),(x,y-12-pad),(x+w+pad,y-8-pad),(x+w+pad,y+3),(x,y+13+pad),(x-w-pad,y+3))
                poly(red[2],(x-w+1,y-7),(x,y-10),(x,y+10),(x-w+1,y+2))
                if back:
                    rect(x-2,y-5,4,10,leather[0])
                    for t in (-4,3):rect(x-2,y+t,4,2,leather[3])
                elif w>4:
                    rect(x-3,y-3,7,2,gold[4])
                    for i in [-3,0,3]:rect(x+i,y-5,1,3,gold[4])
                    for i in [-2,1]:rect(x+i,y-1,2,5,gold[4])
                if special and 1<f<7:
                    rr=[0,0,12,14,16,17,18,0][f]
                    line(gold[4] if f==4 else gold[3],(x-rr,y-8),(x,y-rr),(x+rr,y-8),(x+rr-3,y+6),(x,y+rr),(x-rr+3,y+6),(x-rr,y-8))
                    for dx in (-rr,rr):gem(x+dx,y-8,gold,1)
                return
            if role==6:
                # Stock is held lengthwise while the bow limbs span across it.
                draw=impact*3 if action else 0
                stock=pt(add(hand,(0,0,-6)))
                tip=pt(add(hand,(0,0,10+draw)))
                bow=pt(add(hand,(0,0,6+draw)))
                left=pt(add(hand,(-8,0,3+draw)))
                right=pt(add(hand,(8,0,3+draw)))
                line(ink,stock,tip,k=5);line(gold[1],stock,tip,k=3);line(gold[3],stock,bow)
                line(ink,left,bow,right,k=4);line(iron[2],left,bow,right,k=2)
                line(snow[3],left,stock,right)
                if action and 0<f<4:line(snow[4],stock,tip)
            elif role in (5,7):
                deg=([145,98,34,-42,92,130,143,150][f] if action else 135-66*fall)
                theta=radians(deg)
                size=15-7*fall
                end=pt(add(hand,(0,cos(theta)*size,sin(theta)*size)))
                line(ink,(x,y),end,k=4);line(leather[3],(x,y),end,k=2)
                ux,uy=end
                if role==7:
                    gem(ux,uy,ivory,5)
                    for ox,oy in [(-5,0),(4,-1),(0,-6),(0,5)]:line(iron[4],(ux,uy),(ux+ox,uy+oy))
                else:
                    line(ink,(ux-5,uy-4),(ux+1,uy-5),(ux+5,uy-1),(ux+6,uy+4),(ux+3,uy+3),k=4)
                    line(iron[3],(ux-5,uy-4),(ux+1,uy-5),(ux+5,uy-1),(ux+6,uy+4),k=2)
            elif role in (1,4):
                deg=151 if role==1 else 26
                if action:deg=([150,110,34,-28,104,127,145,151] if role==1 else [30,0,-42,-75,72,103,66,30])[f]
                if win:deg=deg*(1-effort)+15*effort
                if fall:deg=150-67*fall
                theta=radians(deg)
                vx,vy=sin(theta),cos(theta)
                def pole(t):return pt(add(hand,(-.28*t,vy*t,vx*t)))
                end=pole(13 if role==1 else 17)
                line(ink,pole(-4),end,k=4);line(leather[3],pole(-4),end,k=2)
                if role==1:
                    ux,uy=end
                    dx,dy=ux-x,uy-y
                    norm=max(1,(dx*dx+dy*dy)**.5);dx/=norm;dy/=norm
                    def h(i,j):return (ux+i*dy+j*dx,uy-i*dx+j*dy)
                    for i,j,c0 in [(6,4,ink),(5,3,iron[1])]:poly(c0,h(-i,-j),h(i,-j),h(i,j),h(-i,j))
                    line(iron[3],h(-5,2),h(5,2),k=2);line(gold[2],h(-1,-3),h(-1,3),k=2)
                    if special and 3<=f<=6:
                        for i in range(5):
                            a=i*pi/5+.32
                            rad=7+2*(f-3)
                            line(gold[4],(ux+rad*cos(a),uy-rad*sin(a)),(ux+(rad+3)*cos(a),uy-(rad+3)*sin(a)),k=2)
                else:
                    line(ink,pole(3),end,k=5);line(iron[2],pole(3),end,k=3);line(snow[4],pole(4),end);line(gold[3],(x-4,y-2),(x+4,y-2),k=2)
            elif role==2:
                sign=1 if d<=4 else -1
                tilt=round(5*fall+2*sin(phase) if locom else 9*fall)
                bx=x+sign*2
                tips=[(bx-4*sign+tilt,y-15+fall*10),(bx+sign*2,y-9+fall*5),(bx+sign*3,y),(bx+sign*2,y+9-fall*7),(bx-4*sign-tilt,y+15-fall*12)]
                line(ink,*tips,k=3);line(gold[2],*tips,k=2);line(gold[4],*tips[:3])
                draw=round(13*effort*abs(sx)) if action and f<=3 else 0
                anchor=(bx-sign*(4+draw),y-1)
                line(snow[2],tips[0],anchor,tips[-1])
                if action and 0<f<4:
                    tip=pt(add(hand,(0,0,9)))
                    line(gold[3],anchor,tip,k=2);oval(*tip,1,1,snow[4])
                    if special:
                        for delta in (-5,5):
                            t=(tip[0]+2*sign,tip[1]+delta)
                            line(gold[3],anchor,t);oval(*t,1,1,snow[4])
            elif role==3:
                tilt=impact*.94+.18 if action else .13+.06*sin(phase)
                if win:tilt+=effort*.78
                if fall:tilt+=fall*1.25
                def pole(t):return pt(add(hand,(.17*t,t*cos(tilt),t*sin(tilt))))
                lo,hi=pole(-16*(1-.83*fall)),pole(20)
                line(ink,lo,hi,k=4);line(leather[2],lo,hi,k=2);line(gold[3],pole(9),hi)
                gem(*hi,gold,5);gem(*hi,frost,4)
                if special and f in (2,3,4,5):
                    for i in (-1,1):gem(hi[0]+i*6,hi[1]-f,frost,1)
        oval(x,y,3,3,ink);oval(x,y,2,2,leather[2] if role!=3 else skin[2]);rect(x-1,y-1,3,1,skin[3] if role in (2,3) else gold[2])
    legs=[(rleg,-1),(lleg,1)]
    arms=[(rarm,-1),(larm,1)]
    if sx<0:arms.reverse();legs.reverse()
    if not back:fabric()
    for a in legs[::-1]:leg(*a)
    if abs(sx)>.1 or back:arm(*arms[1])
    torso()
    if back:fabric()
    else:collar()
    if not back and abs(sx)<.1:arm(*arms[1])
    if back and abs(sx)<.1:arm(*arms[0])
    head()
    if abs(sx)>.1 or not back:arm(*arms[0])
    if back and role==3 and d==4:
        line(snow[2],(X-4,Y-3),(X-6,Y+9),(X-3,Y+14),k=2)
    return im

def bake():
    OUT.mkdir(exist_ok=True)
    clips={};row=0
    for name,dur in DUR.items():
        clips[name]=dict(row=row,ms=dur,loop=name in ('idle','walk','run'),
                         contact=4 if name in ('attack','skill') else None)
        row+=8
    # Pack two directions per physical row to stay below 4096 texels.
    info=dict(cell=CELL,pivot=PIVOT,directions=DIRS,actors=NAMES,clips=clips,columns=16,rows=row//2)
    for r,name in enumerate(NAMES):
        sheet=Image.new('RGBA',(16*CELL,row//2*CELL))
        for move,dur in DUR.items():
            for d in range(8):
                frames=[]
                for f in range(len(dur)):
                    a=paint(r,d,move,f);box=a.getbbox()
                    assert box and min(box[:2])>0 and max(box[2:])<CELL,(r,d,move,f,box)
                    frames.append(a.tobytes())
                    sheet.paste(a,((f+d%2*8)*CELL,(clips[move]['row']+d)//2*CELL))
                assert len(set(frames))>=3,(r,move,d)
        sheet.save(OUT/(name+'.png'),optimize=True)
        print(name,len(DIRS)*sum(map(len,DUR.values())),'frames',flush=True)
    (OUT/'motion.json').write_text(json.dumps(info,indent=2),encoding='utf8')

if __name__=='__main__':bake()




