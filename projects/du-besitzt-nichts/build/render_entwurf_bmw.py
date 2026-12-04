"""Erster Entwurf „Recht eins: Benutzen" (BMW-Sitzheizung), synchron zur Stimme teil1.mp3, 124,6–146,0 s.
Szene A: H2 (Adelsfrau mit Autoschlüssel). Szene B: F1 (Rahmen) mit Video im Grün (Platzhalter: Collage c2).
Aufruf: python3 build/render_entwurf_bmw.py [clip.mp4] [Standbild-Zeiten global …]   Ausgabe: ../output/entwurf_bmw.mp4"""
import os, sys, math, subprocess, wave
import numpy as np, cv2
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import render_rahmen_test as R
from render_rahmen_test import W,H,FPS,prog,eo,eio,place,stroke,sweep,wipe,drip,hand,BR,M,PAPER,pap,FG,VK,SH,OX,OY,IW,IH,VX0,VX1,VY0,VY1,grade,cover,vframe,FONTS,RED,INK
from PIL import ImageDraw, ImageFont
B=os.path.dirname(os.path.abspath(__file__)); A=os.path.join(B,'..','assets'); OUT=os.path.join(B,'..','output')
T0,T1=124.6,146.0; DUR=T1-T0
def pop(t,a,d=0.25):
    p=prog(t,a,a+d); return 0 if p<=0 else 1+0.08*math.sin(p*math.pi)*(1-p)
