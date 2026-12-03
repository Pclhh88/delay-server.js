"""Bereitet die Nutzer-Assets vor: Randsäume entfernen, Pinsel-Set in Einzelstriche zerlegen."""
import numpy as np, cv2, os
from PIL import Image, ImageDraw, ImageFont
A=os.path.join(os.path.dirname(__file__),'..','assets'); O=os.path.join(A,'prepared'); os.makedirs(O,exist_ok=True)
RED=np.array([197,27,21],np.float32)
def defringe(name):
    im=np.asarray(Image.open(os.path.join(A,name+'.png')).convert('RGBA')).astype(np.float32)
    a=im[...,3]/255
    core=cv2.erode((a>0.5).astype(np.uint8),np.ones((5,5),np.uint8),iterations=1)
    a2=np.minimum(a,cv2.GaussianBlur(core.astype(np.float32),(0,0),1.0))
    # Farbe am Rand aus dem Inneren ziehen (Dekontamination)
    rgb=im[...,:3]; w=core.astype(np.float32)[...,None]
    num=cv2.GaussianBlur(rgb*w,(0,0),4); den=cv2.GaussianBlur(w[...,0],(0,0),4)[...,None]+1e-4
    inner=num/den; edge=((a2>0.01)&(core==0))[...,None]
    rgb=np.where(edge,inner,rgb)
    out=np.dstack([rgb,a2*255]).clip(0,255).astype(np.uint8)
    ys,xs=np.where(out[...,3]>8); out=out[ys.min():ys.max()+1,xs.min():xs.max()+1]
    Image.fromarray(out).save(os.path.join(O,name+'.png'))
for n in ['gelehrter','bauer','ereader','smartphone','grundherr','kornsack']: defringe(n)
# Pinsel-Set
im=np.asarray(Image.open(os.path.join(A,'pinsel_set.png')).convert('RGB')).astype(np.float32)
mn=im.min(2); red=im[...,0]
alpha=np.clip((red-mn)/150,0,1)            # Rotanteil -> Deckkraft
alpha[alpha<0.06]=0
shade=np.clip(red/235,0.55,1.05)[...,None]  # Pinseltextur aus Helligkeit
rgb=np.clip(RED*shade,0,255)
BOX={'strich_lang':(30,18,1512,292),'strich_kurz':(20,318,545,585),'pfeil':(40,588,575,775),
     'kreis':(560,288,1052,778),'spritzer':(1040,380,1536,975),'unterstrich':(185,852,1092,1000)}
for nm,(x0,y0,x1,y1) in BOX.items():
    a=alpha[y0:y1,x0:x1].copy(); c=rgb[y0:y1,x0:x1]
    ys,xs=np.where(a>0.05); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]; c=c[ys.min():ys.max()+1,xs.min():xs.max()+1]
    Image.fromarray(np.dstack([c,a*255]).astype(np.uint8)).save(os.path.join(O,f'pinsel_{nm}.png'))
