"""Test: Rahmenbild F1 (Greenscreen) + Video + animierte rote Übermalung.
0–2,5 s ohne Rot (zum Vergleich), danach kommt die Übermalung.
Aufruf: python3 build/render_rahmen_test.py [clip.mp4]   (ohne Clip: Platzhalter aus Collage c2)
Ausgabe: ../output/test_rahmen_f1.mp4"""
import numpy as np, cv2, os, math, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
B=os.path.dirname(os.path.abspath(__file__)); A=os.path.join(B,'..','assets'); OUT=os.path.join(B,'..','output'); os.makedirs(OUT,exist_ok=True)
FONTS='/tmp/claude-0/fonts/'
W,H,FPS,DUR=1920,1080,30,9.0
RED=np.array([197,27,21])/255; INK=np.array([23,23,23])/255; PAPER=np.array([250,248,242])/255
def clamp(x,a=0,b=1): return max(a,min(b,x))
def prog(t,a,b): return clamp((t-a)/(b-a))
def eo(x): return 1-(1-x)**3
def eio(x): return x*x*(3-2*x)
def loadp(p):
    a=np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)/255; a[...,:3]*=a[...,3:4]; return a
BR={n:loadp(os.path.join(A,'prepared','pinsel_'+n+'.png')) for n in ['strich_lang','kreis','spritzer','unterstrich','pfeil']}
_c=BR['strich_lang'][60:200,200:1200]; TEX=np.clip(_c[...,:3]/np.maximum(_c[...,3:4],1e-3),0,1)

# ---------- Rahmenbild: Greenscreen-Maske, Weiß -> transparent ----------
src=np.asarray(Image.open(os.path.join(A,'rahmen','f1_dame_rahmen.png')).convert('RGB')).astype(np.float32)/255
r,g,b=src[...,0],src[...,1],src[...,2]
key=np.clip(((g-np.maximum(r,b))-0.25)/0.35,0,1)                     # 1 = grün (Video)
ys,xs=np.where(key>0.9); GX0,GX1,GY0,GY1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
spill=key>0.02; src[...,1]=np.where(spill,np.minimum(g,np.maximum(r,b)),g)  # Grünsaum entfernen
white=np.clip((src.min(-1)-0.90)/0.07,0,1)                            # 1 = weißer Hintergrund
fg_a=np.clip(1-key-white,0,1); fg_a[GY0:GY1,GX0:GX1]=np.minimum(fg_a[GY0:GY1,GX0:GX1],1-key[GY0:GY1,GX0:GX1])
S=0.97; IW,IH=int(src.shape[1]*S),int(src.shape[0]*S); OX,OY=(W-IW)//2,34
def rs(x): return cv2.resize(x,(IW,IH),interpolation=cv2.INTER_AREA)
FG=rs(np.dstack([src*fg_a[...,None],fg_a]).astype(np.float32)); VK=rs(key.astype(np.float32))
VX0,VX1,VY0,VY1=[int(v*S) for v in (GX0,GX1,GY0,GY1)]; VW,VH=VX1-VX0,VY1-VY0
SH=cv2.GaussianBlur(FG[...,3],(0,0),26)*0.20
def M(x,y): return OX+x*S, OY+y*S        # Quellbild-Koordinaten -> Leinwand

# ---------- Video-Quelle ----------
CL=[a for a in sys.argv[1:] if not a.replace('.','').isdigit()]; STILLS=[float(a) for a in sys.argv[1:] if a.replace('.','').isdigit()]
clip=CL[0] if CL else None
if clip:
    cap=cv2.VideoCapture(clip); vf=cap.get(cv2.CAP_PROP_FPS) or 30
    def vframe(t):
        cap.set(cv2.CAP_PROP_POS_MSEC,t*1000); ok,f=cap.read()
        return f[...,::-1].astype(np.float32)/255 if ok else np.zeros((VH,VW,3),np.float32)
else:
    still=np.asarray(Image.open(os.path.join(A,'collage','c2_autositz.png')).convert('RGB')).astype(np.float32)/255
    def vframe(t):  # Platzhalter: langsamer Kamerazug über die Collage
        h,w=still.shape[:2]; z=1.25+0.12*t/DUR; cw,ch=w/z,w/z*VH/VW
        cx=w/2+40*math.sin(t*0.3); cy=h*0.55-30*t/DUR
        x0,y0=int(clamp(cx-cw/2,0,w-cw)),int(clamp(cy-ch/2,0,h-ch)); return still[y0:y0+int(ch),x0:x0+int(cw)]
