"""Entwurf Mercedes („mehr Leistung per Software"), synchron zur Stimme teil1.mp3, 145,6–166,0 s.
Ritter links (roter Balken über den Augen von Anfang an), rote Leinwand rechts, darin das Video.
Bei „Aber nur gegen Gebühr" Vorher→Nachher: Schwert mit Kette und Schloss.
Aufruf: python3 build/render_entwurf_mercedes.py [clip.mp4] [Standbild-Zeiten …]
Ohne Clip läuft als Platzhalter der BMW-Clip (Außenansicht). Ausgabe: ../output/entwurf_mercedes.mp4"""
import os, sys, math, subprocess, wave
import numpy as np, cv2
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import render_rahmen_test as R
from render_rahmen_test import W,H,FPS,prog,eo,eio,place,stroke,sweep,wipe,hand,BR,PAPER,pap,RED,INK
B=os.path.dirname(os.path.abspath(__file__)); A=os.path.join(B,'..','assets'); OUT=os.path.join(B,'..','output')
T0,T1=145.6,166.0; DUR=T1-T0
CLIP=R.clip or os.path.join(B,'..','clips','v2_bmw.mp4'); PLATZHALTER=R.clip is None
CLIP_OFS,CLIP_SPD=(0.0,0.6) if PLATZHALTER else (0.0,1.0)
cap=cv2.VideoCapture(CLIP)
def vframe(t):
    cap.set(cv2.CAP_PROP_POS_MSEC,t*1000); ok,f=cap.read()
    return f[...,::-1].astype(np.float32)/255 if ok else np.zeros((720,1280,3),np.float32)
def pop(t,a,d=0.25):
    p=prog(t,a,a+d); return 0 if p<=0 else 1+0.08*math.sin(p*math.pi)*(1-p)

# ---------- Ritter (Vorher/Nachher), roter Balken über den Augen fest eingebrannt ----------
def load(n):
    a=np.asarray(Image.open(os.path.join(A,'figuren',n)).convert('RGBA')).astype(np.float32)/255; a[...,:3]*=a[...,3:4]; return a
RA=load('r1_ritter_schwert_frei.png'); RB=load('r1b_ritter_schwert_schloss_frei.png')
# Balken auf beide Bilder (Farbe + Alpha, damit er auch über den Kopfrand hinaus deckt)
_bb=cv2.resize(np.asarray(Image.open(os.path.join(A,'prepared','pinsel_strich_kurz.png')).convert('RGBA')).astype(np.float32)/255,(330,92))
_bb[...,:3]=RED*_bb[...,3:4]
_lay=np.zeros(RA.shape[:2]+(3,),np.float32); place(_lay,np.dstack([_bb[...,:3],_bb[...,3:4]]),395,198,1.0,0.96,-8)
_al=np.zeros(RA.shape[:2]+(3,),np.float32); _ba3=np.dstack([_bb[...,3:4]]*3+[_bb[...,3:4]]); place(_al,_ba3,395,198,1.0,0.96,-8); _al=_al[...,:1]
for IMGX in (RA,RB):
    IMGX[...,:3]=IMGX[...,:3]*(1-_al)+_lay; IMGX[...,3:4]=IMGX[...,3:4]*(1-_al)+_al
KS=1062/RA.shape[0]; KX,KY=-6,30
RAI=cv2.resize(RA,(int(RA.shape[1]*KS),int(RA.shape[0]*KS)),interpolation=cv2.INTER_AREA)
RBI=cv2.resize(RB,(RAI.shape[1],RAI.shape[0]),interpolation=cv2.INTER_AREA)
_pa=np.pad(RAI[...,3],60); SHD=np.zeros(_pa.shape+(4,),np.float32); SHD[...,3]=cv2.GaussianBlur(_pa,(0,0),24)*0.18
def km(x,y): return KX+x*KS, KY+y*KS                                              # Quellbild -> Leinwand
LOCK=km(375,1310)

