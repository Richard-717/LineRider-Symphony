#!/usr/bin/env python3
"""A compact illustrated review of a measured duet. Uses Pillow and FFmpeg."""
from array import array
from bisect import bisect_left
from hashlib import sha256
import json
import math as m
from pathlib import Path
import random
import subprocess
import sys
import wave

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit('Video needs Python 3.9+, Pillow >= 9.2 and FFmpeg. The take and edit.html are still available.')

W,H,FPS=1280,720,40
S=2
INK='#09192d'
ICE='#fff6dc'
GOLD='#ffca76'
JADE='#72eed5'
COLORS=[GOLD,JADE]

def pt(x,y):
    return round(x*S),round(y*S)

def line(d,points,col,width=1):
    d.line([pt(*v) for v in points],fill=col,width=max(1,round(S*width)),joint='curve')

def disk(d,x,y,r,col):
    d.ellipse([pt(x-r,y-r),pt(x+r,y+r)],fill=col)

def poly(d,points,col):
    d.polygon([pt(*v) for v in points],fill=col)

def glow(canvas,x,y,r,color,energy):
    mask=Image.radial_gradient('L').point(lambda c:int(energy*(1-c/255)**3))
    side=round(2*S*r)
    canvas.paste(color,(*pt(x-r,y-r),*[a+side for a in pt(x-r,y-r)]),
                 mask.resize((side,side),Image.Resampling.BILINEAR))

def lettering(size,serif=False):
    for font in (['Georgia.ttf','DejaVuSerif.ttf','Times New Roman.ttf'] if serif else
                 ['Arial.ttf','DejaVuSans.ttf','LiberationSans-Regular.ttf']):
        try:
            return ImageFont.truetype(font,size*S)
        except OSError:
            pass
    try:
        return ImageFont.load_default(size=size*S)
    except TypeError:
        return ImageFont.load_default()

def sky():
    rng=random.Random(410)
    strip=Image.new('RGB',(1,S*H))
    bands=[(0,(6,18,40)),(116,(15,33,62)),(308,(26,67,95)),
           (499,(78,135,152)),(598,(226,173,140)),(720,(221,153,135))]
    for (ya,a),(yb,b) in zip(bands,bands[1:]):
        for y in range(ya*S,yb*S):
            w=(y/S-ya)/(yb-ya)
            strip.putpixel((0,y),tuple(round(u*(1-w)+v*w) for u,v in zip(a,b)))
    plate=strip.resize(pt(W,H))
    glow(plate,1048,414,286,'#ffda9a',64)
    glow(plate,1048,414,113,'#ffe0a2',80)
    d=ImageDraw.Draw(plate,'RGBA')
    for _ in range(270):
        x,y=rng.randrange(W),rng.randrange(116,482)
        size=.25+.93*rng.random()**3
        disk(d,x,y,size,(252,245,218,rng.randint(53,170)))
        if size>1.10:
            line(d,[(x,y-4),(x,y+4)],(255,241,201,120),.6)
            line(d,[(x-3,y),(x+3,y)],(255,241,201,105),.6)
    # A silent dial and the crescent. Both stay behind the moving rails.
    x,y=1048,414
    for r in (57,72):
        d.ellipse([pt(x-r,y-r),pt(x+r,y+r)],outline=(251,221,174,70),width=1)
    for n in range(60):
        a=n*m.pi/30
        line(d,[(x+r*m.cos(a),y+r*m.sin(a)) for r in (57,65 if n%5==0 else 59)],
             (250,217,171,122),.8)
    moon=plate.copy()
    mask=Image.new('L',plate.size)
    pen=ImageDraw.Draw(mask)
    disk(pen,x,y,39,255)
    disk(pen,x+17,y-8,36,0)
    moon.paste('#ffdfa1',(0,0,*plate.size),mask)
    return moon

