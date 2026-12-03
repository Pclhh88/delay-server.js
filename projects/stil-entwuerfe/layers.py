import numpy as np, cv2, math, random, subprocess, wave
from PIL import Image, ImageDraw, ImageFont
SRC='/tmp/claude-0/dl/the_shipwreck_of_the_minotaur.jpg'
OUT='/home/user/delay-server.js/projects/stil-entwuerfe/'
F='/tmp/claude-0/fonts/'
W,H,FPS,DUR=1920,1080,30,12.0
K=2.8  # upscale factor of source
src=cv2.imread(SRC); src=cv2.resize(src,None,fx=K,fy=K,interpolation=cv2.INTER_LANCZOS4)
bl=cv2.GaussianBlur(src,(0,0),2); src=cv2.addWeighted(src,1.5,bl,-0.5,0)
h,w=src.shape[:2]
def P(pts): return np.array([(x*K,y*K) for x,y in pts],np.int32)
top=[(0,70),(40,75),(70,135),(150,148),(250,160),(300,178),(340,196),(400,192),(460,178),(520,148),(560,160),(600,178),(640,198),(700,228),(780,212),(830,192),(905,268),(870,330),(905,392),(1000,380),(1000,690),(0,690)]
wave_line=[(0,398),(120,388),(190,362),(300,372),(380,402),(460,394),(560,384),(650,372),(720,392),(800,402),(880,382),(1000,362),(1000,690),(0,690)]
def mask(pts,feather=5):
    m=np.zeros((h,w),np.uint8); cv2.fillPoly(m,[P(pts)],255)
    return cv2.GaussianBlur(m,(0,0),feather*K/2).astype(np.float32)/255
m_mid=mask(top); m_fg=mask(wave_line)
# back layer: inpaint objects (mid region above wave line, dilated)
obj=((m_mid>0.1)&(m_fg<0.9)).astype(np.uint8)*255
obj=cv2.dilate(obj,np.ones((25,25),np.uint8))
small=cv2.resize(src,None,fx=.25,fy=.25); sm=cv2.resize(obj,(small.shape[1],small.shape[0]))
inp=cv2.inpaint(small,sm,15,cv2.INPAINT_TELEA); inp=cv2.resize(inp,(w,h),interpolation=cv2.INTER_CUBIC)
inp=cv2.GaussianBlur(inp,(0,0),3)
back=np.where(obj[...,None]>0,inp,src)
# sky tint slightly darker/cooler for depth
layers=[(back.astype(np.float32),np.ones((h,w),np.float32)),(src.astype(np.float32),m_mid),(src.astype(np.float32),m_fg)]
par=[0.35,0.7,1.15]
def ease(t): return t*t*(3-2*t)
def cam(t):
    u=ease(t/DUR); s=1.0+0.12*u; cx=w*(0.44+0.08*u); cy=h*(0.50-0.03*u); return s,cx,cy
base_s=max(W/w,H/h)*1.18
def M(t,pf,dx=0,dy=0,rot=0,pivot=None):
    s,cx,cy=cam(t); S=base_s*(1+(s-1)*pf)
    ccx=w/2+(cx-w/2)*pf; ccy=h/2+(cy-h/2)*pf
    A=np.array([[S,0,W/2-S*ccx],[0,S,H/2-S*ccy]],np.float32)
    if rot or dx or dy:
        px,py=pivot if pivot else (ccx,ccy)
        R=cv2.getRotationMatrix2D((px,py),rot,1.0); R[0,2]+=dx; R[1,2]+=dy
        A=A@np.vstack([R,[0,0,1]])
    return A
def apply(A,pts): p=np.hstack([pts,np.ones((len(pts),1))]); return (p@A.T)
# glow + particles
rng=np.random.default_rng(3)
N=260; px=rng.uniform(0,W,N); py=rng.uniform(0,H,N); pv=rng.uniform(20,70,N); ps=rng.uniform(1,3.5,N); pa=rng.uniform(.15,.5,N)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
vig=np.clip(1-0.55*np.clip(np.sqrt(((xx-W/2)/(W/2))**2+((yy-H/2)/(H/2))**2)-0.35,0,None)**1.3,0,1)[...,None]
grad=np.clip((xx/W-0.05)/0.5,0,1)[...,None]*0+np.clip(1-(1-yy/H)*2.2,0,1)[...,None]  # bottom darkening for text
# marker ellipse in source coords around ship
r=random.Random(5); ell=[]
for i in range(181):
    a=-0.7+1.1*2*math.pi*i/180; k=1+0.04*math.sin(3*a)+0.05*i/180
    ell.append(((760+150*k*math.cos(a))*K,(300+95*k*math.sin(a))*K))
ell=np.array(ell)
def txt(s,f,size,col,var=None):
    fo=ImageFont.truetype(F+f,size)
    if var: 
        try: fo.set_variation_by_axes(var)
        except Exception: pass
    b=fo.getbbox(s); im=Image.new('RGBA',(b[2]+20,b[3]+20),(0,0,0,0)); ImageDraw.Draw(im).text((10,0),s,font=fo,fill=col)
    a=np.asarray(im).astype(np.float32)/255; return a
