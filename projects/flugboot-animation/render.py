import cv2, numpy as np, subprocess, wave, math, sys
rng=np.random.default_rng(7)
W,H,FPS,DUR=1920,1080,30,10.0
NF=int(FPS*DUR)
plane=cv2.imread('clean.png',cv2.IMREAD_UNCHANGED).astype(np.float32)/255.
PH,PW=plane.shape[:2]
# ---------- propeller ----------
PROPS=[dict(c=(370,493),a=158,b=108,sp=21,ph=0.0,spd=1.0),
       dict(c=(808,515),a=170,b=118,sp=22,ph=0.7,spd=1.04)]
TILT=np.deg2rad(8)
D=420; R=D/2
yy,xx=np.mgrid[:D,:D].astype(np.float32)
px,py=(xx-R+.5)/R,(yy-R+.5)/R
rr=np.sqrt(px**2+py**2); phi=np.degrees(np.arctan2(py,px))
def blade_halfwidth(r):  # in unit radius
    return np.where(r<0.18,0.0, 0.055+0.05*np.sin(np.clip((r-0.18)/0.82,0,1)*np.pi*0.8))
hw=np.degrees(np.arctan2(blade_halfwidth(rr),np.maximum(rr,1e-3)))
inside=(rr<1.0)&(rr>0.16)
edge=np.clip((1.0-rr)*R/2.0,0,1)
def prop_sprite(theta):
    lag=(theta-phi)%120.0          # degrees behind the leading edge
    S=150.0                          # motion-blur sweep
    core=lag<2*hw
    trail=np.clip(1-(lag-2*hw)/S,0,1)**2
    a_bl=np.where(core,0.42,0.30*trail)
    a_haze=0.10+0.05*rr
    alpha=np.clip(a_bl+a_haze,0,1)*inside*edge
    tip=(rr>0.86)
    col=np.empty((D,D,3),np.float32)
    col[:]= (0.30,0.30,0.32)                     # BGR dark grey blades
    col=np.where(core[...,None],col,np.array([0.62,0.63,0.66],np.float32))  # light haze
    col=np.where((tip&core)[...,None],np.array([0.25,0.70,0.85],np.float32),col)  # yellow tips
    ring=tip*(0.05+0.18*trail)
    col=np.where((tip&~core)[...,None],np.array([0.45,0.66,0.76],np.float32),col)
    alpha=np.where(tip&~core,np.maximum(alpha,ring*edge),alpha)
    return np.dstack([col,alpha])
def ell_affine(p):
    cx,cy=p['c']
    emin=np.array([math.cos(TILT),math.sin(TILT)]); emaj=np.array([-math.sin(TILT),math.cos(TILT)])
    # sprite pixel (u,v) -> unit (u-R)/R ; dest = c + x*b*emin + y*a*emaj
    A=np.column_stack([emin*p['b']/R, emaj*p['a']/R])
    t=np.array([cx,cy])-A@np.array([R,R])
    return np.hstack([A,t[:,None]]).astype(np.float32)
for p in PROPS:
    p['M']=ell_affine(p)
    cx,cy=p['c']; r=p['sp']+2
    m=np.zeros((PH,PW),np.float32); cv2.circle(m,(cx,cy),r,1.0,-1,cv2.LINE_AA)
    m=cv2.GaussianBlur(m,(5,5),0)
    p['spin']=m
def over(dst,src):  # premult-free RGBA float over
    a=src[...,3:4]; out=dst.copy()
    oa=a+dst[...,3:4]*(1-a)
    out[...,:3]=(src[...,:3]*a+dst[...,:3]*dst[...,3:4]*(1-a))/np.maximum(oa,1e-6)
    out[...,3:4]=oa; return out
def plane_frame(t):
    img=plane.copy()
    for p in PROPS:
        theta=(t*p['spd']*FPS*41.0+p['ph']*100)%360   # 41 deg/frame apparent advance
        spr=prop_sprite(theta)
        warped=cv2.warpAffine(spr,p['M'],(PW,PH),flags=cv2.INTER_LINEAR,borderValue=(0,0,0,0))
        img=over(img,warped)
        # spinner back on top
        m=p['spin'][...,None]
        img=img*(1-m)+plane*m
    return img
