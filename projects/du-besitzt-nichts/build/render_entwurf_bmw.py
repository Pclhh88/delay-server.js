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
TX_BEN=bodoni('Benutzen',132,600); TX_Q=hand('?',230); TX_EINS=bodoni('RECHT EINS',34,500)
def sceneA(t):  # t global
    F=np.ones((H,W,3),np.float32)*PAPER+pap
    h,w=H2I.shape[:2]; y1=min(H,H2Y+h)
    F[H2Y+12:y1,H2X+6:H2X+6+w]*=(1-H2SH[:y1-H2Y-12,:,None])
    m=swap_mask(t) if t>=SWAP[0][3] else None
    if m is None: IMG=H2I[:y1-H2Y]
    else:
        mm=np.clip(m[H2Y:y1,H2X:H2X+w]+prog(t,SWAP_END,SWAP_END+0.3),0,1)              # Reste am Ende ausblenden
        IMG=H2I[:y1-H2Y]*(1-mm)+H2BI[:y1-H2Y]*mm
    sub=F[H2Y:y1,H2X:H2X+w]; a=IMG[...,3:4]; sub[:]=sub*(1-a)+IMG[...,:3]
    if m is not None:
        ro=(1-prog(t,SWAP_END,SWAP_END+0.45))*0.97                                       # rote Farbe trocknet weg
        if ro>0: F[:]=F*(1-m*ro)+RED*(m*ro)
    p=prog(t,125.0,125.6)
    if p>0: place(F,wipe(TX_EINS,eo(p)),110+TX_EINS.shape[1]/2,330,1.0)
    p=prog(t,128.9,129.6)
    if p>0: place(F,wipe(TX_BEN,eo(p),0.06,0.02),110+TX_BEN.shape[1]/2,430,1.0)
    stroke(F,'unterstrich',100,520,110+TX_BEN.shape[1],512,44,eo(prog(t,129.5,129.95)),0.92)
    p=pop(t,130.5)
    if p: place(F,TX_Q,110+TX_BEN.shape[1]+90,440,0.75*p,1.0,-6)
    z=1+0.05*eio(prog(t,T0,133.4)); Mz=np.float32([[z,0,KEY[0]*(1-z)],[0,z,KEY[1]*(1-z)]])
    return cv2.warpAffine(F,Mz,(W,H),borderMode=cv2.BORDER_REFLECT)

# ---------- Szene B: F1 mit Video ----------
NOTE=hand('17 € im Monat',92); TX_BMW=bodoni('BMW · 2022',40,500)
def sceneB(t):
    F=np.ones((H,W,3),np.float32)*PAPER+pap
    F[OY+14:OY+14+IH,OX+4:OX+4+IW]*=(1-SH[...,None])
    v=grade(cover(vframe(max(0,t-132.7))))
    reg=F[OY+VY0:OY+VY1,OX+VX0:OX+VX1]; k=VK[VY0:VY1,VX0:VX1,None]; reg[:]=reg*(1-k)+v*k
    sub=F[OY:OY+IH,OX:OX+IW]; sub[:]=sub*(1-FG[...,3:4])+FG[...,:3]
    stroke(F,'strich_lang',*M(-40,250),*M(330,40),150,eo(prog(t,134.7,135.3)),0.92)          # „Sitzheizung"
    for i,(x,y,ln,wd,a) in enumerate([(40,215,330,18,135.3),(105,190,210,14,135.5),(185,150,140,12,135.7)]):
        drip(F,*M(x,y),ln*R.S,wd,prog(t,a,a+3.0),i+3)
    p=prog(t,133.5,134.0)
    if p>0: place(F,wipe(TX_BMW,eo(p)),*M(380,975),1.0)
    p=prog(t,137.6,138.6)                                                                    # „17 Euro im Monat"
    if p>0: place(F,wipe(NOTE,p,0.06,0.02),*M(820,975),0.9)
    stroke(F,'unterstrich',*M(680,1025),*M(970,1020),34,eo(prog(t,138.6,139.1)),0.9)
    p=prog(t,140.3,141.0)                                                                    # „Heizdrähte"
    if p>0: place(F,sweep(BR['kreis'],eo(p)),*M(560,560),0.62,0.95,-8)
    stroke(F,'pfeil',*M(700,960),*M(600,720),46,eo(prog(t,143.4,143.9)),0.92)               # „warm werden durften"
    z=1+0.035*eio(prog(t,132.7,T1)); Mz=np.float32([[z,0,W/2*(1-z)],[0,z,H*0.4*(1-z)]])
    return cv2.warpAffine(F,Mz,(W,H),borderMode=cv2.BORDER_REFLECT)

# ---------- Übergang: roter Pinsel-Wisch ----------
_jit=cv2.GaussianBlur(np.random.default_rng(5).normal(0,1,(H,1)).astype(np.float32),(0,0),25)[:,0]; _jit/=np.abs(_jit).max()
XX=np.arange(W)[None,:].astype(np.float32); WIPE=cv2.resize(BR['strich_lang'],(1500,620),interpolation=cv2.INTER_AREA)
def paintwipe(Fa,Fb,p):
    """Breiter roter Pinselstrich (echte Pinseltextur) fährt durchs Bild, dahinter erscheint die neue Szene (wie Kapitel 1)."""
    lead=-500+(W+1000)*p
    m=np.clip((lead-180+_jit[:,None]*40-XX)/30,0,1)[...,None]; F=Fa*(1-m)+Fb*m
    place(F,WIPE,lead,H/2,1.0,1.0,90); return F
def frame(t):
    if t<132.7: F=sceneA(t)
    elif t<133.4: F=paintwipe(sceneA(t),sceneB(t),eio(prog(t,132.7,133.4)))
    else: F=sceneB(t)
    return F*prog(t,T0,T0+0.3)*(1-prog(t,T1-0.6,T1))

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
    for at in [130.35,130.55,130.75,134.7,140.3,143.4]: add(swish(0.4,int(at*10)),at,0.35)
    add(swish(0.9,7),132.7,0.45)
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