T1=txt('DIE GESCHICHTE EINES CRASHS','Inter.ttf',28,(201,164,92,255),[14,500])
T2=txt('Als das Geld unterging','PlayfairDisplay.ttf',110,(242,236,224,255),[500])
T3=txt('2008','PermanentMarker-Regular.ttf.ttf',90,(235,40,30,255))
def blit(fr,a,x,y,alpha):
    hh,ww=a.shape[:2]; x,y=int(x),int(y)
    sub=fr[y:y+hh,x:x+ww]; al=a[:sub.shape[0],:sub.shape[1],3:4]*alpha
    fr[y:y+hh,x:x+ww]=sub*(1-al)+a[:sub.shape[0],:sub.shape[1],2::-1]*255*al
# audio: storm noise
sr=44100; n=int(sr*DUR); nz=np.cumsum(np.random.default_rng(1).normal(0,1,n)); nz-=np.convolve(nz,np.ones(2000)/2000,'same'); nz/=np.abs(nz).max()
tt=np.arange(n)/sr; env=0.55+0.45*np.sin(2*math.pi*tt/3.1)**2; aud=nz*env*0.6
fade=np.clip(np.minimum(tt/1.0,(DUR-tt)/1.5),0,1); aud*=fade
with wave.open('/tmp/claude-0/dl/storm.wav','wb') as wv:
    wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(sr); wv.writeframes((aud*32000).astype(np.int16).tobytes())
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i','/tmp/claude-0/dl/storm.wav','-c:v','libx264','-crf','23','-preset','slow','-pix_fmt','yuv420p','-c:a','aac','-shortest',OUT+'ebenen_test.mp4'],stdin=subprocess.PIPE)
stills={}
for fi in range(int(DUR*FPS)):
    t=fi/FPS; fr=np.zeros((H,W,3),np.float32)
    for li,((img,m),pf) in enumerate(zip(layers,par)):
        if li==1: A=M(t,pf,dy=4*K*math.sin(t*1.3),rot=0.6*math.sin(t*0.9),pivot=(760*K,380*K))
        elif li==2: A=M(t,pf,dx=6*K*math.sin(t*0.7),dy=7*K*math.sin(t*1.7+1))
        else: A=M(t,pf)
        im=cv2.warpAffine(img,A,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
        if li==0: fr=im
        else:
            mm=cv2.warpAffine(m,A,(W,H),flags=cv2.INTER_LINEAR)[...,None]; fr=fr*(1-mm)+im*mm
        if li==1:
            Amid=A
            # fire glow flicker
            c=apply(A,np.array([[500*K,270*K]]))[0]; fl=0.10+0.06*math.sin(t*9)+0.04*math.sin(t*23)
            g=np.exp(-(((xx-c[0])/520)**2+((yy-c[1])/330)**2))[...,None]
            fr=fr+g*np.array([40,150,255],np.float32)*fl
    # particles (spray/mist), drifting, front layer
    ov=np.zeros((H,W),np.float32)
    for i in range(N):
        x=(px[i]+pv[i]*t*1.6)%W; y=(py[i]-pv[i]*t*0.35+8*math.sin(t+i))%H
        cv2.circle(ov,(int(x),int(y)),int(ps[i]),float(pa[i]),-1,cv2.LINE_AA)
    ov=cv2.GaussianBlur(ov,(0,0),1.2)[...,None]; fr=fr*(1-ov)+ov*np.array([225,232,235],np.float32)
    # darken bottom for text
    tin=ease(np.clip((t-5.5)/1.5,0,1)); fr=fr*(1-0.65*tin*grad)
    # marker circle drawn on ship (follows mid layer)
    pr=np.clip((t-3.2)/1.3,0,1)
    if pr>0:
        k=max(2,int(len(ell)*ease(pr))); pts=apply(Amid,ell[:k]).astype(np.int32)
        cv2.polylines(fr,[pts],False,(30,40,235),14,cv2.LINE_AA)
    a3=np.clip((t-4.6)/0.4,0,1)
    if a3>0:
        c=apply(Amid,np.array([[575*K,180*K]]))[0]; blit(fr,T3,c[0],c[1]-60,a3)
    a1=ease(np.clip((t-6.0)/1.0,0,1)); a2=ease(np.clip((t-6.4)/1.2,0,1))
    if a1>0: blit(fr,T1,140,760+12*(1-a1),a1)
    if a2>0: blit(fr,T2,130,805+20*(1-a2),a2)
    fr=fr*vig+np.random.default_rng(fi).normal(0,3.5,(H,W,1)).astype(np.float32)
    fr=np.clip(fr,0,255).astype(np.uint8); ff.stdin.write(fr.tobytes())
    if fi in (15,150,330): cv2.imwrite(OUT+f'ebenen_frame_{fi//30:02d}s.jpg',fr,[cv2.IMWRITE_JPEG_QUALITY,88])
ff.stdin.close(); ff.wait()
# layer breakdown image
def thumb(a,m=None):
    a=a.astype(np.uint8)
    if m is not None:
        chk=((np.indices(a.shape[:2]).sum(0)//(20*K)%2)*40+60).astype(np.uint8)[...,None].repeat(3,2)
        a=(a*m[...,None]+chk*(1-m[...,None])).astype(np.uint8)
    return cv2.resize(a,(640,442))
row=np.hstack([thumb(back),np.full((442,20,3),20,np.uint8),thumb(src,m_mid*(1-m_fg)),np.full((442,20,3),20,np.uint8),thumb(src,m_fg)])
cv2.imwrite(OUT+'ebenen_aufbau.jpg',row)