def cover(f):
    h,w=f.shape[:2]; s=max(VW/w,VH/h); f=cv2.resize(f,(int(w*s)+1,int(h*s)+1),interpolation=cv2.INTER_AREA)
    y=(f.shape[0]-VH)//2; x=(f.shape[1]-VW)//2; return f[y:y+VH,x:x+VW]
yy,xx=np.mgrid[0:VH,0:VW]; VIG=(1-0.45*(((xx-VW/2)/(VW/2))**2+((yy-VH/2)/(VH/2))**2)/2)[...,None].astype(np.float32)
def grade(f):
    """Video an die Gemälde-Welt angleichen: warmer Teil-Duoton, gedämpfte Farben, Vignette."""
    lum=(f@np.array([0.3,0.59,0.11]))[...,None]
    duo=INK+(np.array([0.96,0.90,0.78])-INK)*np.clip((lum-0.05)/0.9,0,1)**0.9
    return np.clip((0.55*duo+0.45*f)*VIG,0,1)

# ---------- Pinsel-Helfer ----------
_rng=np.random.default_rng(7); JIT=cv2.GaussianBlur(_rng.normal(0,1,(4000,1)).astype(np.float32),(0,0),25).ravel(); JIT/=np.abs(JIT).max()
def wipe(s,p,soft=0.10,jit=0.04):
    if p>=1: return s
    h,w=s.shape[:2]; edge=p*(1+soft+jit)*w; pos=np.arange(w)[None,:]; rr=JIT[:h][:,None]*jit*w
    return s*np.clip((edge+rr-pos)/(soft*w),0,1).astype(np.float32)[...,None]
def sweep(s,p,start=-110):
    if p>=1: return s
    h,w=s.shape[:2]; y,x=np.mgrid[0:h,0:w]; ang=(np.degrees(np.arctan2(y-h/2,x-w/2))-start)%360
    return s*np.clip((p*375-ang)/14,0,1).astype(np.float32)[...,None]
def place(F,s,cx,cy,scale,op=1.0,rot=0.0):
    if op<=0.001: return
    h,w=s.shape[:2]; Mx=cv2.getRotationMatrix2D((w/2,h/2),rot,scale); Mx[0,2]+=cx-w/2; Mx[1,2]+=cy-h/2
    c=np.array([[0,0,1],[w,0,1],[0,h,1],[w,h,1]])@Mx.T
    x0=int(max(0,math.floor(c[:,0].min()))); x1=int(min(F.shape[1],math.ceil(c[:,0].max()))); y0=int(max(0,math.floor(c[:,1].min()))); y1=int(min(F.shape[0],math.ceil(c[:,1].max())))
    if x1<=x0 or y1<=y0: return
    Mx[0,2]-=x0; Mx[1,2]-=y0
    wp=cv2.warpAffine(s,Mx,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR,borderValue=(0,0,0,0))
    a=wp[...,3:4]*op; F[y0:y1,x0:x1]=F[y0:y1,x0:x1]*(1-a)+wp[...,:3]*op
def stroke(F,n,x0,y0,x1,y1,thick,p,op=1.0):
    if p<=0: return
    b=BR[n]; L=math.hypot(x1-x0,y1-y0)
    img=cv2.resize(wipe(b,p),(max(2,int(L)),max(2,int(thick))),interpolation=cv2.INTER_AREA)
    place(F,img,(x0+x1)/2,(y0+y1)/2,1.0,op,-math.degrees(math.atan2(y1-y0,x1-x0)))
