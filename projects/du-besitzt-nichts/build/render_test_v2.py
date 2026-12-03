"""30-s-Testsequenz „Du besitzt nichts" (Cold Open) – Behind the Systems Designsystem.
Deterministisch, framebasiert. v2: weniger Text, Bild + rote Farbe erzählen. Ausgabe: ../output/test_cold_open_v2.mp4"""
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

# ---------- Texte: nur noch Annotationen, keine Folien ----------
TX=dict(date=HW('17.07.2009',120), frac=HW('1/10',170), abo=HW('9,99 € / Monat',100),
 b1984=text_img('1984',SER,120,BLACK,[600,11]), orw=T('GEORGE ORWELL',22,BLACK,500,SAN,track=5),
 title=T('Du besitzt nichts.',150,BLACK,500), brand=T('BEHIND THE SYSTEMS',22,(0.55,0.5,0.42),600,SAN,track=10))
def hw(F,k,x,y,t,a,dur=0.9,op=1.0):
    p=prog(t,a,a+dur)
    if p>0: placeTL(F,wipe(TX[k],p,soft=0.06,jit=0.02),x,y,op)
def zoom(F,z,cx=W/2,cy=H/2):
    M=np.float32([[z,0,cx-z*cx],[0,z,cy-z*cy]]); return cv2.warpAffine(F,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def pop(t,a,d=0.25):  # "eingeklebt": kurzer Überschwinger statt weichem Einblenden
    p=prog(t,a,a+d); return 0 if p<=0 else 1+0.08*math.sin(p*math.pi)*(1-p)+0*p
# E-Reader mit Buchtitel auf dem Display (lokal)
def ereader_layer(strike_p):
    E=AS['ereader'].copy(); scx,scy=445,470
    placeTL(E,TX['b1984'],scx-TX['b1984'].shape[1]/2,scy-80)
    placeTL(E,TX['orw'],scx-TX['orw'].shape[1]/2,scy+70)
    if strike_p>0:
        b=BR['strich_lang']; img=cv2.resize(wipe(b,strike_p),(560,150)); place(E,img,scx,scy-10,1.0,1.0,8)
        img=cv2.resize(wipe(b,clamp(strike_p*1.6-0.6)),(540,120)); place(E,img,scx+10,scy+80,1.0,1.0,-6)
    return E
G=AS['gelehrter']; GH=1300; GCX,GCY=560,620; GSC=GH/G.shape[0]
def gmap(px,py): return GCX+(px-G.shape[1]/2)*GSC, GCY+(py-G.shape[0]/2)*GSC
def scene1(t):
    F=canvas(); asset(F,'gelehrter',GCX,GCY,GH,1.0)
    ax,ay=gmap(600,900); bx,by=gmap(1290,640); mx,my=gmap(920,700)
    # Farbe übermalt das Buch (zwei Züge)
    stroke_over(F,'strich_lang',ax-40,ay+40,bx+40,by-20,260,eio(prog(t,2.6,3.2)))
    stroke_over(F,'strich_lang',ax+10,ay-80,bx+20,by-150,220,eio(prog(t,3.15,3.7)))
    # E-Reader wird in die Hände "geklebt"
    k=pop(t,4.1)
    if k>0:
        E=ereader_layer(eio(prog(t,6.0,6.6)))
        place(F,shadow_of(E,18,0.25),mx+8,my+14,0.50*k,1.0,22); place(F,E,mx,my,0.50*k,1.0,22)
    hw(F,'date',1320,380,t,1.0,1.0)
    return zoom(F,1+0.05*t/8,700,560)
def scene2(t):  # Mittelalter, lokal ab 0
    F=canvas()
    sl=eo(prog(t,0.0,0.8)); out=0
    asset(F,'grundherr',1620+40*(1-sl),620,1060,1.0)
    tq=math.floor(t*12)/12; pw=eio(prog(tq,0.3,3.8)); bx=-330+1130*pw
    bob=abs(math.sin(tq*5.2))*10*(1 if 0.3<t<3.8 else 0); bh=780; by=1020-bh/2-bob
    b=AS['bauer']; bsc=bh/b.shape[0]
    asset(F,'bauer',bx,by,bh,1.0)
    fx=bx+(430-b.shape[1]/2)*bsc; fy=by+(210-b.shape[0]/2)*bsc
    pc=eio(prog(t,4.4,5.2))
    if pc>0: place(F,sweep(BR['kreis'],pc),fx,fy,340/BR['kreis'].shape[0])
    FW=TX['frac'].shape[1]; hw(F,'frac',fx-190-FW,fy-260,t,5.3,0.8)
    # Sack wird übermalt, Smartphone auf den Rücken geklebt
    pb=eio(prog(t,6.6,7.0))
    if pb>0:
        sp=BR['spritzer']; place(F,sp,fx+5,fy,(330/sp.shape[0])*(0.4+0.6*pb),1.0,15)
    k=pop(t,7.2)
    if k>0:
        sm=AS['smartphone']; s=250/sm.shape[0]*k; place(F,SH['smartphone'],fx+10,fy+12,s,1.0,-28); place(F,sm,fx,fy,s,1.0,-28)
    p=eio(prog(t,7.9,8.3))
    if p>0: stroke_over(F,'strich_kurz',fx-200-FW,fy-150,fx-180,fy-170,70,p)
    hw(F,'abo',fx-190-TX['abo'].shape[1],fy-30,t,8.5,1.1)
    return zoom(F,1+0.06*t/13,820,560)
def scene3(t):
    F=canvas(); tw=TX['title'].shape[1]
    placeTL(F,TX['title'],(W-tw)/2,420,eo(prog(t,0.3,1.3)))
    p=eio(prog(t,1.4,2.0))
    if p>0:
        x0=(W-tw)/2+T('Du besitzt ',150).shape[1]-10; stroke_over(F,'unterstrich',x0,612,(W+tw)/2+10,606,64,p)
    a=prog(t,2.4,3.2); placeTL(F,TX['brand'],(W-TX['brand'].shape[1])/2,780,a)
    return zoom(F,1+0.02*t/6)
T1,T2=7.6,8.6; T3,T4=21.6,22.7
def frame(t):
    if t<T1: F=scene1(t)
    elif t<T2:  # Ink Reveal aus dem Display heraus
        p=eio(prog(t,T1,T2)); A=scene1(t); Bn=scene2(t-T1)
        sp=BR['spritzer'][...,3]; s=0.3+9*p; h,w=sp.shape; cx,cy=gmap(920,700)
        Mx=cv2.getRotationMatrix2D((w/2,h/2),25*p,s); Mx[0,2]+=cx-w/2; Mx[1,2]+=cy-h/2
        M=np.clip(cv2.warpAffine(sp,Mx,(W,H))*1.6,0,1)[...,None]; F=A*(1-M)+Bn*M
    elif t<T3: F=scene2(t-T1)
    elif t<T4:  # Paint Wipe
        p=eio(prog(t,T3,T4)); lead=-500+(W+1000)*p; A=scene2(t-T1); Bn=scene3(t-T3)
        x=np.arange(W)[None,:]; r=JIT[:H][:,None]*40
        m=np.clip((lead-180+r-x)/30,0,1)[...,None].astype(np.float32); F=A*(1-m)+Bn*m
        img=cv2.resize(BR['strich_lang'],(1500,620)); place(F,img,lead,H/2,1.0,1.0,90)
    else: F=scene3(t-T3)
    if t>DUR-0.6: F=F*(1-prog(t,DUR-0.6,DUR))
    return F
# ---------- audio ----------
SR=44100
def noise(n,seed): return np.random.default_rng(seed).normal(0,1,n)
def bandpass(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
def swish(d=0.45,seed=1):
    n=int(d*SR); e=np.sin(np.linspace(0,np.pi,n))**1.5; return bandpass(noise(n,seed),600,6000)*e*0.5
def scribble(d=1.0,seed=2):
    n=int(d*SR); t=np.arange(n)/SR; am=0.5+0.5*np.sign(np.sin(2*np.pi*7*t+np.sin(2*np.pi*3*t)))
    e=np.minimum(1,np.minimum(t/0.05,(d-t)/0.1)); return bandpass(noise(n,seed),1500,7000)*am*e*0.18
def thud(d=0.9):
    n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*(48+30*np.exp(-t*12))*t)*np.exp(-t*5)+bandpass(noise(n,9),40,300)*np.exp(-t*20)*0.4)*0.8
