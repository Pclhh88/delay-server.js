"""Weißen Hintergrund freistellen: fast-weiße Fläche, die den Bildrand berührt -> transparent.
Aufruf: python3 build/freistellen.py bild.png [schwelle=232]  ->  bild_frei.png"""
import sys, numpy as np, cv2
src=sys.argv[1]; thr=int(sys.argv[2]) if len(sys.argv)>2 else 232
im=cv2.imread(src); g=im.min(2)
white=(g>=thr).astype(np.uint8)
n,lab=cv2.connectedComponents(white,connectivity=4)
edge=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
bg=np.isin(lab,list(edge)).astype(np.float32)
# weicher Rand: leicht erodieren + Weichzeichnen, halbhelle Kanten anteilig
bg=cv2.morphologyEx(bg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
a=1-cv2.GaussianBlur(bg,(0,0),1.2)
soft=np.clip((255-g.astype(np.float32))/(255-thr+20),0,1)
a=np.where(bg>0.5,np.minimum(a,soft),a)
# weißen Saum aus der Farbe herausrechnen
c=im.astype(np.float32)/255; al=np.clip(a,1e-3,1)[...,None]
c=np.clip((c-(1-al))/al,0,1)
out=np.dstack([c*255,a*255]).astype(np.uint8)
cv2.imwrite(src[:-4]+'_frei.png',out); print(src[:-4]+'_frei.png', 'Hintergrund %.0f %%'%(bg.mean()*100))