def hand(s,size):
    f=ImageFont.truetype(FONTS+'CaveatBrush-Regular.ttf',size); w=int(f.getlength(s))+size; h=int(size*1.6)
    m=Image.new('L',(w,h),0); ImageDraw.Draw(m).text((size//2,size//5),s,font=f,fill=255)
    a=np.asarray(m).astype(np.float32)/255; ys,xs=np.where(a>0.02); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
    return np.dstack([cv2.resize(TEX,(a.shape[1],a.shape[0]))*a[...,None],a]).astype(np.float32)
NOTE=hand('17 € im Monat',92)
def drip(F,x,y,length,width,p,seed):
    """Farbe läuft von der Rahmenkante herunter: wachsende Bahn mit Tropfenkopf."""
    if p<=0: return
    L=length*eo(p); rg=np.random.default_rng(seed)
    n=int(L)+1; wv=width*(0.75+0.25*np.sin(np.linspace(0,rg.uniform(2,5),n)+rg.uniform(0,6)))
    lay=np.zeros((int(length+width*3),int(width*4),4),np.float32); cx=lay.shape[1]/2
    for i in range(0,n,2): cv2.circle(lay,(int(cx+math.sin(i/37+seed)*2),int(width+i)),max(1,int(wv[i]/2)),(1,1,1,1),-1,cv2.LINE_AA)
    cv2.circle(lay,(int(cx),int(width+L)),int(width*0.8),(1,1,1,1),-1,cv2.LINE_AA)
    a=cv2.GaussianBlur(lay[...,3],(0,0),0.8); t=cv2.resize(TEX,(lay.shape[1],lay.shape[0]))
    place(F,np.dstack([t*a[...,None],a]).astype(np.float32),x,y+lay.shape[0]/2-width,1.0)

# ---------- Szene ----------
yP,xP=np.mgrid[0:H,0:W]; pap=(cv2.GaussianBlur(np.random.default_rng(3).normal(0,1,(H,W)).astype(np.float32),(0,0),40)*0.006)[...,None]
def frame(t):
    F=np.ones((H,W,3),np.float32)*PAPER+pap
    F[OY+14:OY+14+IH,OX+4:OX+4+IW]*=(1-SH[...,None])
    v=grade(cover(vframe(t)))                                           # Video ins Grün
    reg=F[OY+VY0:OY+VY1,OX+VX0:OX+VX1]; k=VK[VY0:VY1,VX0:VX1,None]; reg[:]=reg*(1-k)+v*k
    sub=F[OY:OY+IH,OX:OX+IW]; sub[:]=sub*(1-FG[...,3:4])+FG[...,:3]
    # --- rote Übermalung (ab 2,5 s) ---
    stroke(F,'strich_lang',*M(-40,250),*M(330,40),150,eo(prog(t,2.5,3.1)),0.92)     # Hieb über die Rahmenecke
    p=prog(t,3.6,4.3)
    if p>0: place(F,sweep(BR['kreis'],eo(p)),*M(560,560),0.62,0.95,-8)                # Kreis um den Sitz
    for i,(x,y,ln,wd,a) in enumerate([(40,215,330,18,3.15),(105,190,210,14,3.35),(185,150,140,12,3.5)]):
        drip(F,*M(x,y),ln*S,wd,prog(t,a,a+2.6),i+3)                                     # Farbe läuft vom Hieb / Rahmen herunter
    p=prog(t,5.6,6.6)
    if p>0: place(F,wipe(NOTE,p,0.06,0.02),*M(640,975),0.9)                          # Handnotiz unter dem Rahmen
    stroke(F,'unterstrich',*M(500,1025),*M(790,1020),34,eo(prog(t,6.5,7.0)),0.9)
    p=pop(t,3.15)
    if p: place(F,BR['spritzer'],*M(150,110),0.55*p,0.9,20)
    z=1+0.03*eio(prog(t,0,DUR)); Mz=np.float32([[z,0,W/2-z*W/2],[0,z,H*0.40-z*H*0.40]])
    F=cv2.warpAffine(F,Mz,(W,H),borderMode=cv2.BORDER_REFLECT)
    return F*prog(t,0,0.4)*(1-prog(t,DUR-0.5,DUR))
def pop(t,a,d=0.25):
    p=prog(t,a,a+d); return 0 if p<=0 else 1+0.08*math.sin(p*math.pi)*(1-p)

if __name__=='__main__':
    if STILLS:
        for tt in STILLS:
            cv2.imwrite(os.path.join(OUT,f'rahmen_{tt:04.1f}.jpg'),(np.clip(frame(tt),0,1)[...,::-1]*255).astype(np.uint8))
        sys.exit()
    out=os.path.join(OUT,'test_rahmen_f1.mp4')
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
        '-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
    gr=np.random.default_rng(11)
    for fi in range(int(DUR*FPS)):
        F=frame(fi/FPS)+gr.normal(0,0.010,(H,W,1)).astype(np.float32)
        ff.stdin.write((np.clip(F,0,1)[...,::-1]*255).astype(np.uint8).tobytes())
    ff.stdin.close(); ff.wait(); print(out)
