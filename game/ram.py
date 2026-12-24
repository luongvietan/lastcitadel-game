"""Eight-view pixel poses for the boar-headed siege cart."""
from math import cos, sin, pi
from PIL import Image, ImageDraw


def paint_ram(direction, motion, frame, machine='ram'):
    art = Image.new('RGBA', (96, 96))
    draw = ImageDraw.Draw(art)
    yaw = pi * direction / 4
    sy, cy = sin(yaw), cos(yaw)
    phase = pi * frame / 4
    rolling = motion in ('walk', 'run')
    recoil = [0, 2.6, 1.6, .3][frame] if motion == 'hit' else 0
    down = frame / 7 if motion == 'down' else 1 - frame / 5 if motion == 'rise' else 0
    bow = [-1, -2, -4, -6, 8, 5, 2, 0][frame] if motion in ('attack', 'skill') else 0
    bob = sin(phase * 2) * .66 if rolling else 0
    if motion == 'victory':
        bob = [0, 1, 2, 2, 2, 1, 0, 0][frame]
    planes = []

    def project(v):
        x, y, z = v
        y = y + bob - down * (y * .46 + x * .17)
        return (round(48 + x * cy + (z - recoil) * sy),
                round(75 - y * .8944 + ((z - recoil) * cy - x * sy) * .4472))

    def face(vs, fill, outline='#211722', detail=None):
        dep = sum(((z - recoil) * cy - x * sy) * .8944 + y * .4472 for x,y,z in vs) / len(vs)
        planes.append((dep, vs, fill, outline, detail))

    def block(x0, x1, y0, y1, z0, z1, palette, rivet=False):
        side, light, top = palette
        for where, quad in [
            (sy, [(x0,y0,z0),(x0,y1,z0),(x0,y1,z1),(x0,y0,z1)]),
            (-sy, [(x1,y0,z1),(x1,y1,z1),(x1,y1,z0),(x1,y0,z0)]),
            (-cy, [(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0)]),
            (cy, [(x0,y0,z1),(x0,y1,z1),(x1,y1,z1),(x1,y0,z1)])
        ]:
            if where > -.01:
                face(quad, side if quad[0][0]==quad[1][0]==quad[2][0] else light, detail='bolts' if rivet else None)
        face([(x0,y1,z0),(x0,y1,z1),(x1,y1,z1),(x1,y1,z0)], top)

    def railless_barge():
        # Hull, turntable and raised bombard are separate moving parts.
        salt=('#47606b','#303d50','#70848d')
        naval=('#416e6d','#264b57','#84b9a6')
        bronze=('#967342','#76503b','#d1ac5b')
        hull=[(-14,-17),(-18,-9),(-18,10),(-11,22),(11,22),(18,10),(18,-9),(14,-17)]
        for i,(x,z) in enumerate(hull):
            u,v=hull[(i+1)%len(hull)]
            face([(x*.77,2,z*.82),(x,13,z),(u,13,v),(u*.77,2,v*.82)],
                 naval[i%3],detail='bolts')
        face([(x,13,z) for x,z in hull],salt[2])
        block(-9,9,13,21,-9,9,naval,True)
        block(-6,6,20,31,-6,6,salt,True)
        lift=2+max(0,-bow)
        for k in range(4):
            z=-4+k*4+bow*.43
            h=26+(k+1)*lift*.35
            block(-3.4,3.4,h-2,h+3,z,z+4,bronze if k%2 else salt,True)
        tip=14+bow*.43
        tip_y=28+lift*1.4
        block(-3.8,3.8,tip_y-3,tip_y+3,tip,tip+3.5,naval)
        face([(-2.45,tip_y-1.6,tip+3.65),(2.45,tip_y-1.6,tip+3.65),
              (2.45,tip_y+1.6,tip+3.65),(-2.45,tip_y+1.6,tip+3.65)],'#1a2533')
        for x in [-14,14]:
            block(x-1.5,x+1.5,4,12,-13,13,bronze)
            for j in range(4):
                z=-10+j*6+((frame%2)*1.25 if rolling else 0)
                block(x-1.9,x+1.9,3,8,z,z+2.2,salt)
        block(-.7,.7,13,46,-14.6,-13.4,bronze)
        sway=sin(phase)*2
        face([(0,45,-14),(0,36,-14),(0,37+sway,-23),(0,46+sway,-23)],'#37a5a8')

    def ridge_launcher():
        # Lean rail bed, upright split limbs and independently moving bolt.
        alloy=('#596478','#454e64','#aab9c8')
        dark=('#4d434f','#302c3d','#80717b')
        copper=('#906348','#694a44','#d0a076')
        block(-11,11,7,12,-21,14,dark,True)
        for d in [-1,1]:
            x=d*10
            block(x-2,x+2,12,28,-9,-5,alloy,True)
            block(x-1.95,x+1.95,11,23,1,4,alloy,True)
            a=d*(17+max(0,-bow)*.41)
            face([(d*3,23,8),(a,34,-1),(a,44,-5),(d*9,36,4)],alloy[0],detail='bolts')
            face([(d*3,25,10),(a,35,0),(a,44,-4),(d*8,37,6)],alloy[2],detail='ridge')
            face([(a,43,-4),(0,28,-8+bow),(0,29,-8+bow),(a,44,-4)],'#ede2c0')
        block(-6,6,26,30,-13,15,copper,True)
        travel=bow*1.04+(sin(phase)*1.5 if motion=='idle' else 0)
        if frame!=4 or motion not in ('attack','skill'):
            block(-1.45,1.45,29,31,-13+travel,16+travel,alloy)
            face([(-3,31,13+travel),(3,31,13+travel),(0,31,21+travel)],alloy[2])
        for d in [-1,1]:
            x=d*12.5
            for z in [-13,8]:
                outer=[(x,7.2+7*cos(i*pi/8),z+7*sin(i*pi/8)) for i in range(16)]
                face(outer,'#666875',detail=('wheel',x,z,phase*2 if rolling else .35,7.2,5.4))

    def ram_body():
        cedar = ('#4e3632','#3f2a2d','#875943')
        brass = ('#ae7642','#724732','#e8aa58')
        steel = ('#50485f','#443c51','#8e8697')
        shell = ('#5d475a','#49384a','#a48190')
        block(-15,15,6,12,-18,14,cedar,True)
        for z in (-14,9):
            block(-16,16,11,14,z-1.6,z+1.6,steel,True)
        # Tiered iron roof with narrow vents and riveted braces.
        for x in (-12,12):
            for z in (-12,9):
                block(x-1.8,x+1.8,12,27,z-1.3,z+1.3,brass,True)
        block(-6,6,16,24,-13+bow,21+bow,cedar,True)
        block(-7,7,15.7,25.2,16+bow,20+bow,steel,True)
        block(-6.1,6.1,17,24,21+bow,26+bow,steel,True)
        block(-4.8,4.8,16,21,25+bow,29+bow,brass,True)
        for x in (-5.4,5.4):
            block(x-1.1,x+1.1,20,27,20+bow,25+bow,steel)
            block(x-1.16,x+1.16,21,23,24.2+bow,25.5+bow,('#b83e35','#d17646','#ffb057'))
            block(x-1,x+1,15,20,25+bow,28+bow,('#b0a798','#a39e84','#e8d1a7'))
        for s in (-1,1):
            for i in range(6):
                z=-18+i*5.6
                face([(0,37,z),(s*15.8,26,z),(s*15.8,26,z+5.6),(0,37,z+5.6)],
                     ('#604657','#705266','#865f6d')[i%3], '#392c40', 'ridge')
            for z in (-13,-2,9):
                block(s*12-1.45,s*12+1.45,24,27.5,z-2.2,z+2.2,shell,True)
        block(-2.2,2.2,37,39,-18,16,brass)
        for z in (-13,10):block(-2.7,2.7,37,40,z-1.9,z+1.9,steel,True)
        x=0
        zz=-13
        sway=round(3*sin(phase))
        block(-.5,.5,38,52,zz-.5,zz+.5,brass)
        face([(x,44,zz),(x,51,zz),(x+sway,51+sway,zz-11),(x+sway,46+sway,zz-9)], '#b7433e')

        for s in (-1,1):
            for z in (-11,11):
                x=s*15.8
                radius=8.5
                outer=[(x, 8.7+radius*cos(i*pi/8), z+radius*sin(i*pi/8)) for i in range(16)]
                face(outer,'#584139',detail=('wheel',x,z,phase*2 if rolling else .37,8.7,6.6))
    if machine=='barge':
        railless_barge()
    elif machine=='launcher':
        ridge_launcher()
    else:
        ram_body()
    # Paint the near side last so axle, wheel and ram head occlude the body correctly.
    for _, vs, fil, line, detail in sorted(planes,key=lambda p:p[0]):
        pts=list(map(project,vs))
        draw.polygon(pts,fill=fil,outline=line)
        if detail=='bolts':
            for x,y in pts[::2]:
                draw.rectangle((x,y,x+1,y+1),fill='#efbc71')
        elif detail=='ridge':
            draw.line(pts[:2],fill='#c9865f')
        elif isinstance(detail,tuple):
            _,x,z,spin,hub_y,r=detail
            hub=project((x,hub_y,z))
            for i in range(6):
                a=i*pi/3+spin
                tip=project((x,hub_y+r*cos(a),z+r*sin(a)))
                draw.line((hub,tip),fill='#b38356',width=2)
            draw.ellipse((hub[0]-2,hub[1]-2,hub[0]+2,hub[1]+2),fill='#c59a64',outline='#352631')
    return art