_ba=BR['strich_lang'][...,3]; BRM=np.dstack([_ba,_ba,_ba,_ba]).astype(np.float32)
def strokes_mask(t,lst,gain=1.15,dur=0.30):
    m=np.zeros((H,W,3),np.float32)
    for (a,b,th,st) in lst:
        p=eo(prog(t,st,st+dur))
        if p<=0: continue
        L=math.hypot(b[0]-a[0],b[1]-a[1]); img=cv2.resize(wipe(BRM,p),(int(L),int(th)),interpolation=cv2.INTER_AREA)
        place(m,img,(a[0]+b[0])/2,(a[1]+b[1])/2,1.0,1.0,-math.degrees(math.atan2(b[1]-a[1],b[0]-a[0])))
    return np.clip(m[...,0:1]*gain,0,1)
# Vorher→Nachher bei „Aber nur gegen Gebühr" (158,3 s)
SWAP=[((-40,760),(900,160),430,158.30),((-20,1100),(920,500),430,158.50),((-40,420),(720,-20),400,158.70)]; SWAP_END=159.0
# rote Leinwand rechts
CANV=[((880,250),(1890,235),175,146.20),((1890,365),(880,378),175,146.42),((880,490),(1890,478),175,146.64),
      ((1890,605),(880,615),175,146.86),((880,725),(1890,712),170,147.08)]
REV0,REV1=147.55,148.25
CANV_FULL=strokes_mask(99999,CANV)
CORE=np.clip((cv2.GaussianBlur(CANV_FULL,(0,0),12)[...,None]-0.38)/0.22,0,1)
VX0,VX1,VY0,VY1=840,1920,140,830; BW,BH=VX1-VX0,VY1-VY0
_jr=cv2.GaussianBlur(np.random.default_rng(9).normal(0,1,(H,1)).astype(np.float32),(0,0),20); _jr=(_jr/np.abs(_jr).max())
XX=np.arange(W)[None,:].astype(np.float32)
_yy,_xx=np.mgrid[0:BH,0:BW]; VIG=(1-0.45*(((_xx-BW/2)/(BW/2))**2+((_yy-BH/2)/(BH/2))**2)/2)[...,None].astype(np.float32)
def grade(f):
    lum=(f@np.array([0.3,0.59,0.11]))[...,None]
    duo=INK+(np.array([0.96,0.90,0.78])-INK)*np.clip((lum-0.05)/0.9,0,1)**0.9
    return np.clip((0.55*duo+0.45*f)*VIG,0,1)
def cover_box(f):
    h,w=f.shape[:2]; s=max(BW/w,BH/h); f=cv2.resize(f,(int(w*s)+1,int(h*s)+1),interpolation=cv2.INTER_AREA)
    y=(f.shape[0]-BH)//2; x=(f.shape[1]-BW)//2; return f[y:y+BH,x:x+BW]