def skyline(index):
    """A repeating pan layer. All lengths are in the coordinate system of the shot."""
    rng=random.Random(886+index)
    bottom=265
    base=[138,181,225][index]
    color=['#31506c','#203855','#0c233d'][index]
    accent=['#304e68','#152e49','#091d35'][index]
    layer=Image.new('RGBA',pt(W,bottom))
    d=ImageDraw.Draw(layer)
    if not index:
        # Two distant ridges.
        for j in (0,1):
            pts=[(x,92+j*23+22*m.sin(x*m.pi/320)+6*m.sin(x*m.pi/80)+
                  (rng.randint(-3,3) if x not in (0,W) else 0)) for x in range(0,W+1,8)]
            poly(d,[(0,bottom)]+pts+[(W,bottom)],(34,67,102,90+j*32))
    x=0
    while x<W:
        w=rng.randint(21,51)+index*8
        y=base+rng.randint(-20,18)
        roof=rng.randint(8,24)
        if rng.random()<.115:
            w=int(w*.68)
            y-=rng.randint(9,37)
            roof=rng.randint(27,59)
        mid=x+w/2
        poly(d,[(x,bottom),(x,y),(mid,y-roof),(x+w,y),(x+w,bottom)],color)
        poly(d,[(mid,y-roof),(x+w,y),(x+w,bottom),(mid,bottom)],accent)
        if roof>25:
            line(d,[(mid,y-roof+3),(mid,y-roof-11)],color,1.2)
            disk(d,mid,y-roof-11,1.3,'#f3bc78')
            disk(d,mid,y+10,5,accent)
            disk(d,mid,y+10,3.2,'#f2bd76')
            line(d,[(mid+2,y+10),(mid,y+10),(mid,y+8)],color,.9)
        elif w>32:
            d.rectangle([pt(x+w*.7,y-13),pt(x+w*.7+4,y)],fill=accent)
        for xx in range(x+6,x+w-4,8+index):
            for yy in range(y+6+(19 if roof>25 else 0),bottom,13+2*index):
                if rng.random()<.155:
                    d.rectangle((pt(xx,yy),pt(xx+1.5+index*.35,yy+3.4)),fill=rng.choice(['#d4a472','#deba80','#797b74'] if index else ['#9b9481','#7d8c8b']))
        x+=w-1
    return layer, H-bottom

def character(d,p,z,col,frame):
    """Anchor the deck, helmet, feet and mittens to separate simulated masses."""
    def vec(a,b):
        dx,dy=b[0]-a[0],b[1]-a[1]
        r=max(.01,m.hypot(dx,dy))
        return dx/r,dy/r
    def local(a,u,x,y):
        return a[0]+z*(u[0]*x-u[1]*y),a[1]+z*(u[1]*x+u[0]*y)
    def edge(a,b,width,paint):
        line(d,[a,b],INK,width+2.2)
        line(d,[a,b],paint,width)
        for q in [a,b]:
            disk(d,*q,width/2,paint)
    u=vec(p[0],p[3])
    board=lambda x,y:local(p[0],u,x,y)
    sled=[p[1],p[2],board(16.8,4.2),board(17.9,3),board(18,1.9)]
    line(d,sled,INK,z*1.56)
    line(d,sled,ICE,z*.83)
    for x in (2,12):
        edge(board(x,4.6),board(x,.2),z*.88,ICE)
    edge(p[0],board(14,.2),z*1.42,col)
    edge(p[4],p[8],z*2.0,INK)
    edge(p[8],board(12.6,4),z*1.25,col)
    line(d,[p[6],p[3]],ICE,.85)
    up=vec(p[4],p[5])
    unit=(-up[1],up[0])
    h=lambda x,y:local(p[5],unit,x,y)
    # A folded fabric tail, a two-tone winter parka and a dark goggle lens.
    wave=m.sin(frame*.29)*.75
    poly(d,[h(-1,-1),h(-8,wave),h(-16,-1+wave),h(-12,2),h(-15,3.5),
            h(-8,2+wave),h(-1,1)],col)
    edge(p[4],p[5],z*4.4,col)
    edge(p[5],p[6],z*1.9,col)
    disk(d,*p[6],z*1.35,INK)
    disk(d,*p[6],z*.95,ICE)
    disk(d,*h(.4,-3.8),z*3.64,INK)
    disk(d,*h(.4,-3.8),z*3.23,ICE)
    edge(h(.1,-3.9),h(2.95,-3.9),z*2.15,INK)
    disk(d,*h(2.3,-4.1),.51*z,col)
    edge(h(-2.3,-5.8),h(2.55,-5.8),z*1.2,col)
    disk(d,*h(-.75,-7.5),z*1.25,col)