def tick(d=0.12):
    n=int(d*SR); t=np.arange(n)/SR; return bandpass(noise(n,4),800,3000)*np.exp(-t*60)*0.5
aud=np.zeros(int(DUR*SR))
def add(x,at,g=1.0):
    i=int(at*SR); aud[i:i+len(x)]+=x[:len(aud)-i]*g
tt=np.arange(len(aud))/SR
pad=(np.sin(2*np.pi*55*tt)*0.5+np.sin(2*np.pi*82.4*tt)*0.3+np.sin(2*np.pi*110*tt)*0.15)*(0.5+0.5*np.sin(2*np.pi*tt/9))*0.05
pad*=np.clip(np.minimum(tt/2,(DUR-tt)/1.5),0,1); aud+=pad
for at,d in [(1.0,1.0),(T1+5.3,0.8),(T1+8.5,1.1)]: add(scribble(d,int(at*10)),at)
for at in [2.6,3.15,6.0,T1+4.4,T1+6.6,T1+7.9,T3+1.4]: add(swish(0.5,int(at*7)),at,0.8)
add(swish(1.1,77),T3,1.0); add(swish(0.9,78),T1,0.7)
for at in [4.1,T1+7.2]: add(thud(),at,0.6)
add(thud(),T4+0.3)

aud=np.tanh(aud*1.4)*0.8
wav=os.path.join(OUT,'test_audio_v2.wav')
with wave.open(wav,'wb') as wv:
    wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((aud*32000).astype(np.int16).tobytes())
# ---------- render ----------
import sys
only=[float(a) for a in sys.argv[1:]]
if only:
    for t in only: cv2.imwrite(os.path.join(OUT,f'v2probe_{t:05.1f}.jpg'),(np.clip(frame(t),0,1)[...,::-1]*255).astype(np.uint8))
    sys.exit()
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',wav,
    '-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest',os.path.join(OUT,'test_cold_open_v2.mp4')],stdin=subprocess.PIPE)
g=np.random.default_rng(11)
for fi in range(int(DUR*FPS)):
    F=frame(fi/FPS); F=F+g.normal(0,0.012,(H,W,1)).astype(np.float32)
    ff.stdin.write((np.clip(F,0,1)[...,::-1]*255).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait()
