"""30-s-Testsequenz „Du besitzt nichts" (Cold Open) – Behind the Systems Designsystem.
Deterministisch, framebasiert. Filmfenster v2, ästhetischer: A = Kreis/Duotone/museal, B = Video im Pinselstrich. Ausgabe: ../output/test_filmfenster_v2.mp4"""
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
CLIP=sys.argv[1]; DUR=20.0
def read_clip(a,b):
    p=subprocess.run(['ffmpeg','-loglevel','error','-ss',str(a),'-to',str(b),'-i',CLIP,'-vf','fps=25','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    return np.frombuffer(p,np.uint8).reshape(-1,360,480,3)
CA=read_clip(12.8,17.8); CB=read_clip(29.0,35.0)
DARK=np.array([0.11,0.10,0.095],np.float32); LIGHT=np.array([0.95,0.93,0.88],np.float32)
def duotone(rgb):
    l=(rgb.astype(np.float32)/255)@np.array([0.3,0.59,0.11],np.float32)
    l=np.clip((l-0.06)/0.85,0,1); l=l*l*(3-2*l)*0.85+l*0.15      # weiche S-Kurve
    return DARK+(LIGHT-DARK)*l[...,None]
def vframe(C,t,w,h,seed,yo=0.5):
    fr=C[min(int(max(t,0)*25),len(C)-1)]
    v=duotone(fr); sh,sw=v.shape[:2]; ar=w/h
    if sw/sh>ar: cw=int(sh*ar); v=v[:,(sw-cw)//2:(sw+cw)//2]
    else: ch=int(sw/ar); y0=int((sh-ch)*yo); v=v[y0:y0+ch]
    v=cv2.resize(v,(w,h),interpolation=cv2.INTER_CUBIC)
    v+=np.random.default_rng(seed).normal(0,0.03,(h,w,1)).astype(np.float32)
    return np.clip(v,0,1)
def layer(v,alpha): return np.dstack([v*alpha[...,None],alpha]).astype(np.float32)
CAP=lambda s: T(s,20,(0.35,0.33,0.30),500,SAN,track=6)
capA=CAP('WERBEFILM  ·  1960ER'); capB=CAP('DAS VERSPRECHEN: EIN EIGENES ZUHAUSE')
# --- A: Kreisfenster, Figur ragt davor ---
R=330; ACX,ACY=1230,520
yy,xx=np.mgrid[0:2*R,0:2*R]; DIST=np.hypot(xx-R+0.5,yy-R+0.5)
def ring(F,cx,cy,r,p,col=RED,th=3):
    if p<=0: return
    M=np.zeros((H,W),np.uint8); cv2.ellipse(M,(int(cx*8),int(cy*8)),(int(r*8),int(r*8)),-90,0,360*p,255,th,cv2.LINE_AA,3)
    a=(M.astype(np.float32)/255)[...,None]; F[:]=F*(1-a)+col*a
def sceneA(t):
    F=canvas()
    rr=R*eo(prog(t,0.2,1.6))   # Kreis öffnet sich wie eine Blende
    if rr>2:
        al=np.clip(rr-DIST,0,1).astype(np.float32)
        v=vframe(CA,t-0.2,2*R,2*R,int(t*25)) if t<7.2 else vframe(CA,7.0,2*R,2*R,175)
        if t>=7.2: v=v*(1-0.0)
        L=layer(v,al); place(F,L,ACX,ACY,1.0+0.02*t/10)
        # rote Farbe läuft am Ende von oben in den Kreis
        pr=0.52*eio(prog(t,7.2,8.8))
        if pr>0:
            red=np.ones((2*R,2*R,3),np.float32)*RED
            m=wipe(np.dstack([red,np.ones((2*R,2*R),np.float32)]),pr,soft=0.18,jit=0.06,vertical=True)
            m[...,:4]*=al[...,None]; place(F,m,ACX,ACY,1.0+0.02*t/10)
    ring(F,ACX,ACY,R+18,eio(prog(t,1.4,2.6)),BLACK,2)
    asset(F,'gelehrter',430,650,1320,1.0)     # Figur vor dem Fenster (Ebenen)
    placeTL(F,capA,ACX+R+18-capA.shape[1],ACY+R+52,eo(prog(t,2.2,3.0)))
    return zoom(F,1+0.025*t/10,900,540)
# --- B: Video erscheint im Pinselstrich ---
SW,SH_=1500,520
BM=cv2.resize(BR['strich_lang'][...,3],(SW,SH_),interpolation=cv2.INTER_AREA)
BM=np.clip(cv2.GaussianBlur(BM,(0,0),1.2)*1.25,0,1)
def sceneB(t):
    F=canvas()
    p=eio(prog(t,0.1,1.5))
    v=vframe(CB,t,SW,SH_,int(t*25)+999,0.15)
    L=layer(v,BM); L=wipe(L,p,soft=0.08,jit=0.03)
    place(F,L,830,470,1.0+0.02*t/10,1.0,-3)
    asset(F,'grundherr',1700,640,1080,eo(prog(t,0.8,2.0)))
    placeTL(F,capB,150,800,eo(prog(t,2.4,3.2)))
    # ein einziger roter Akzent: feine Unterstreichung des Worts "EIGENES"
    x0=150+CAP('DAS VERSPRECHEN: EIN ').shape[1]-4; w=CAP('EIGENES').shape[1]+8
    stroke_over(F,'unterstrich',x0,842,x0+w,840,22,eio(prog(t,4.0,4.6)))
    return zoom(F,1+0.025*t/10,830,500)
def frame(t):
    if t<9.6: F=sceneA(t)
    elif t<10.4:
        p=prog(t,9.6,10.4); F=sceneA(t)*(1-eio(min(1,p*2)))+canvas()*eio(min(1,p*2)) if p<0.5 else canvas()*(1-eio((p-0.5)*2))+sceneB(t-10.0)*eio((p-0.5)*2)
    else: F=sceneB(t-10.0)
    if t<0.5: F=F*prog(t,0,0.5)+canvas()*(1-prog(t,0,0.5))
    if t>DUR-0.8: F=F*(1-prog(t,DUR-0.8,DUR))
    return F
# ---------- Audio ----------
SR=44100
def grab(a,b):
    r=subprocess.run(['ffmpeg','-loglevel','error','-ss',str(a),'-to',str(b),'-i',CLIP,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.int16).astype(np.float32)/32768
aud=np.zeros(int(DUR*SR))
def put(x,at,dur,g):
    x=x[:int(dur*SR)].copy()*g; f=int(0.6*SR); x[:f]*=np.linspace(0,1,f); x[-f:]*=np.linspace(1,0,f)
    i=int(at*SR); aud[i:i+len(x)]+=x[:len(aud)-i]
put(grab(12.8,17.8),0.3,7.0,0.4); put(grab(29.0,35.0),10.2,9.0,0.4)
tt=np.arange(len(aud))/SR
aud+=(np.sin(2*np.pi*55*tt)*0.5+np.sin(2*np.pi*82.4*tt)*0.3)*0.035*np.clip(np.minimum(tt/2,(DUR-tt)/1.5),0,1)
wav=os.path.join(OUT,'test_filmfenster_v2.wav')
with wave.open(wav,'wb') as wv:
    wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((np.clip(aud,-1,1)*32000).astype(np.int16).tobytes())
only=[float(x) for x in sys.argv[2:]]
if only:
    for t in only: cv2.imwrite(os.path.join(OUT,f'ff2_{t:05.1f}.jpg'),(np.clip(frame(t),0,1)[...,::-1]*255).astype(np.uint8))
    sys.exit()
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',wav,
    '-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest',os.path.join(OUT,'test_filmfenster_v2.mp4')],stdin=subprocess.PIPE)
g=np.random.default_rng(11)
for fi in range(int(DUR*FPS)):
    F=frame(fi/FPS); F=F+g.normal(0,0.010,(H,W,1)).astype(np.float32)
    ff.stdin.write((np.clip(F,0,1)[...,::-1]*255).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait()