def tape(meta,plan,audio):
    """One common pitch scale for simultaneous and repeated notes. No fake pitches for audio."""
    t0=plan['leadFrames']/FPS
    tail=plan['frames']/FPS
    density=len(meta['notes'])/tail
    length=min(tail,max(7.5,min(16,130/max(1,density))))
    width=996
    left=236
    notes=meta['notes']
    low=min((n['pitch'] for n in notes),default=0)
    high=max((n['pitch'] for n in notes),default=1)
    y=lambda n:63-(n-(high+low)*.5)*min(4,66/max(1,high-low))
    title=lettering(29,True)
    small=lettering(15)
    label=lettering(15)
    marking=lettering(14)
    demo=meta.get('name')=='归燕 · Swallows'
    name=meta.get('title') or ('Swallows' if demo else 'Duet')
    if not name.isascii() or demo:
        for candidate in ('Songti.ttc','STHeiti Light.ttc','NotoSerifCJK-Regular.ttc','msyh.ttc','Arial Unicode.ttf'):
            try:
                title=ImageFont.truetype(candidate,S*31)
                if demo:
                    name='归燕'
                break
            except OSError:
                continue
        else:
            if not name.isascii():
                name='Duet'
    if title.getlength(name)>S*164:
        if hasattr(title,'font_variant'):
            title=title.font_variant(size=int(max(16*S,title.size*163*S/title.getlength(name))))
            while title.size>16*S and title.getlength(name)>S*164:
                title=title.font_variant(size=title.size-1)
        if title.getlength(name)>S*164:
            while len(name)>1 and title.getlength(name+'...')>S*164:
                name=name[:-1]
            name+='...'
    sound=[]
    if not notes:
        with wave.open(str(audio),'rb') as wav:
            samples=array('h',wav.readframes(wav.getnframes()))
            if sys.byteorder=='big':
                samples.byteswap()
            stride=wav.getnchannels()*wav.getframerate()//80
            sound=[max(map(abs,samples[j:j+stride]))/32768 for j in range(0,len(samples),stride)]
    def bar(d,frame):
        sec=frame/FPS
        start=min(tail-length,max(0,sec-length*.36))
        x=lambda t:left+width*(t-start)/length
        px=x(sec)
        def clip(v):
            return min(left+width,max(left,v))
        d.text(pt(41,17),name,font=title,fill=ICE)
        if name=='归燕' and demo:
            d.text(pt(116,30),'Swallows',font=small,fill='#f7e3be')
        tempo=next((t for t in reversed(meta['tempo']) if t['t']<=max(0,sec-t0)+1e-7),None)
        meter=next((t for t in reversed(meta['meter']) if t['t']<=max(0,sec-t0)),None)
        caption='LINE RIDER'
        if tempo and meter and not meter.get('implicit'):
            caption=f"{meter['n']}/{meter['d']}    ·         = {tempo['bpm']:.1f}"
            xx=43+label.getlength(caption.split('·')[0]+'·    ')/S
            disk(d,xx,73,2.25,ICE)
            line(d,[(xx+1.7,73),(xx+1.7,61)],ICE,1.15)
        d.text(pt(43,60),caption,font=label,fill='#c3d1d8')
        d.text(pt(43,88),f'{int(sec//60):02d}:{int(sec)%60:02d}.{frame%FPS*25:03d}',
               font=small,fill=ICE)
        if notes:
            for pitch in range((low+11)//12*12,high+1,12):
                line(d,[(left,y(pitch)),(left+width,y(pitch))],(233,237,216,46),.7)
            for n in notes:
                a,b=max(0,n['t'])+t0,min(meta['duration'],n['end'])+t0
                if b<start or a>start+length:
                    continue
                onset=m.floor(a*FPS+0.5+1e-9)
                now=onset<=frame<max(m.floor(b*FPS+0.5+1e-9),onset+1)
                color=(255,239,204) if now else (208,227,235)
                yy=y(n['pitch'])
                line(d,[(clip(x(a)),yy),(clip(x(b)),yy)],(*color,255 if now else 157 if sec>=b else 94),
                     1.5+n['velocity']*.013)
                if left<=x(a)<=left+width:
                    if now:
                        disk(d,x(a),yy,8,(*color,50))
                    disk(d,x(a),yy,2.4+n['velocity']*.019,(*color,255 if now else 186 if sec>=a else 138))
        else:
            for j in range(0,width,3):
                i=int(80*(start+length*j/width))
                height=.7+34*min(1,sound[i]*2) if i<len(sound) else .7
                line(d,[(left+j,63-height),(left+j,63+height)],(177,219,233,174 if left+j<px else 92),1.7)
        line(d,[(left,112),(left+width,112)],(252,245,214,49),.8)
        for i,r in enumerate('AB'):
            d.text(pt(left-22,97+19*i),r,font=marking,fill=COLORS[i])
        for t in plan['targets']:
            xx=x(t['videoSeconds'])
            if xx<left or xx>left+width:
                continue
            i=t['rider']=='B'
            h=6.2+1.55*t['size']
            line(d,[(xx,112),(xx,112+(1 if i else -1)*h)],COLORS[i],2)
            yy=112+(1 if i else -1)*h
            if 0<=frame-t['frame']<10:
                disk(d,xx,yy,8,(*((110,234,213) if i else (249,194,116)),92))
            disk(d,xx,yy,2.65+.65*t['size'],COLORS[i])
        line(d,[(px,22),(px,125)],(255,250,229,165),1)
        poly(d,[(px-4,20),(px+4,20),(px,26)],ICE)
    return bar

def camera(frames):
    # Keep both performers in the same world. Smooth the baseline and constrain
    # the crop against both sleds on every frame, including the flight apex.
    lows=[min(p[5][1] for p in f)-11 for f in frames]
    highs=[max(p[1][1] for p in f)+4 for f in frames]
    centers=[(a+b)*.5 for a,b in zip(lows,highs)]
    safe_h=484
    scale=min(4.7,safe_h/max(b-a for a,b in zip(lows,highs)),
              876/max(1,max(abs(f[0][1][0]-f[1][1][0])+34 for f in frames)))
    shots=[]
    for k,fr in enumerate(frames):
        x=sum(p[1][0] for p in fr)*.5
        window=centers[max(0,k-54):k+55]
        y=min(lows[k]+safe_h/(2*scale),max(highs[k]-safe_h/(2*scale),sum(window)/len(window)))
        shots.append((x,y,scale))
    return shots

def read_take(folder):
    plan=json.loads((folder/'plan.json').read_bytes())
    def checked(name,key):
        raw=(folder/name).read_bytes()
        if sha256(raw).hexdigest()!=plan.get(key+'Sha256'):
            raise ValueError(f'{name} changed. Recompute the take before rendering.')
        return raw
    audio=folder/'soundtrack.wav'
    checked(audio.name,'soundtrack')
    checked('cues.csv','cues')
    track=json.loads(checked('track.json','track'))
    poses=json.loads(checked('poses.json','poses'))
    meta=json.loads(checked('music.json','music'))
    if (poses['trackSha256']!=plan['trackSha256'] or len(poses['frames'])!=plan['frames']
            or track['duration']!=plan['frames'] or plan['fps']!=FPS or len(track['riders'])!=2):
        raise ValueError('Track, plan and poses do not match')
    return plan,track,poses['frames'],meta,audio

def shots(folder):
    plan,track,frames,meta,audio=read_take(folder)
    strip=tape(meta,plan,audio)
    base=sky()
    layers=[skyline(i) for i in range(3)]
    rails=sorted((l for l in track['lines'] if l['type']!=2),key=lambda l:l['x1'])
    # For generated lanes the lines never reverse direction.
    lane_rails=[[l for l in rails if l['layer']==j] for j in range(2)]
    xs=[[l['x2'] for l in lane] for lane in lane_rails]
    cues={j:[e for e in plan['targets'] if e['rider']==r] for j,r in enumerate('AB')}
    views=camera(frames)
    def one(k):
        frame=base.copy()
        cx,cy,z=views[k]
        def pos(p):
            return 522+(p[0]-cx)*z,394+(p[1]-cy)*z
        for ix,(layer,y) in enumerate(layers):
            dx=int((cx*[.022,.055,.115][ix])*S)%layer.width
            frame.paste(layer,(-dx,y*S),layer)
            if dx:
                frame.paste(layer,(layer.width-dx,y*S),layer)
        d=ImageDraw.Draw(frame,'RGBA')
        strip(d,k)
        for j,col in enumerate(COLORS):
            tint=(255,195,101) if not j else (92,238,219)
            for l in lane_rails[j][bisect_left(xs[j],cx-540/z):]:
                a,b=pos((l['x1'],l['y1'])),pos((l['x2'],l['y2']))
                if a[0]>W+10:
                    break
                line(d,[a,b],(5,17,37,205),5)
                line(d,[a,b],ICE,2)
                if l['type']==1:
                    line(d,[(a[0],a[1]+3),(b[0],b[1]+3)],(*tint,185),1.45)
            for e in cues[j]:
                dt=k-e['frame']
                if -25<=dt<=15:
                    a=frames[e['frame']][j]
                    x,y=pos(((a[1][0]+a[2][0])*.5,max(a[1][1],a[2][1])))
                    if dt<0:
                        # The tiny tick marks the intended place of contact.
                        poly(d,[(x-3.8,y+6),(x,y+2),(x+3.8,y+6),(x,y+10)],col)
                    else:
                        strength=(1-dt/16)**2
                        glow(frame,x,y,57+dt,col,int(152*strength))
                        for idx in range(7):
                            u=(idx+1)*m.pi/8
                            r=7+dt*(2+1.3*m.sin(3.1*idx+2))
                            disk(d,x+m.cos(u)*r*1.5,y-m.sin(u)*r+dt*dt*.078,
                                 1.65*strength+.6,(*tint,int(235*strength)))
            # Trail positions come from previous frames in the current camera.
            for n in range(max(1,k-18),k+1):
                life=(18-k+n)/18
                a,b=(pos(frames[q][j][0]) for q in (n-1,n))
                line(d,[a,b],(*tint,round(60*life)),3+life*6)
                line(d,[a,b],(*tint,round(205*life)),.65+life*1.5)
            character(d,[pos(p) for p in frames[k][j]],z,col,k)
        # Let the last sound ring and fade only during the final half-second.
        left=len(frames)-k-1
        if left<20:
            alpha=min(1,left/19)
            frame=Image.blend(Image.new('RGB',frame.size,INK),frame,alpha*alpha*(3-2*alpha))
        return frame.resize((W,H),Image.Resampling.LANCZOS)
    return len(frames),audio,one

def render(folder,output):
    if output.exists():
        raise FileExistsError('Choose a fresh video filename')
    count,audio,one=shots(folder)
    cmd=['ffmpeg','-v','error','-nostdin','-n','-f','rawvideo','-pix_fmt','rgb24',
         '-s',f'{W}x{H}','-r',str(FPS),'-i','pipe:0','-i',str(audio),
         '-map','0:v:0','-map','1:a:0','-c:v','libx264','-crf','16','-preset','veryfast',
         '-threads','4','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(output)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for k in range(count):
            proc.stdin.write(one(k).tobytes())
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError('FFmpeg could not encode the preview')
    print(f'{output}  {count} frames  {count/FPS:.3f} seconds')

if __name__=='__main__':
    if not 2<=len(sys.argv)<=3:
        sys.exit('python3 render.py TAKE [NEW_VIDEO.mp4]')
    folder=Path(sys.argv[1]).resolve()
    render(folder,Path(sys.argv[2]).resolve() if len(sys.argv)==3 else folder/'preview.mp4')
