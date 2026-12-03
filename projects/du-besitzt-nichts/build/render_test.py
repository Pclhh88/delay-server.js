"""30-s-Testsequenz „Du besitzt nichts" (Cold Open) – Behind the Systems Designsystem.
Deterministisch, framebasiert. Ausgabe: ../output/test_cold_open.mp4"""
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
    x0=int(max(0,math.floor(c[:,0].min()))); x1=int(min(W,math.ceil(c[:,0].max()))); y0=int(max(0,math.floor(c[:,1].min()))); y1=int(min(H,math.ceil(c[:,1].max())))
    if x1<=x0 or y1<=y0: return
    M2=M.copy(); M2[0,2]-=x0; M2[1,2]-=y0
    wp=cv2.warpAffine(src,M2,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0))
    a=wp[...,3:4]*op; F[y0:y1,x0:x1]=F[y0:y1,x0:x1]*(1-a)+wp[...,:3]*op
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
# ---------- texts (cached) ----------
TX=dict(
 juli=T('JULI 2009',26,BLACK,600,SAN,track=6), date=HW('17.07.2009',150),
 s1a=T('Amazon löscht gekaufte',50), s1b=T('E-Books – aus der Ferne.',50),
 s1c=T('Ausgerechnet:',50), s1d=T('„1984".',50,BLACK,700),
 gek=T('Gekauft.',170,BLACK,600), gel=HW('geliehen?',150),
 s2a=T('Die Kopien waren ohne Rechte verkauft worden.',30,BLACK,400,SAN), s2b=T('Amazon erstattete das Geld – die Bücher blieben weg.',30,BLACK,400,SAN),
 d1=T('Das ist kein Einzelfall.',78,(0.97,0.96,0.94)), d2=T('Es ist ein System.',78,(0.97,0.96,0.94)), d3=T('Und es ist tausend Jahre alt.',78,(0.97,0.96,0.94)),
 mitt=T('MITTELALTER · GRUNDHERRSCHAFT',26,BLACK,600,SAN,track=6), heute=T('HEUTE · ABONNEMENT',26,BLACK,600,SAN,track=6),
 zehnt=T('Der Zehnt.',110,BLACK,600), zinfo=T('Abgabe an Kirche oder Grundherrn –',28,BLACK,400,SAN), zinfo2=T('rund ein Zehntel, regional verschieden.',28,BLACK,400,SAN),
 frac=HW('1/10',170), abo=HW('9,99 € / Monat',140),
 title=T('Du besitzt nichts.',150,(0.97,0.96,0.94),600), brand=T('BEHIND THE SYSTEMS',24,(0.78,0.72,0.62),600,SAN,track=10),
)
def tx(F,k,x,y,t,a,dur=0.6,dy=14,op=1.0):
    p=eo(prog(t,a,a+dur)); placeTL(F,TX[k],x,y+dy*(1-p),p*op)
def hw(F,k,x,y,t,a,dur=0.9,op=1.0):
    p=prog(t,a,a+dur)
    if p>0: placeTL(F,wipe(TX[k],p,soft=0.06,jit=0.02),x,y,op)
# ---------- scenes ----------
def scene1(t):
    F=canvas(); s=eo(prog(t,0,1.2)); push=1+0.035*t/8
    h=1230*push; cx=520-12*t/8; cy=650+40*(1-s)
    asset(F,'gelehrter',cx,cy,h,s)
    # Buch-Position aus Quellkoordinaten (Buch ca. x 590..1300, y 590..1010 von 1312x1199 – nach Freistellung leicht verschoben)
    g=AS['gelehrter']; sc=h/g.shape[0]
    def map_(px,py): return cx+(px-g.shape[1]/2)*sc, cy+(py-g.shape[0]/2)*sc
    ax,ay=map_(600,900); bx,by=map_(1290,640)
    stroke_over(F,'strich_lang',ax-20,ay+10,bx+30,by-10,150,eio(prog(t,4.6,5.3)))
    tx(F,'juli',1282,290,t,0.8); hw(F,'date',1272,335,t,1.3,1.1)
    tx(F,'s1a',1282,560,t,2.8); tx(F,'s1b',1282,632,t,3.0)
    tx(F,'s1c',1282,760,t,5.8)
    x1984=1282+TX['s1c'].shape[1]+18; tx(F,'s1d',x1984,760,t,6.1)
    p=eio(prog(t,6.6,7.1))
    if p>0: stroke_over(F,'unterstrich',x1984-6,838,x1984+TX['s1d'].shape[1]+10,846,46,p)
    return F
