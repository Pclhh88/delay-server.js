"""30-s-Testsequenz „Du besitzt nichts" (Cold Open) – Behind the Systems Designsystem.
Deterministisch, framebasiert. Kapitel 0–2 (0:00–2:05) auf die echte Stimme (voice/teil1.mp3). Ausgabe: ../output/kapitel_01.mp4"""
import numpy as np, cv2, os, math, subprocess, wave
from PIL import Image, ImageDraw, ImageFont
B=os.path.dirname(os.path.abspath(__file__)); P=os.path.join(B,'..','assets','prepared'); OUT=os.path.join(B,'..','output'); os.makedirs(OUT,exist_ok=True)
FONTS='/tmp/claude-0/fonts/'
W,H,FPS,DUR=1920,1080,30,30.0
CANVAS=np.array([250,250,248])/255; BLACK=np.array([23,23,23])/255; RED=np.array([197,27,21])/255
def clamp(x,a=0,b=1): return max(a,min(b,x))
def prog(t,a,b): return clamp((t-a)/(b-a))
def eo(x): return 1-(1-x)**3
def eio(x): return x*x*(3-2*x)
# ---------- assets ----------
def load(n):
    a=np.asarray(Image.open(os.path.join(P,n+'.png')).convert('RGBA')).astype(np.float32)/255
    a[...,:3]*=a[...,3:4]; return a
AS={n:load(n) for n in ['gelehrter','bauer','ereader','smartphone','grundherr','kornsack']}
BR={n:load('pinsel_'+n) for n in ['strich_lang','strich_kurz','kreis','pfeil','spritzer','unterstrich']}
def shadow_of(img,blur=28,op=0.22):
    a=cv2.GaussianBlur(img[...,3],(0,0),blur)*op; s=np.zeros_like(img); s[...,3]=a; return s
SH={n:shadow_of(v) for n,v in AS.items()}
# paint texture for handwriting
_t=BR['strich_lang']; _c=_t[60:200,200:1200]; TEX=np.clip(_c[...,:3]/np.maximum(_c[...,3:4],1e-3),0,1)
def text_img(s,font,size,color,var=None,hand=False,track=0):
    f=ImageFont.truetype(FONTS+font,size)
    if var:
        try: f.set_variation_by_axes(var)
        except Exception: pass
    pad=int(size*0.4); w=int(sum(f.getlength(c)+track for c in s))+2*pad; h=int(size*1.6)+pad
    m=Image.new('L',(w,h),0); d=ImageDraw.Draw(m); x=pad
    for c in s: d.text((x,pad*0.6),c,font=f,fill=255); x+=f.getlength(c)+track
    a=np.asarray(m).astype(np.float32)/255
    ys,xs=np.where(a>0.02); a=a[max(0,ys.min()-4):ys.max()+5,max(0,xs.min()-4):xs.max()+5]
    if hand:
        rgb=cv2.resize(TEX,(a.shape[1],a.shape[0]))
    else: rgb=np.ones(a.shape+(3,))*np.array(color)
    out=np.dstack([rgb*a[...,None],a]).astype(np.float32); return out
