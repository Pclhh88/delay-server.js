"""Entwurf Mercedes („mehr Leistung per Software"), synchron zur Stimme teil1.mp3, 145,6–166,0 s.
Prinzessin rechts (roter Balken über den Augen im Bild), hält angewidert den Mercedes-Stern mit Schloss;
links unten wird hinter ihr die rote Leinwand gemalt, darin das Video. Das Schloss pendelt leicht (Ruck bei „gegen Gebühr").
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

# ---------- Prinzessin (roter Balken über den Augen im Bild), Stern mit Schloss pendelt ----------
def load(n):
    a=np.asarray(Image.open(os.path.join(A,'figuren',n)).convert('RGBA')).astype(np.float32)/255; a[...,:3]*=a[...,3:4]; return a
PR=load('m1_prinzessin_stern_frei.png')
KS=1.0; KX,KY=1920-PR.shape[1],1080-PR.shape[0]                                   # rechts unten angeschnitten
PIV=(102,512); LY0,LY1,LX0,LX1=512,705,50,180                                       # Kette + Schloss (Quellbild)
LOCKIMG=np.zeros((2*(LY1-LY0),2*(LX1-LX0),4),np.float32)                           # um den Aufhängepunkt zentriert
_ly=LY1-LY0; _lx=(LX1-LX0)-(PIV[0]-LX0)
LOCKIMG[_ly:_ly+(LY1-LY0),_lx:_lx+(LX1-LX0)]=PR[LY0:LY1,LX0:LX1]
PRI=PR.copy(); PRI[LY0:LY1,LX0:LX1]=0
_pa=np.pad(PR[...,3],60); SHD=np.zeros(_pa.shape+(4,),np.float32); SHD[...,3]=cv2.GaussianBlur(_pa,(0,0),24)*0.18
def km(x,y): return KX+x*KS, KY+y*KS                                              # Quellbild -> Leinwand
def swing(t):                                                                       # leichtes Pendeln, Ruck bei „gegen Gebühr"
    j=prog(t,158.3,161.5); return 4*math.sin(t*2.1)+(9*math.sin((t-158.3)*7)*math.exp(-(t-158.3)*1.6) if j>0 else 0)
def lock_pos(t):                                                                    # Schloss-Mitte auf der Leinwand
    an=math.radians(swing(t)); dx,dy=118-PIV[0],640-PIV[1]
    x,y=dx*math.cos(an)+dy*math.sin(an),-dx*math.sin(an)+dy*math.cos(an); return km(PIV[0]+x,PIV[1]+y)

_ba=BR['strich_lang'][...,3]; BRM=np.dstack([_ba,_ba,_ba,_ba]).astype(np.float32)
def strokes_mask(t,lst,gain=1.15,dur=0.30):
    m=np.zeros((H,W,3),np.float32)
    for (a,b,th,st) in lst:
        p=eo(prog(t,st,st+dur))
        if p<=0: continue
        L=math.hypot(b[0]-a[0],b[1]-a[1]); img=cv2.resize(wipe(BRM,p),(int(L),int(th)),interpolation=cv2.INTER_AREA)
        place(m,img,(a[0]+b[0])/2,(a[1]+b[1])/2,1.0,1.0,-math.degrees(math.atan2(b[1]-a[1],b[0]-a[0])))
    return np.clip(m[...,0:1]*gain,0,1)
# rote Leinwand links unten, hinter der Prinzessin (Schloss baumelt davor)
CANV=[((40,600),(1060,588),165,146.20),((1060,700),(40,712),165,146.42),((40,810),(1060,800),165,146.64),
      ((1060,910),(40,920),165,146.86),((40,1015),(1060,1005),160,147.08)]
REV0,REV1=147.55,148.25
CANV_FULL=strokes_mask(99999,CANV)
CORE=np.clip((cv2.GaussianBlur(CANV_FULL,(0,0),12)[...,None]-0.38)/0.22,0,1)
VX0,VX1,VY0,VY1=0,1110,500,1080; BW,BH=VX1-VX0,VY1-VY0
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
    # rote Leinwand + Video (hinter der Figur)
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
    h,w=PRI.shape[:2]; cx,cy=KX+w/2,KY+h/2
    place(F,SHD,cx+6,cy+12,1.0); place(F,PRI,cx,cy,1.0)
    px,py=km(*PIV); place(F,LOCKIMG,px,py,1.0,1.0,swing(t))
    # rote Notizen
    p=prog(t,146.6,147.2)
    if p>0: place(F,wipe(TX_MB,eo(p)),70+TX_MB.shape[1]/2,95,1.0)                     # „Mercedes … in den USA"
    p=prog(t,151.1,151.7)
    if p>0: place(F,wipe(TX_20,p,0.06,0.02),890,150,1.0)                               # „etwa 20 Prozent mehr"
    p=prog(t,154.4,155.4)
    if p>0: place(F,wipe(TX_1200,p,0.06,0.02),1010,285,1.0)                             # „1200 Dollar im Jahr"
    stroke(F,'unterstrich',790,345,1230,340,36,eo(prog(t,155.4,155.9)),0.9)
    p=prog(t,163.3,164.0)                                                               # „… in deinem Besitz steht"
    if p>0: lx,ly=lock_pos(t); place(F,sweep(BR['kreis'],eo(p)),lx,ly+4,0.36,0.95,8)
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
    for at in [s[3] for s in CANV]+[163.3]: add(swish(0.4,int(at*10)),at,0.35)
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