def scene2(t):  # t lokal ab 0
    F=canvas(); s=eo(prog(t,0.2,1.2))
    asset(F,'ereader',1360+20*(1-s),560,800*(1+0.02*t/6),1.0)
    placeTL(F,TX['gek'],180,330)
    w=TX['gek'].shape[1]
    stroke_over(F,'strich_lang',165,330+TX['gek'].shape[0]*0.55,180+w+25,330+TX['gek'].shape[0]*0.5,64,eio(prog(t,1.3,1.8)))
    hw(F,'gel',200,560,t,2.0,1.0)
    tx(F,'s2a',196,800,t,3.0); tx(F,'s2b',196,846,t,3.2)
    return F
def scene3(t):
    F=canvas(BLACK,paper=False)
    tx(F,'d1',180,330,t,0.3,0.8); tx(F,'d2',180,470,t,1.4,0.8); tx(F,'d3',180,610,t,2.2,0.8)
    x=180+T('Und es ist ',78).shape[1]-8
    p=eio(prog(t,2.9,3.4))
    if p>0: stroke_over(F,'unterstrich',x,725,180+TX['d3'].shape[1]+10,720,50,p)
    return F
def scene4(t):  # t lokal ab 0 (globale 17.0)
    F=canvas()
    out=eio(prog(t,6.4,7.0))
    lab_mitt=1-prog(t,7.8,8.2); tx(F,'mitt',120,110,t,0.6,op=lab_mitt)
    if t>7.8: tx(F,'heute',120,110,t,7.9)
    # Grundherr rechts angeschnitten
    sl=eo(prog(t,0.4,1.4)); asset(F,'grundherr',1600+60*(1-sl)+300*out,610,1040,sl*(1-out))
    # Bauer läuft von links (Stop-Motion: Position in 12-fps-Schritten)
    tq=math.floor(t*12)/12; pw=eio(prog(tq,0.6,3.6)); bx=-320+1180*pw - 900*out
    bob=abs(math.sin(tq*5.2))*10*(1 if 0.6<t<3.6 else 0)
    bh=760; by=1010-bh/2-bob
    b=AS['bauer']; bsc=bh/b.shape[0]
    sack_cx=bx+(430-b.shape[1]/2)*bsc; sack_cy=by+(210-b.shape[0]/2)*bsc
    # Kornsack übernimmt am Kreismittelpunkt
    CX,CY=820,560
    if t<6.4: asset(F,'bauer',bx,by,bh,1.0)
    else:
        asset(F,'bauer',bx,by,bh,1-out)
    # Text
    tx(F,'zehnt',120,170,t,3.8,op=1-out); tx(F,'zinfo',124,320,t,4.2,op=1-out); tx(F,'zinfo2',124,360,t,4.3,op=1-out)
    # Kreis um den Sack (folgt ihm bis zur Übergabe), danach Bildmitte
    fx,fy=(sack_cx,sack_cy) if t<6.4 else (sack_cx+(CX-sack_cx)*out, sack_cy+(CY-sack_cy)*out)
    if t>=6.4:
        ks=eo(prog(t,6.4,7.0)); 
        if t<8.0: asset(F,'kornsack',CX,CY+10,330,ks)
        else: asset(F,'smartphone',CX,CY,380,1.0)
    pc=eio(prog(t,4.6,5.4))
    if pc>0:
        k=sweep(BR['kreis'],pc); place(F,k,fx,fy,(330 if t<6.4 else 330+150*out)/BR['kreis'].shape[0])
    hw(F,'frac',fx+300-110*out,fy-200,t,5.4,0.8, op=1.0)
    p=eio(prog(t,8.2,8.6))
    if p>0: stroke_over(F,'strich_kurz',fx+175,fy-110,fx+190+TX['frac'].shape[1]+20,fy-125,70,p)
    hw(F,'abo',CX+250,CY+60,t,8.7,1.1)
    return F