def bodoni(s,size,w=600):
    f=ImageFont.truetype(FONTS+'BodoniModa.ttf',size)
    try: f.set_variation_by_axes([w,11])
    except Exception: pass
    wd=int(f.getlength(s))+size; h=int(size*1.5); m=Image.new('L',(wd,h),0); ImageDraw.Draw(m).text((size//2,size//6),s,font=f,fill=255)
    a=np.asarray(m).astype(np.float32)/255; ys,xs=np.where(a>0.02); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
    return np.dstack([np.ones(a.shape+(3,))*INK*a[...,None],a]).astype(np.float32)

# ---------- Szene A: H2 ----------
h2=np.asarray(Image.open(os.path.join(A,'figuren','h2_autoschluessel.png')).convert('RGBA')).astype(np.float32)/255
h2[...,:3]*=h2[...,3:4]; HS=1000/h2.shape[0]; H2X,H2Y=650,80
H2I=cv2.resize(h2,(int(h2.shape[1]*HS),int(h2.shape[0]*HS)),interpolation=cv2.INTER_AREA)
H2SH=cv2.GaussianBlur(H2I[...,3],(0,0),24)*0.18
h2b=np.asarray(Image.open(os.path.join(A,'figuren','h2b_autoschluessel_muenzschlitz.png')).convert('RGBA')).astype(np.float32)/255
h2b[...,:3]*=h2b[...,3:4]; H2BI=cv2.resize(h2b,(H2I.shape[1],H2I.shape[0]),interpolation=cv2.INTER_AREA)
_ba=BR['strich_lang'][...,3]; BRM=np.dstack([_ba,_ba,_ba,_ba]).astype(np.float32)       # Pinselstrich als Maske
# Vorher→Nachher: drei rote Pinselstriche übermalen die Figur, darunter liegt das Nachher-Bild (bei „oder?")
SWAP=[((640,720),(1820,170),430,130.35),((700,1080),(1860,470),430,130.55),((640,380),(1560,-20),400,130.75)]
SWAP_END=131.05
def swap_mask(t):
    m=np.zeros((H,W,3),np.float32)
    for (a,b,th,st) in SWAP:
        p=eo(prog(t,st,st+0.28))
        if p<=0: continue
        L=math.hypot(b[0]-a[0],b[1]-a[1]); img=cv2.resize(wipe(BRM,p),(int(L),int(th)),interpolation=cv2.INTER_AREA)
        place(m,img,(a[0]+b[0])/2,(a[1]+b[1])/2,1.0,1.0,-math.degrees(math.atan2(b[1]-a[1],b[0]-a[0])))
    return np.clip(m[...,0:1]*1.15,0,1)
KEY=(H2X+430*HS,H2Y+555*HS)
TX_BEN=hand('Benutzen',150); TX_Q=hand('?',230); TX_EINS=hand('Recht eins',64)
# Leinwand aus roten Pinselstrichen links neben der Figur, darin erscheint das Video
BX0,BX1,BY0,BY1=70,1050,190,760; BW,BH=BX1-BX0,BY1-BY0
CANV=[((30,240),(1090,225),175,133.00),((1090,350),(30,365),175,133.22),((30,475),(1090,462),175,133.44),
      ((1090,590),(30,600),175,133.66),((30,712),(1090,700),170,133.88)]
REV0,REV1=134.30,135.00
CLIP_OFS,CLIP_SPD=11.0,0.6                                                            # nur Sitze: ab 11 s im Clip, leicht verlangsamt (bis 18 s)
def strokes_mask(t,lst,gain=1.15):
    m=np.zeros((H,W,3),np.float32)
    for (a,b,th,st) in lst:
        p=eo(prog(t,st,st+0.30))
        if p<=0: continue
        L=math.hypot(b[0]-a[0],b[1]-a[1]); img=cv2.resize(wipe(BRM,p),(int(L),int(th)),interpolation=cv2.INTER_AREA)
        place(m,img,(a[0]+b[0])/2,(a[1]+b[1])/2,1.0,1.0,-math.degrees(math.atan2(b[1]-a[1],b[0]-a[0])))
    return np.clip(m[...,0:1]*gain,0,1)
CANV_FULL=strokes_mask(99999,CANV)
_pa=np.pad(H2I[...,3],60); SHD_PAD=np.zeros(_pa.shape+(4,),np.float32); SHD_PAD[...,3]=cv2.GaussianBlur(_pa,(0,0),24)*0.18   # Schatten ohne harte Bildkante
VX0_,VX1_,VY0_,VY1_=0,1120,120,830                                                  # Videofläche größer als die Striche -> Rand kommt nur vom Pinsel
CORE=np.clip((cv2.GaussianBlur(CANV_FULL,(0,0),12)[...,None]-0.38)/0.22,0,1)
_jr=cv2.GaussianBlur(np.random.default_rng(9).normal(0,1,(H,1)).astype(np.float32),(0,0),20); _jr=(_jr/np.abs(_jr).max())
XX=np.arange(W)[None,:].astype(np.float32)
NOTE=hand('17 € im Monat',92); TX_BMW=hand('BMW · 2022',64)
def scene(t):  # eine durchgehende Szene, t global
    F=np.ones((H,W,3),np.float32)*PAPER+pap
    # Figur: Vorher→Nachher bei „oder?", dann rückt sie nach rechts und macht Platz
    m=swap_mask(t) if SWAP[0][3]<=t<SWAP_END+0.5 else None
    if t<SWAP[0][3]: IMG=H2I
    elif m is None: IMG=H2BI
    else:
        mm=np.clip(m[H2Y:H2Y+H2I.shape[0],H2X:H2X+H2I.shape[1]],0,1); mm=np.pad(mm,((0,H2I.shape[0]-mm.shape[0]),(0,H2I.shape[1]-mm.shape[1]),(0,0)))
        mm=np.clip(mm+prog(t,SWAP_END,SWAP_END+0.3),0,1); IMG=H2I*(1-mm)+H2BI*mm
    sl=eio(prog(t,132.7,133.5)); fx=H2X+260*sl; sc=1-0.06*sl; h,w=IMG.shape[:2]
    cx,cy=fx+w*sc/2,H2Y+40*sl+h*sc/2
    shd=SHD_PAD
    place(F,shd,cx+6,cy+12,sc); place(F,IMG,cx,cy,sc)
    if m is not None:
        ro=(1-prog(t,SWAP_END,SWAP_END+0.45))*0.97
        if ro>0: F[:]=F*(1-m*ro)+RED*(m*ro)
    # Titel (verschwindet, wenn die Leinwand kommt)
    to=1-prog(t,132.7,133.0)
    if to>0:
        p=prog(t,125.0,125.6)
        if p>0: place(F,wipe(TX_EINS,eo(p)),110+TX_EINS.shape[1]/2,330,1.0,to)
        p=prog(t,128.9,129.6)
        if p>0: place(F,wipe(TX_BEN,eo(p),0.06,0.02),110+TX_BEN.shape[1]/2,430,1.0,to)
        stroke(F,'unterstrich',100,520,110+TX_BEN.shape[1],512,44,eo(prog(t,129.5,129.95)),0.92*to)
        p=pop(t,130.5)
        if p: place(F,TX_Q,110+TX_BEN.shape[1]+90,440,0.75*p,to,-6)
    # rote Leinwand + Video
    if t>=CANV[0][3]:
        cm=CANV_FULL if t>CANV[-1][3]+0.3 else strokes_mask(t,CANV)
        F[:]=F*(1-cm*0.97)+RED*(cm*0.97)
        rv=prog(t,REV0,REV1)
        if rv>0:
            core=CORE if cm is CANV_FULL else np.clip((cv2.GaussianBlur(cm,(0,0),12)[...,None]-0.38)/0.22,0,1)
            r=np.clip((rv*(VX1_+400)-200-XX+_jr*50)/90,0,1)[...,None]
            va=(core*r)[VY0_:VY1_,VX0_:VX1_]
            v=gradeb(cover_box(vframe((CLIP_OFS+CLIP_SPD*max(0,t-REV0)) if R.clip else max(0,t-REV0))))
            reg=F[VY0_:VY1_,VX0_:VX1_]; reg[:]=reg*(1-va)+v*va
    p=prog(t,133.5,134.0)
    if p>0: place(F,wipe(TX_BMW,eo(p)),BX0+40+TX_BMW.shape[1]/2,BY1+70,1.0)
    p=prog(t,137.6,138.6)                                                                    # „17 Euro im Monat"
    if p>0: place(F,wipe(NOTE,p,0.06,0.02),700,BY1+90,0.9)
    stroke(F,'unterstrich',560,BY1+140,850,BY1+135,34,eo(prog(t,138.6,139.1)),0.9)
    p=prog(t,140.3,141.0)                                                                    # „Heizdrähte"
    if p>0: place(F,sweep(BR['kreis'],eo(p)),590,630,0.60,0.95*(1-prog(t,142.2,142.6)),-8)        # Kreis auf dem Sitz, weg bevor die Kamera schwenkt
    stroke(F,'pfeil',700,BY1+30,610,640,46,eo(prog(t,143.4,143.9)),0.92)                    # „warm werden durften"
    z1=1+0.045*eio(prog(t,T0,132.7))*(1-eio(prog(t,132.7,133.4))); z2=0.03*eio(prog(t,133.4,T1))
    z=z1+z2; c=(KEY[0],KEY[1]) if t<133.0 else (W*0.45,H*0.45)
    Mz=np.float32([[z,0,c[0]*(1-z)],[0,z,c[1]*(1-z)]])
    return cv2.warpAffine(F,Mz,(W,H),borderMode=cv2.BORDER_REFLECT)
BW,BH=VX1_-VX0_,VY1_-VY0_
_yy,_xx=np.mgrid[0:BH,0:BW]; VIGB=(1-0.45*(((_xx-BW/2)/(BW/2))**2+((_yy-BH/2)/(BH/2))**2)/2)[...,None].astype(np.float32)
def gradeb(f):
    lum=(f@np.array([0.3,0.59,0.11]))[...,None]
    duo=INK+(np.array([0.96,0.90,0.78])-INK)*np.clip((lum-0.05)/0.9,0,1)**0.9
    return np.clip((0.55*duo+0.45*f)*VIGB,0,1)
def cover_box(f):
    h,w=f.shape[:2]; s=max(BW/w,BH/h); f=cv2.resize(f,(int(w*s)+1,int(h*s)+1),interpolation=cv2.INTER_AREA)
    y=(f.shape[0]-BH)//2; x=(f.shape[1]-BW)//2; return f[y:y+BH,x:x+BW]
def frame(t):
    return scene(t)*prog(t,T0,T0+0.3)*(1-prog(t,T1-0.6,T1))

if __name__=='__main__':
    stills=[float(a) for a in sys.argv[1:] if a.replace('.','').isdigit()]
    if stills:
        for tt in stills: cv2.imwrite(os.path.join(OUT,f'bmw_{tt:05.1f}.jpg'),(np.clip(frame(tt),0,1)[...,::-1]*255).astype(np.uint8))
        sys.exit()
    SR=44100
    raw=subprocess.run(['ffmpeg','-loglevel','error','-ss',str(T0),'-t',str(DUR),'-i',os.path.join(B,'..','voice','teil1.mp3'),'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
    aud=np.zeros(int(DUR*SR)); v=np.frombuffer(raw,np.int16).astype(np.float32)/32768; aud[:len(v)]+=v[:len(aud)]
    def bp(x,lo,hi):
        X=np.fft.rfft(x); fr=np.fft.rfftfreq(len(x),1/SR); X[(fr<lo)|(fr>hi)]=0; return np.fft.irfft(X,len(x))
    def add(x,at,g):
        i=int((at-T0)*SR); aud[i:i+len(x)]+=x[:len(aud)-i]*g
    def swish(d,seed): n=int(d*SR); return bp(np.random.default_rng(seed).normal(0,1,n),600,6000)*np.sin(np.linspace(0,np.pi,n))**1.5*0.5
    def scrib(d,seed):
        n=int(d*SR); tt=np.arange(n)/SR; return bp(np.random.default_rng(seed).normal(0,1,n),1500,7000)*(0.5+0.5*np.sign(np.sin(2*np.pi*7*tt)))*0.12
    for at in [130.35,130.55,130.75,133.0,133.22,133.44,133.66,133.88,140.3,143.4]: add(swish(0.4,int(at*10)),at,0.35)
    add(swish(0.8,7),134.3,0.3)
    for at,d in [(128.9,0.7),(137.6,1.0),(125.0,0.6)]: add(scrib(d,int(at)),at,0.6)
    tt=np.arange(len(aud))/SR
    aud+=(np.sin(2*np.pi*55*tt)*0.5+np.sin(2*np.pi*82.4*tt)*0.3)*0.025*np.clip(np.minimum(tt/2,(DUR-tt)/1),0,1)
    wav=os.path.join(OUT,'entwurf_bmw.wav')
    with wave.open(wav,'wb') as wv:
        wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((np.clip(aud,-1,1)*32000).astype(np.int16).tobytes())
    out=os.path.join(OUT,'entwurf_bmw.mp4')
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',wav,
        '-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest',out],stdin=subprocess.PIPE)
    g=np.random.default_rng(11)
    for fi in range(int(DUR*FPS)):
        F=frame(T0+fi/FPS)+g.normal(0,0.010,(H,W,1)).astype(np.float32)
        ff.stdin.write((np.clip(F,0,1)[...,::-1]*255).astype(np.uint8).tobytes())
    ff.stdin.close(); ff.wait(); os.remove(wav); print(out)
