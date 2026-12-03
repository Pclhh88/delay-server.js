import cv2,numpy as np
a=cv2.imread('plane.png',cv2.IMREAD_UNCHANGED)
H,W=a.shape[:2]
hsv=cv2.cvtColor(a[...,:3],cv2.COLOR_BGR2HSV)
s=hsv[...,1].astype(int); v=hsv[...,2].astype(int); al=a[...,3].astype(int)
yy,xx=np.mgrid[:H,:W]
PROPS=[dict(c=(370,493),a=170,b=118,sp=22),dict(c=(808,515),a=180,b=128,sp=23)]
cand=np.zeros((H,W),bool); ell=np.zeros((H,W),bool)
for p in PROPS:
    cx,cy=p['c']; ang=np.deg2rad(8)
    dx,dy=xx-cx,yy-cy
    u= dx*np.cos(ang)+dy*np.sin(ang); w=-dx*np.sin(ang)+dy*np.cos(ang)
    inell=(u/p['b'])**2+(w/p['a'])**2<1
    sp=dx**2+dy**2<(p['sp']+30)**2
    ell|=inell
    cand|=inell&~sp&((al<240)|((s<18)&(v>100)&(v<235)))
cand=cv2.morphologyEx(cand.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
n,lab,st,_=cv2.connectedComponentsWithStats(cand)
keep=np.zeros((H,W),np.uint8)
for i in range(1,n):
    comp=lab==i
    if (al[comp]<200).sum()>30: keep[comp]=1
keep=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8))
keep=cv2.dilate(keep,np.ones((3,3),np.uint8))&ell.astype(np.uint8)
alp=a[...,3].copy(); alp[keep>0]=0
# soften edge of removal
soft=cv2.GaussianBlur((keep>0).astype(np.float32),(5,5),0)
alp=(alp*(1-soft*(keep==0))).astype(np.uint8)
out=a.copy(); out[...,3]=alp
cv2.imwrite('clean.png',out)
f=alp[...,None]/255.; comp=(a[...,:3]*f+255*(1-f)).astype(np.uint8)
cv2.imwrite('clean_view.png',np.hstack([comp[300:680,220:560],comp[300:680,650:990]]))
# remove islands inside prop ellipses not connected to the main plane body
solid=(alp>15).astype(np.uint8)
n,lab,st,_=cv2.connectedComponentsWithStats(solid,connectivity=8)
big=1+np.argmax(st[1:,cv2.CC_STAT_AREA])
ell2=cv2.dilate(ell.astype(np.uint8),np.ones((61,61),np.uint8))>0
isl=(lab!=big)&(lab>0)&ell2
alp[isl]=0
# faint residual haze in sky inside ellipse
alp[ell&(alp<60)]=0
out[...,3]=alp; cv2.imwrite('clean.png',out)
f=alp[...,None]/255.; comp=(a[...,:3]*f+255*(1-f)).astype(np.uint8)
cv2.imwrite('clean_view.png',np.hstack([comp[300:680,220:560],comp[300:680,650:990]]))