def scene5(t):
    F=canvas(BLACK,paper=False)
    s=eo(prog(t,0.15,1.0)); tw=TX['title'].shape[1]
    placeTL(F,TX['title'],(W-tw)/2,400+12*(1-s),s)
    p=eio(prog(t,1.0,1.6))
    if p>0:
        x0=(W-tw)/2+T('Du besitzt ',150,w=600).shape[1]-10
        stroke_over(F,'unterstrich',x0,600,(W+tw)/2+10,594,60,p)
    tx(F,'brand',(W-TX['brand'].shape[1])/2,760,t,1.6,0.8)
    return F
# ---------- timeline ----------
def frame(t):
    if t<7.3: F=scene1(t)
    elif t<8.4:  # Paint Wipe: roter vertikaler Strich zieht neue Szene herein
        p=eio(prog(t,7.3,8.4)); lead=-500+(W+1000)*p
        A=scene1(t); Bn=scene2(t-7.3)
        x=np.arange(W)[None,:]; r=JIT[:H][:,None]*40
        m=np.clip((lead-180+r-x)/30,0,1)[...,None].astype(np.float32); F=A*(1-m)+Bn*m
        b=BR['strich_lang']; img=cv2.resize(b,(1500,620)); place(F,img,lead,H/2,1.0,1.0,90)
    elif t<13.6: F=scene2(t-7.3)
    elif t<17.0: F=scene3(t-13.6)
    elif t<17.9:  # Ink Reveal: Farbspritzer wächst als Maske
        p=eio(prog(t,17.0,17.9)); A=scene3(t-13.6); Bn=scene4(t-17.0)
        sp=BR['spritzer'][...,3]; s=0.3+9*p; M=np.zeros((H,W),np.float32)
        h,w=sp.shape; Mx=cv2.getRotationMatrix2D((w/2,h/2),20*p,s); Mx[0,2]+=W/2-w/2; Mx[1,2]+=H/2-h/2
        M=cv2.warpAffine(sp,Mx,(W,H)); M=np.clip(M*1.6,0,1)[...,None]; F=A*(1-M)+Bn*M
    elif t<27.2: F=scene4(t-17.0)
    else: F=scene5(t-27.2)
    if t>DUR-0.5: F=F*(1-prog(t,DUR-0.5,DUR))+0*prog(t,DUR-0.5,DUR)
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
for at,d in [(1.3,1.1),(10.0-0.7+2.0,1.0),(22.4,0.8),(25.7,1.1)]: add(scribble(d,int(at*10)),at)
for at in [4.6,6.6,9.3-0.0+0.0,16.5,21.6,25.2,28.2]: add(swish(0.5,int(at*7)),at,0.8)
add(swish(1.1,77),7.3,1.0); add(swish(0.9,78),17.0,0.7)
for at in [13.6,27.2]: add(thud(),at)
add(tick(),25.0,1.0)
aud=np.tanh(aud*1.4)*0.8
wav=os.path.join(OUT,'test_audio.wav')
with wave.open(wav,'wb') as wv:
    wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((aud*32000).astype(np.int16).tobytes())
# ---------- render ----------
import sys
only=[float(a) for a in sys.argv[1:]]
if only:
    for t in only: cv2.imwrite(os.path.join(OUT,f'probe_{t:05.1f}.jpg'),(np.clip(frame(t),0,1)[...,::-1]*255).astype(np.uint8))
    sys.exit()
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',wav,
    '-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest',os.path.join(OUT,'test_cold_open.mp4')],stdin=subprocess.PIPE)
g=np.random.default_rng(11)
for fi in range(int(DUR*FPS)):
    F=frame(fi/FPS); F=F+g.normal(0,0.012,(H,W,1)).astype(np.float32)
    ff.stdin.write((np.clip(F,0,1)[...,::-1]*255).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait()