SER='BodoniModa.ttf'; SAN='Inter.ttf'; HAND='CaveatBrush-Regular.ttf'
def T(s,size,color=BLACK,w=500,font=SER,track=0):
    var=[w,min(72,max(11,size//3))] if font==SER else [14,w]
    return text_img(s,font,size,color,var,track=track)
def HW(s,size): return text_img(s,HAND,size,RED,hand=True)
# ---------- compositing ----------
def place(F,src,cx,cy,scale,op=1.0,rot=0.0):
    if op<=0.001: return
    h,w=src.shape[:2]; M=cv2.getRotationMatrix2D((w/2,h/2),rot,scale); M[0,2]+=cx-w/2; M[1,2]+=cy-h/2
    c=np.array([[0,0,1],[w,0,1],[0,h,1],[w,h,1]])@M.T
    x0=int(max(0,math.floor(c[:,0].min()))); x1=int(min(F.shape[1],math.ceil(c[:,0].max()))); y0=int(max(0,math.floor(c[:,1].min()))); y1=int(min(F.shape[0],math.ceil(c[:,1].max())))
    if x1<=x0 or y1<=y0: return
    M2=M.copy(); M2[0,2]-=x0; M2[1,2]-=y0
    wp=cv2.warpAffine(src,M2,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0))
    C=F.shape[2]; a=wp[...,3:4]*op; F[y0:y1,x0:x1]=F[y0:y1,x0:x1]*(1-a)+wp[...,:C]*op
def placeTL(F,src,x,y,op=1.0,scale=1.0): place(F,src,x+src.shape[1]*scale/2,y+src.shape[0]*scale/2,scale,op)
def asset(F,n,cx,cy,height,op=1.0,shadow=True,rot=0):
    s=height/AS[n].shape[0]
    if shadow: place(F,SH[n],cx+6,cy+16,s,op,rot)
    place(F,AS[n],cx,cy,s,op,rot)
_rng=np.random.default_rng(7); JIT=cv2.GaussianBlur(_rng.normal(0,1,(4000,1)).astype(np.float32),(0,0),25).ravel(); JIT/=np.abs(JIT).max()
def wipe(src,p,soft=0.10,jit=0.04,vertical=False):
    if p>=1: return src
    h,w=src.shape[:2]; L=h if vertical else w
    edge=p*(1+soft+jit)*L
    if vertical: pos=np.arange(h)[:,None]; r=JIT[:w][None,:]*jit*L
    else: pos=np.arange(w)[None,:]; r=JIT[:h][:,None]*jit*L
    m=np.clip((edge+r-pos)/(soft*L),0,1).astype(np.float32)[...,None]; return src*m
def sweep(src,p,start=-110):
    if p>=1: return src
    h,w=src.shape[:2]; y,x=np.mgrid[0:h,0:w]; ang=(np.degrees(np.arctan2(y-h/2,x-w/2))-start)%360
    m=np.clip((p*375-ang)/14,0,1).astype(np.float32)[...,None]; return src*m
def stroke_over(F,brush,x0,y0,x1,y1,thick,p,op=1.0):
    """Pinselstrich von (x0,y0) nach (x1,y1), Textur bleibt erhalten, Strich wird gezogen."""
    if p<=0: return
    b=BR[brush]; L=math.hypot(x1-x0,y1-y0); s=L/b.shape[1]; sy=thick/b.shape[0]
    img=cv2.resize(wipe(b,p),(max(2,int(b.shape[1]*s)),max(2,int(b.shape[0]*sy))),interpolation=cv2.INTER_AREA)
    place(F,img,(x0+x1)/2,(y0+y1)/2,1.0,op,-math.degrees(math.atan2(y1-y0,x1-x0)))
# paper texture
_r=np.random.default_rng(3); pap=cv2.GaussianBlur(_r.normal(0,1,(H,W)).astype(np.float32),(0,0),40)*0.006+cv2.GaussianBlur(_r.normal(0,1,(H,W)).astype(np.float32),(0,0),1.2)*0.006
def canvas(col=CANVAS,paper=True):
    F=np.ones((H,W,3),np.float32)*col
    if paper: F+=pap[...,None]
    return F

def hw(F,k,x,y,t,a,dur=0.9,op=1.0):
    p=prog(t,a,a+dur)
    if p>0: placeTL(F,wipe(TX[k],p,soft=0.06,jit=0.02),x,y,op)
def zoom(F,z,cx=W/2,cy=H/2):
    M=np.float32([[z,0,cx-z*cx],[0,z,cy-z*cy]]); return cv2.warpAffine(F,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def pop(t,a,d=0.25):  # "eingeklebt": kurzer Überschwinger statt weichem Einblenden
    p=prog(t,a,a+d); return 0 if p<=0 else 1+0.08*math.sin(p*math.pi)*(1-p)+0*p

import sys
DUR=125.6
VOICE=os.path.join(B,'..','voice','teil1.mp3')
TX=dict(date=HW('17.07.2009',120), notiz=HW('Notizen',110), geld=HW('150.000 $',120), frage=HW('?',300),
 lehen=HW('Lehen',170), leihen=HW('von „leihen“',100),
 b1984=text_img('1984',SER,120,BLACK,[600,11]), orw=T('GEORGE ORWELL',22,BLACK,500,SAN,track=5),
 lizenz=T('Lizenz · nicht übertragbar · an Konto gebunden',34,(0.3,0.28,0.26),400,SAN),
 title=T('Du besitzt nichts.',150,BLACK,500), brand=T('BEHIND THE SYSTEMS',22,(0.55,0.5,0.42),600,SAN,track=10))
WORDS=['benutzen','reparieren','verkaufen','vererben']
for w in WORDS: TX['w_'+w]=T(w,96,BLACK,500)
def hwt(F,k,x,y,t,a,dur=0.8,op=1.0):
    p=prog(t,a,a+dur)
    if p>0: placeTL(F,wipe(TX[k],p,soft=0.06,jit=0.02),x,y,op)
def txt(F,k,x,y,t,a,dur=0.6,op=1.0):
    p=eo(prog(t,a,a+dur)); placeTL(F,TX[k],x,y+12*(1-p),p*op)
# E-Reader-Bildschirm: Textzeilen / Titel / leer
SCX,SCY=445,490
LINES=np.zeros((560,440,4),np.float32)
_r=np.random.default_rng(5)
for i in range(16):
    y=20+i*33; w=int(440*(0.55+0.45*_r.random())) if i%6!=5 else int(440*0.4)
    LINES[y:y+9,0:w,:3]=0.42; LINES[y:y+9,0:w,3]=1
LINES[...,:3]*=LINES[...,3:4]
def ereader_layer(mode,p=0.0,lehen=0.0):
    E=AS['ereader'].copy()
    if mode=='text':
        L=LINES.copy()
        if p>0: L=L*(1-wipe(np.ones_like(L[...,:1]).repeat(4,-1),p,soft=0.15,jit=0.05))
        placeTL(E,L,SCX-220,SCY-290)
    elif mode=='title':
        k=eo(prog(p,0,1)); placeTL(E,TX['b1984'],SCX-TX['b1984'].shape[1]/2,SCY-90,k); placeTL(E,TX['orw'],SCX-TX['orw'].shape[1]/2,SCY+60,k)
    if lehen>0: placeTL(E,wipe(TX['lehen'],lehen,soft=0.06,jit=0.02),SCX-TX['lehen'].shape[1]/2,SCY-90)
    return E
G=AS['gelehrter']; GH=1300; GCX,GCY=560,620; GSC=GH/G.shape[0]
def gmap(px,py): return GCX+(px-G.shape[1]/2)*GSC, GCY+(py-G.shape[0]/2)*GSC
# ---------- Szene A: Cold Open 0–16.2 (Gelehrter) ----------
def sceneA(t):
    F=canvas(); asset(F,'gelehrter',GCX,GCY,GH,1.0)
    ax,ay=gmap(600,900); bx,by=gmap(1290,640); mx,my=gmap(920,700)
    stroke_over(F,'strich_lang',ax-40,ay+40,bx+40,by-20,260,eio(prog(t,2.9,3.4)))
    stroke_over(F,'strich_lang',ax+10,ay-80,bx+20,by-150,220,eio(prog(t,3.3,3.8)))
    k=pop(t,4.0)
    if k>0:
        E=ereader_layer('text',eio(prog(t,8.3,9.1)))
        place(F,shadow_of(E,18,0.25),mx+8,my+14,0.50*k,1.0,22); place(F,E,mx,my,0.50*k,1.0,22)
    hwt(F,'date',1320,380,t,0.6,1.3)
    return zoom(F,1+0.06*t/16,760,560)
# ---------- Szene B: E-Reader groß 16.2–51.6 ----------
def sceneB(t):  # lokal
    F=canvas(); T0=16.2
    s=1+0.05*t/35
    E=ereader_layer('title' if t>=27.0-T0 else 'blank', prog(t,27.0-T0,27.8-T0))
    place(F,shadow_of(E,24,0.22),1250+10,540+18,0.82*s); place(F,E,1250,540,0.82*s)
    # "Ausgerechnet." -> roter Kreis um 1984
    pc=eio(prog(t,30.3-T0,31.1-T0))
    if pc>0: place(F,sweep(BR['kreis'],pc),1250,540-70*0.82,300/BR['kreis'].shape[0])
    fo=1-prog(t,43.4-T0,44.0-T0)
    hwt(F,'notiz',260,380,t,34.3-T0,0.9,fo)
    p=eio(prog(t,36.2-T0,36.6-T0))
    if p>0: stroke_over(F,'strich_kurz',245,455,280+TX['notiz'].shape[1],442,45,p,fo)
    hwt(F,'geld',260,560,t,38.9-T0,0.9,fo)
    # Frage
    hwt(F,'frage',420,330,t,49.6-T0,0.6)
    return F
# ---------- Szene C: Vier Rechte 51.6–77.6 ----------
WT=[58.3,59.7,61.2,62.7]
def sceneC(t):  # global t
    F=canvas()
    for i,(w,a) in enumerate(zip(WORDS,WT)):
        dim=1-0.55*eio(prog(t,65.0+i*0.5,66.0+i*0.5))
        txt(F,'w_'+w,220,230+i*150,t,a,0.5,op=dim)
    gl=eo(prog(t,72.6,73.6)); asset(F,'grundherr',1600+80*(1-gl),620,1060,gl)
    return zoom(F,1+0.03*(t-51.6)/26,700,540)
# ---------- Titel 77.6–80.4 ----------
def sceneT(t):
    F=canvas(); tw=TX['title'].shape[1]; a=t-77.6
    placeTL(F,TX['title'],(W-tw)/2,420,eo(prog(a,0.1,0.8)))
    p=eio(prog(a,0.9,1.4))
    if p>0:
        x0=(W-tw)/2+T('Du besitzt ',150).shape[1]-10; stroke_over(F,'unterstrich',x0,612,(W+tw)/2+10,606,64,p)
    placeTL(F,TX['brand'],(W-TX['brand'].shape[1])/2,780,prog(a,1.2,1.9))
    return F
# ---------- Szene D: Lizenz 80.4–93.6 ----------
def sceneD(t):
    F=canvas(); s=1+0.04*(t-80.4)/13
    E=ereader_layer('blank')
    place(F,shadow_of(E,24,0.22),960+10,500+18,0.72*s); place(F,E,960,500,0.72*s)
    lw=TX['lizenz'].shape[1]; txt(F,'lizenz',960-lw/2,930,t,86.4,0.5)
    p=eio(prog(t,86.7,87.1))
    if p>0: stroke_over(F,'unterstrich',960-lw/2-6,982,960-lw/2+T('Lizenz',34,(0,0,0),400,SAN).shape[1]+8,980,26,p)
    return F
# ---------- Szene E: Mittelalter 93.6–114.6 ----------
def sceneE(t):  # lokal ab 93.6
    F=canvas()
    sl=eo(prog(t,0.3,1.3)); asset(F,'grundherr',1620+40*(1-sl),620,1060,1.0)
    tq=math.floor(t*12)/12; pw=eio(prog(tq,2.9,9.5)); bx=-330+1130*pw
    bob=abs(math.sin(tq*5.2))*10*(1 if 2.9<t<9.5 else 0); bh=780; by=1020-bh/2-bob
    asset(F,'bauer',bx,by,bh,1.0)
    hwt(F,'lehen',150,180,t,108.8-93.6,0.7); hwt(F,'leihen',190,380,t,109.7-93.6,0.8)
    return zoom(F,1+0.05*t/21,820,560)
# ---------- Szene F: zurück zum E-Reader 114.6–125.6 ----------
def sceneF(t):
    F=canvas(); a=t-114.6; s=1+0.04*a/11
    E=ereader_layer('blank',lehen=prog(a,0.3,1.2))
    place(F,shadow_of(E,24,0.22),1250+10,540+18,0.82*s); place(F,E,1250,540,0.82*s)
    return F
def mix(A,Bn,m): return A*(1-m)+Bn*m
def paintwipe(A,Bn,p,vertical_stroke=True):
    lead=-500+(W+1000)*p; x=np.arange(W)[None,:]; r=JIT[:H][:,None]*40
    m=np.clip((lead-180+r-x)/30,0,1)[...,None].astype(np.float32); F=mix(A,Bn,m)
    img=cv2.resize(BR['strich_lang'],(1500,620)); place(F,img,lead,H/2,1.0,1.0,90); return F
def inkreveal(A,Bn,p,cx,cy):
    sp=BR['spritzer'][...,3]; s=0.3+9*p; h,w=sp.shape
    Mx=cv2.getRotationMatrix2D((w/2,h/2),25*p,s); Mx[0,2]+=cx-w/2; Mx[1,2]+=cy-h/2
    M=np.clip(cv2.warpAffine(sp,Mx,(W,H))*1.6,0,1)[...,None]; return mix(A,Bn,M)
def frame(t):
    if t<15.6: F=sceneA(t)
    elif t<16.6: F=paintwipe(sceneA(t),sceneB(t-16.2),eio(prog(t,15.6,16.6)))
    elif t<51.2: F=sceneB(t-16.2)
    elif t<52.0: F=inkreveal(sceneB(t-16.2),sceneC(t),eio(prog(t,51.2,52.0)),1250,540)
    elif t<77.6: F=sceneC(t)
    elif t<80.4: F=sceneT(t)
    elif t<93.6: F=sceneD(t)
    elif t<94.5: F=inkreveal(sceneD(t),sceneE(t-93.6),eio(prog(t,93.6,94.5)),960,500)
    elif t<114.6: F=sceneE(t-93.6)
    elif t<115.3: F=paintwipe(sceneE(t-93.6),sceneF(t),eio(prog(t,114.6,115.3)))
    else: F=sceneF(t)
    if t>DUR-1.0: F=F*(1-prog(t,DUR-1.0,DUR))
    if t<0.4: F=F*prog(t,0,0.4)
    return F
# ---------- Audio: Stimme + leiser Klangteppich + Pinsel-Geräusche ----------
SR=44100
raw=subprocess.run(['ffmpeg','-loglevel','error','-i',VOICE,'-t',str(DUR),'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
voice=np.frombuffer(raw,np.int16).astype(np.float32)/32768
aud=np.zeros(int(DUR*SR)); aud[:len(voice)]+=voice[:len(aud)]
def noise(n,seed): return np.random.default_rng(seed).normal(0,1,n)
def bandpass(x,lo,hi):
    X=np.fft.rfft(x); fr=np.fft.rfftfreq(len(x),1/SR); X[(fr<lo)|(fr>hi)]=0; return np.fft.irfft(X,len(x))
def add(x,at,g=1.0):
    i=int(at*SR); aud[i:i+len(x)]+=x[:len(aud)-i]*g
def swish(d,seed): n=int(d*SR); return bandpass(noise(n,seed),600,6000)*np.sin(np.linspace(0,np.pi,n))**1.5*0.5
def scribble(d,seed):
    n=int(d*SR); tt=np.arange(n)/SR; am=0.5+0.5*np.sign(np.sin(2*np.pi*7*tt)); return bandpass(noise(n,seed),1500,7000)*am*0.12
for at in [2.9,3.3,8.3,30.3,36.2,86.7]: add(swish(0.45,int(at*10)),at,0.35)
for at in [15.6,51.2,93.6,114.6]: add(swish(0.9,int(at*7)),at,0.45)
for at,d in [(0.6,1.3),(34.3,0.9),(38.9,0.9),(108.8,0.7),(109.7,0.8)]: add(scribble(d,int(at*3)),at,0.6)
tt=np.arange(len(aud))/SR
aud+=(np.sin(2*np.pi*55*tt)*0.5+np.sin(2*np.pi*82.4*tt)*0.3)*(0.6+0.4*np.sin(2*np.pi*tt/11))*0.025*np.clip(np.minimum(tt/3,(DUR-tt)/2),0,1)
wav=os.path.join(OUT,'kapitel_01.wav')
with wave.open(wav,'wb') as wv:
    wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((np.clip(aud,-1,1)*32000).astype(np.int16).tobytes())
only=[float(x) for x in sys.argv[1:]]
if only:
    for t in only: cv2.imwrite(os.path.join(OUT,f'k1_{t:06.1f}.jpg'),(np.clip(frame(t),0,1)[...,::-1]*255).astype(np.uint8))
    sys.exit()
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',wav,
    '-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest',os.path.join(OUT,'kapitel_01.mp4')],stdin=subprocess.PIPE)
g=np.random.default_rng(11)
for fi in range(int(DUR*FPS)):
    F=frame(fi/FPS); F=F+g.normal(0,0.010,(H,W,1)).astype(np.float32)
    ff.stdin.write((np.clip(F,0,1)[...,::-1]*255).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait()
