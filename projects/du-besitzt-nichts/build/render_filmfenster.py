"""30-s-Testsequenz „Du besitzt nichts" (Cold Open) – Behind the Systems Designsystem.
Deterministisch, framebasiert. Layout-Test Kunstfigur + kleines Filmfenster (Werbefilm 60er). Ausgabe: ../output/test_filmfenster.mp4"""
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

import glob, sys
CLIP=sys.argv[1]; DUR=15.0
def read_clip(a,b):
    p=subprocess.run(['ffmpeg','-loglevel','error','-ss',str(a),'-to',str(b),'-i',CLIP,'-vf','fps=25','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    return np.frombuffer(p,np.uint8).reshape(-1,360,480,3)
SHOTS=[read_clip(12.8,17.8),read_clip(29.0,35.0)]
VW,VH,BOR=780,585,22
def grade(rgb,gray=0.0):
    f=rgb.astype(np.float32)/255; l=f@np.array([0.3,0.59,0.11],np.float32)
    f=f*0.55+l[...,None]*0.45                       # entsättigen
    f=f*np.array([1.04,1.0,0.9])+0.03               # warm, leicht angehoben
    f=f*(1-gray)+l[...,None]*gray
    return np.clip(f,0,1)
yy,xx=np.mgrid[0:VH,0:VW]; VIG=(1-0.35*(((xx-VW/2)/(VW/2))**2+((yy-VH/2)/(VH/2))**2)/2)[...,None].astype(np.float32)
def clip_frame(ct,gray,seed):
    n=[len(x) for x in SHOTS]; i=int(ct*25)
    fr=SHOTS[0][min(i,n[0]-1)] if i<n[0] else SHOTS[1][min(i-n[0],n[1]-1)]
    v=cv2.resize(grade(fr,gray),(VW,VH),interpolation=cv2.INTER_CUBIC)*VIG
    v+=np.random.default_rng(seed).normal(0,0.035,(VH,VW,1)).astype(np.float32)
    out=np.ones((VH+2*BOR,VW+2*BOR,4),np.float32); out[BOR:BOR+VH,BOR:BOR+VW,:3]=np.clip(v,0,1)
    out[...,:3]*=np.array([0.98,0.97,0.94]); return out
DECADE=HW('1960er',110)
FREEZE=10.9; PLAY0=0.9
def frame(t):
    F=canvas()
    asset(F,'gelehrter',470,640,1300,1.0)
    k=pop(t,0.5)
    if k>0:
        ct=min(t,FREEZE)-PLAY0; ct=max(ct,0)
        gray=eio(prog(t,FREEZE,FREEZE+1.2))
        seed=int(min(t,FREEZE)*25)
        V=clip_frame(ct,gray,seed)
        weave=(math.sin(t*7.3)*0.8, math.cos(t*5.1)*0.8) if t<FREEZE else (0,0)
        cx,cy=1330+weave[0],570+weave[1]
        place(F,shadow_of(V,22,0.3),cx+10,cy+18,k,1.0,-2.0); place(F,V,cx,cy,k,1.0,-2.0)
        p=prog(t,2.0,2.9)
        if p>0: placeTL(F,wipe(DECADE,p,soft=0.06,jit=0.02),cx+VW/2-250,cy-VH/2-135)
        stroke_over(F,'strich_lang',cx-VW/2-40,cy+130,cx+VW/2+50,cy-110,230,eio(prog(t,FREEZE-0.35,FREEZE+0.25)))
    F=zoom(F,1+0.03*t/DUR,1100,540)
    if t>DUR-0.6: F=F*(1-prog(t,DUR-0.6,DUR))
    return F
# ---------- Audio: Originalton des Werbefilms + Pinsel ----------
SR=44100
a=subprocess.run(['ffmpeg','-loglevel','error','-ss','12.8','-to','17.8','-i',CLIP,'-ss','29.0','-to','35.0','-i',CLIP,
  '-filter_complex','[0:a][1:a]concat=n=2:v=0:a=1','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
orig=np.frombuffer(a,np.int16).astype(np.float32)/32768
aud=np.zeros(int(DUR*SR)); i0=int(PLAY0*SR); n=min(len(orig),int((FREEZE-PLAY0)*SR))
seg=orig[:n]*0.55; f=int(0.3*SR); seg[:f]*=np.linspace(0,1,f); seg[-int(0.05*SR):]*=np.linspace(1,0,int(0.05*SR))
aud[i0:i0+n]+=seg
def noise(n,seed): return np.random.default_rng(seed).normal(0,1,n)
def bandpass(x,lo,hi):
    X=np.fft.rfft(x); fr=np.fft.rfftfreq(len(x),1/SR); X[(fr<lo)|(fr>hi)]=0; return np.fft.irfft(X,len(x))
def add(x,at,g=1.0):
    i=int(at*SR); aud[i:i+len(x)]+=x[:len(aud)-i]*g
nn=int(0.5*SR); add(bandpass(noise(nn,1),600,6000)*np.sin(np.linspace(0,np.pi,nn))**1.5*0.5,FREEZE-0.35)
nn=int(0.9*SR); tt=np.arange(nn)/SR; add((np.sin(2*np.pi*(48+30*np.exp(-tt*12))*tt)*np.exp(-tt*5))*0.7,FREEZE)
nn=int(0.9*SR); tt=np.arange(nn)/SR; am=0.5+0.5*np.sign(np.sin(2*np.pi*7*tt)); add(bandpass(noise(nn,2),1500,7000)*am*0.15,2.0)
# Projektor-Rattern leise, solange der Film läuft
nn=int((FREEZE-PLAY0)*SR); tt=np.arange(nn)/SR; add(bandpass(noise(nn,5),200,2500)*(0.5+0.5*np.sign(np.sin(2*np.pi*24*tt)))*0.025,PLAY0)
wav=os.path.join(OUT,'test_filmfenster.wav')
with wave.open(wav,'wb') as wv:
    wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((np.clip(aud,-1,1)*32000).astype(np.int16).tobytes())
only=[float(x) for x in sys.argv[2:]]
if only:
    for t in only: cv2.imwrite(os.path.join(OUT,f'ffprobe_{t:05.1f}.jpg'),(np.clip(frame(t),0,1)[...,::-1]*255).astype(np.uint8))
    sys.exit()
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',wav,
    '-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest',os.path.join(OUT,'test_filmfenster.mp4')],stdin=subprocess.PIPE)
g=np.random.default_rng(11)
for fi in range(int(DUR*FPS)):
    F=frame(fi/FPS); F=F+g.normal(0,0.012,(H,W,1)).astype(np.float32)
    ff.stdin.write((np.clip(F,0,1)[...,::-1]*255).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait()