TX_MB=hand('Mercedes · USA',64); TX_20=hand('+20 %',120); TX_1200=hand('1.200 $ im Jahr',88)
def scene(t):
    F=np.ones((H,W,3),np.float32)*PAPER+pap
    m=strokes_mask(t,SWAP,dur=0.28) if SWAP[0][3]<=t<SWAP_END+0.5 else None
    if t<SWAP[0][3]: IMG=RAI
    elif m is None: IMG=RBI
    else:
        h,w=RAI.shape[:2]; mm=m[KY:KY+h,KX:KX+w]; mm=np.pad(mm,((0,h-mm.shape[0]),(0,w-mm.shape[1]),(0,0)))
        mm=np.clip(mm+prog(t,SWAP_END,SWAP_END+0.3),0,1); IMG=RAI*(1-mm)+RBI*mm
    h,w=IMG.shape[:2]; cx,cy=KX+w/2,KY+h/2
    place(F,SHD,cx+6,cy+12,1.0); place(F,IMG,cx,cy,1.0)
    if m is not None:
        ro=(1-prog(t,SWAP_END,SWAP_END+0.45))*0.97
        if ro>0: F[:]=F*(1-m*ro)+RED*(m*ro)
    # rote Leinwand + Video
    if t>=CANV[0][3]:
        cm=CANV_FULL if t>CANV[-1][3]+0.3 else strokes_mask(t,CANV)
        F[:]=F*(1-cm*0.97)+RED*(cm*0.97)
        rv=prog(t,REV0,REV1)
        if rv>0:
            core=CORE if cm is CANV_FULL else np.clip((cv2.GaussianBlur(cm,(0,0),12)[...,None]-0.38)/0.22,0,1)
            r=np.clip((rv*(BW+400)-200-(XX-VX0)+_jr*50)/90,0,1)[...,None]
            va=(core*r)[VY0:VY1,VX0:VX1]
            v=grade(cover_box(vframe(CLIP_OFS+CLIP_SPD*max(0,t-REV0))))
            reg=F[VY0:VY1,VX0:VX1]; reg[:]=reg*(1-va)+v*va
    # rote Notizen
    p=prog(t,146.6,147.2)
    if p>0: place(F,wipe(TX_MB,eo(p)),920+TX_MB.shape[1]/2,120,1.0)                     # „Mercedes … in den USA"
    p=prog(t,151.1,151.7)
    if p>0: place(F,wipe(TX_20,p,0.06,0.02),1080,890,1.0)                               # „etwa 20 Prozent mehr"
    p=prog(t,154.4,155.4)
    if p>0: place(F,wipe(TX_1200,p,0.06,0.02),1560,895,1.0)                             # „1200 Dollar im Jahr"
    stroke(F,'unterstrich',1340,960,1790,955,36,eo(prog(t,155.4,155.9)),0.9)
    p=prog(t,163.3,164.0)                                                               # „… in deinem Besitz steht"
    if p>0: place(F,sweep(BR['kreis'],eo(p)),LOCK[0]-10,LOCK[1]+12,0.42,0.95,8)
    z=1+0.03*eio(prog(t,T0,T1)); c=(W*0.5,H*0.45)
    Mz=np.float32([[z,0,c[0]*(1-z)],[0,z,c[1]*(1-z)]])
    return cv2.warpAffine(F,Mz,(W,H),borderMode=cv2.BORDER_REFLECT)
def frame(t):
    return scene(t)*prog(t,T0,T0+0.3)*(1-prog(t,T1-0.5,T1))

if __name__=='__main__':
    stills=[float(a) for a in sys.argv[1:] if a.replace('.','').isdigit()]
    if stills:
        for tt in stills: cv2.imwrite(os.path.join(OUT,f'mb_{tt:05.1f}.jpg'),(np.clip(frame(tt),0,1)[...,::-1]*255).astype(np.uint8))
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
    for at in [s[3] for s in CANV]+[s[3] for s in SWAP]+[163.3]: add(swish(0.4,int(at*10)),at,0.35)
    add(swish(0.8,7),REV0,0.3)
    for at,d in [(146.6,0.6),(151.1,0.6),(154.4,1.0)]: add(scrib(d,int(at)),at,0.6)
    tt=np.arange(len(aud))/SR
    aud+=(np.sin(2*np.pi*55*tt)*0.5+np.sin(2*np.pi*82.4*tt)*0.3)*0.025*np.clip(np.minimum(tt/2,(DUR-tt)/1),0,1)
    wav=os.path.join(OUT,'entwurf_mercedes.wav')
    with wave.open(wav,'wb') as wv:
        wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((np.clip(aud,-1,1)*32000).astype(np.int16).tobytes())
    out=os.path.join(OUT,'entwurf_mercedes.mp4')
    ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',wav,
        '-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest',out],stdin=subprocess.PIPE)
    g=np.random.default_rng(11)
    for fi in range(int(DUR*FPS)):
        F=frame(T0+fi/FPS)+g.normal(0,0.010,(H,W,1)).astype(np.float32)
        ff.stdin.write((np.clip(F,0,1)[...,::-1]*255).astype(np.uint8).tobytes())
    ff.stdin.close(); ff.wait(); os.remove(wav); print(out)