# ---------- sky & clouds ----------
g=np.linspace(0,1,H)[:,None,None]
top=np.array([0.70,0.42,0.18]); bot=np.array([0.97,0.86,0.70])   # BGR
sky=(top*(1-g)**1.2+bot*(1-(1-g)**1.2))*np.ones((H,W,3))
sy,sx=np.mgrid[:H,:W]
glow=np.exp(-(((sx-1650)/700.)**2+((sy-120)/450.)**2))[...,None]
sky=np.clip(sky+glow*np.array([0.10,0.14,0.18]),0,1).astype(np.float32)
def make_cloud(w,h,n):
    c=np.zeros((h,w),np.float32)
    for _ in range(n):
        x=rng.uniform(0.25,0.75)*w; y=rng.uniform(0.45,0.65)*h
        r=rng.uniform(0.10,0.24)*min(h,w*0.5)
        cv2.circle(c,(int(x),int(y)),int(r),1.0,-1)
    c=cv2.GaussianBlur(c,(0,0),min(w,h)*0.06,borderType=cv2.BORDER_CONSTANT)
    noise=cv2.resize(rng.random((h//16+2,w//16+2)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)
    a=np.clip((c*0.9+noise*0.25-0.35)*2.2,0,1)
    a=cv2.GaussianBlur(a,(0,0),3,borderType=cv2.BORDER_CONSTANT)
    wy=np.sin(np.linspace(0,np.pi,h))[:,None]**0.5; wx=np.sin(np.linspace(0,np.pi,w))[None,:]**0.5
    a*=wy*wx
    yy=np.linspace(0,1,h)[:,None]*np.ones((1,w))
    shade=np.clip(1.02-0.22*yy**1.5,0,1)
    col=np.dstack([shade*0.99,shade*0.97,shade*0.95]).astype(np.float32)
    return np.dstack([col,a]).astype(np.float32)
LAYERS=[]
for (cnt,wr,hr,speed,yr,op,blur) in [(7,(260,420),(110,170),90,(80,700),0.55,0),
                                      (5,(500,800),(200,300),300,(120,950),0.85,0),
                                      (3,(900,1300),(350,480),1100,(780,1150),0.9,25)]:
    cl=[]
    span=W+1400
    for i in range(cnt):
        w=int(rng.uniform(*wr)); h=int(rng.uniform(*hr))
        s=make_cloud(w,h,int(rng.uniform(10,18)))
        if blur: s=cv2.blur(s,(blur,1))
        s[...,3]*=op
        cl.append(dict(s=s,x0=rng.uniform(0,span)+i*span/cnt,y=rng.uniform(*yr)-h/2))
    LAYERS.append(dict(cl=cl,speed=speed,span=span))
def blit(dst,s,x,y):
    x=int(round(x)); y=int(round(y)); h,w=s.shape[:2]
    x0,y0=max(x,0),max(y,0); x1,y1=min(x+w,W),min(y+h,H)
    if x0>=x1 or y0>=y1: return
    ss=s[y0-y:y1-y,x0-x:x1-x]; a=ss[...,3:4]
    dst[y0:y1,x0:x1]=ss[...,:3]*a+dst[y0:y1,x0:x1]*(1-a)
def draw_layer(f,L,t):
    for c in L['cl']:
        x=(c['x0']+L['speed']*t)%L['span']-c['s'].shape[1]
        blit(f,c['s'],x,c['y'])
# ---------- main ----------
SCALE=1280/PW
vig=(1-0.35*np.clip(((sx-W/2)/(W*0.75))**2+((sy-H/2)/(H*0.85))**2,0,1))[...,None].astype(np.float32)
ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
                     '-i','engine.wav','-c:v','libx264','-preset','slow','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k',
                     '-shortest','-movflags','+faststart','flugboot.mp4'],stdin=subprocess.PIPE)
only=[int(a) for a in sys.argv[1:]]
for i in range(NF):
    if only and i not in only: continue
    t=i/FPS
    f=sky.copy()
    draw_layer(f,LAYERS[0],t); draw_layer(f,LAYERS[1],t)
    pf=plane_frame(t)
    ang=1.3*math.sin(2*math.pi*t/3.9)+0.4*math.sin(2*math.pi*t/1.7)
    cx=W/2+12*math.sin(2*math.pi*t/4.7); cy=H/2+10+16*math.sin(2*math.pi*t/3.2)
    M=cv2.getRotationMatrix2D((PW/2,PH/2),ang,SCALE)
    M[0,2]+=cx-PW/2; M[1,2]+=cy-PH/2
    pw=cv2.warpAffine(pf,M,(W,H),flags=cv2.INTER_AREA if False else cv2.INTER_LINEAR,borderValue=(0,0,0,0))
    a=pw[...,3:4]; f=pw[...,:3]*a+f*(1-a)
    draw_layer(f,LAYERS[2],t)
    f=f*vig
    # fade in/out
    fade=min(1,t/0.5,(DUR-t)/0.5); f=f*fade
    out=(np.clip(f,0,1)*255).astype(np.uint8)
    if only: cv2.imwrite(f'test_{i}.png',out)
    else: ff.stdin.write(out.tobytes())
ff.stdin.close(); ff.wait()
