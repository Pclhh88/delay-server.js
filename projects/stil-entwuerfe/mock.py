import numpy as np, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps, ImageEnhance
W,H=1920,1080
D='/tmp/claude-0/dl/'; F='/tmp/claude-0/fonts/'
OUT='/home/user/delay-server.js/projects/stil-entwuerfe/'
turner=Image.open(D+'the_shipwreck_of_the_minotaur.jpg').convert('RGB')
scream=Image.open(D+'the_scream.jpg').convert('RGB')
def font(n,s,w=None):
    f=ImageFont.truetype(F+n,s)
    if w:
        try: f.set_variation_by_axes([w] if 'Playfair' in n else [14,w])
        except Exception: pass
    return f
SERIF=lambda s,w=700: font('PlayfairDisplay.ttf',s,w)
SANS=lambda s,w=700: font('Inter.ttf',s,w)
MARK=lambda s: font('PermanentMarker-Regular.ttf.ttf',s)
def cover(img,w,h,cx=.5,cy=.5,zoom=1.0):
    s=max(w/img.width,h/img.height)*zoom; im=img.resize((int(img.width*s)+1,int(img.height*s)+1),Image.LANCZOS)
    x=int((im.width-w)*cx); y=int((im.height-h)*cy); return im.crop((x,y,x+w,y+h))
def grain(img,amt=10,seed=1):
    r=np.random.default_rng(seed); a=np.asarray(img).astype(np.int16)
    n=r.normal(0,amt,a.shape[:2])[...,None]; return Image.fromarray(np.clip(a+n,0,255).astype(np.uint8))
def vignette(img,strength=.6):
    y,x=np.mgrid[0:img.height,0:img.width]; d=np.sqrt(((x-img.width/2)/(img.width/2))**2+((y-img.height/2)/(img.height/2))**2)
    m=np.clip(1-strength*np.clip(d-.3,0,None)**1.5,0,1)[...,None]
    return Image.fromarray((np.asarray(img)*m).astype(np.uint8))
# --- hand-drawn tools ---
def marker_path(dr,pts,col,width,seed=0,jit=2.5):
    r=random.Random(seed)
    for i in range(len(pts)-1):
        (x0,y0),(x1,y1)=pts[i],pts[i+1]
        n=max(2,int(math.hypot(x1-x0,y1-y0)/3))
        for k in range(n):
            t=k/n; x=x0+(x1-x0)*t+r.uniform(-jit,jit)*.3; y=y0+(y1-y0)*t+r.uniform(-jit,jit)*.3
            w=width*(0.85+0.15*math.sin(i*0.3+k*0.05)); dr.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=col)
def rough_ellipse(cx,cy,rx,ry,seed=0,turns=1.12,start=-0.6):
    r=random.Random(seed); pts=[]; N=160
    ph=[r.uniform(0,6.28) for _ in range(3)]
    for i in range(N+1):
        a=start+turns*2*math.pi*i/N
        k=1+0.04*math.sin(3*a+ph[0])+0.03*math.sin(5*a+ph[1])+0.05*(i/N)
        pts.append((cx+rx*k*math.cos(a),cy+ry*k*math.sin(a)))
    return pts
def spray(layer,pts,col,width,seed=0,drips=True,density=1.0):
    r=np.random.default_rng(seed); dr=ImageDraw.Draw(layer)
    core=Image.new('L',layer.size,0); dc=ImageDraw.Draw(core)
    marker_path(dc,pts,255,width,seed,jit=1)
    core=core.filter(ImageFilter.GaussianBlur(width*0.12))
    # overspray dots
    sp=Image.new('L',layer.size,0); ds=ImageDraw.Draw(sp)
    for i in range(len(pts)-1):
        (x0,y0),(x1,y1)=pts[i],pts[i+1]; L=math.hypot(x1-x0,y1-y0)
        for _ in range(int(L*width*0.08*density)):
            t=r.random(); x=x0+(x1-x0)*t+r.normal(0,width*0.9); y=y0+(y1-y0)*t+r.normal(0,width*0.9)
            s=r.uniform(0.5,1.8); ds.ellipse((x-s,y-s,x+s,y+s),fill=int(r.uniform(60,200)))
    if drips:
        for _ in range(max(1,len(pts)//3)):
            i=r.integers(0,len(pts)); x,y=pts[i]; x+=r.normal(0,width*.2); L=r.uniform(width*1.5,width*7); w=r.uniform(width*.12,width*.25)
            dc.line((x,y,x,y+L),fill=255,width=int(w)); dc.ellipse((x-w*.8,y+L-w*.8,x+w*.8,y+L+w*.8),fill=255)
    a=np.maximum(np.asarray(core),np.asarray(sp)).astype(np.uint8)
    col_l=Image.new('RGBA',layer.size,col+(0,)); col_l.putalpha(Image.fromarray(a))
    layer.alpha_composite(col_l)
def shadow_paste(base,img,xy,blur=25,off=(0,18),op=110):
    sh=Image.new('RGBA',base.size,(0,0,0,0)); m=Image.new('L',img.size,op)
    sh.paste((0,0,0,255),(xy[0]+off[0],xy[1]+off[1]),m); sh=sh.filter(ImageFilter.GaussianBlur(blur))
    base.alpha_composite(sh); base.paste(img,xy)
def text(dr,xy,s,f,fill,anchor='la',spacing=0):
    if spacing:
        x,y=xy
        for ch in s: dr.text((x,y),ch,font=f,fill=fill,anchor=anchor); x+=dr.textlength(ch,font=f)+spacing
    else: dr.text(xy,s,font=f,fill=fill,anchor=anchor)
RED=(228,38,32); NEON=(255,92,0); GOLD=(201,164,92)

# ===== 1 Museum-Minimal =====
def m1():
    bg=Image.new('RGBA',(W,H),(238,233,224,255))
    p=cover(turner,1000,690); fr=Image.new('RGB',(1040,730),(30,26,22)); fr.paste(p,(20,20))
    shadow_paste(bg,fr,(130,175))
    lay=Image.new('RGBA',(W,H),(0,0,0,0)); dr=ImageDraw.Draw(lay)
    marker_path(dr,rough_ellipse(130+20+430,175+20+250,190,120,seed=3),RED+(255,),11)
    bg.alpha_composite(lay); d=ImageDraw.Draw(bg)
    text(d,(1240,180),'IMMOBILIEN · FOLGE 01',SANS(26,600),(120,110,100),spacing=4)
    for i,l in enumerate(['Wie eine','Blase','platzt.']): text(d,(1240,240+i*150),l,SERIF(140,800),(28,24,20))
    text(d,(1244,770),'Und wer am Ende',SANS(40,400),(70,62,55)); text(d,(1244,822),'die Rechnung bezahlt.',SANS(40,400),(70,62,55))
    text(d,(130,935),'J. M. W. Turner, Schiffbruch der Minotaurus, um 1810',SANS(22,400),(130,120,110))
    return grain(bg.convert('RGB'),5)
# ===== 2 Graffiti / Defaced =====
def m2():
    p=ImageEnhance.Brightness(cover(turner,W,H,.5,.45)).enhance(.8).convert('RGBA')
    lay=Image.new('RGBA',(W,H),(0,0,0,0))
    spray(lay,rough_ellipse(1420,500,300,190,seed=8,turns=1.08),NEON,26,seed=1)
    spray(lay,[(300,250),(560,520)],NEON,30,seed=2); spray(lay,[(560,250),(300,520)],NEON,30,seed=3)
    
    p.alpha_composite(lay); d=ImageDraw.Draw(p)
    t=Image.new('RGBA',(1400,400),(0,0,0,0)); dt=ImageDraw.Draw(t)
    dt.text((10,10),'PLATZT.',font=MARK(250),fill=(250,250,245,255))
    t=t.rotate(6,resample=Image.BICUBIC,expand=True); p.alpha_composite(t,(110,560))
    tag=Image.new('RGBA',(520,170),(0,0,0,0)); dg=ImageDraw.Draw(tag)
    dg.rounded_rectangle((0,0,519,169),18,fill=(250,247,238,255)); dg.text((40,25),'-38 %',font=MARK(110),fill=RED)
    tag=tag.rotate(-8,expand=True,resample=Image.BICUBIC); p.alpha_composite(tag,(1330,90))
    return grain(p.convert('RGB'),8)
# ===== 3 Cut & Collage =====
def m3():
    bg=Image.new('RGBA',(W,H),(246,200,40,255))
    # halftone dots
    d=ImageDraw.Draw(bg)
    for y in range(0,H,28):
        for x in range(0,W,28):
            r=max(0,4.5-3.5*(x/W)); d.ellipse((x-r,y-r,x+r,y+r),fill=(232,180,20))
    frag=cover(scream,760,980,.5,.62,zoom=1.15)
    m=Image.new('L',frag.size,0); dm=ImageDraw.Draw(m); rr=random.Random(4)
    poly=[(0,0)]+[(x,rr.uniform(0,18)) for x in range(0,761,25)]+[(760,0)]
    pts=[(rr.uniform(0,16),0)]+[(760-rr.uniform(0,16),y) for y in range(0,981,25)]+[(x,980-rr.uniform(0,16)) for x in range(760,-1,-25)]+[(rr.uniform(0,16),y) for y in range(980,-1,-25)]
    dm.polygon(pts,fill=255)
    paper=Image.new('RGB',(800,1020),(250,246,236)); pm=Image.new('L',(800,1020),0); ImageDraw.Draw(pm).polygon([(x+20,y+20) for x,y in pts]+[],fill=0)
    fragA=frag.convert('RGBA'); fragA.putalpha(m)
    holder=Image.new('RGBA',(820,1040),(0,0,0,0)); ImageDraw.Draw(holder).polygon([(x*1.03+8,y*1.02+8) for x,y in pts],fill=(250,246,236,255))
    holder.alpha_composite(fragA,(22,20)); holder=holder.rotate(-3,expand=True,resample=Image.BICUBIC)
    sh=Image.new('RGBA',(W,H),(0,0,0,0)); s=Image.new('RGBA',holder.size,(0,0,0,0)); s.putalpha(holder.split()[3].point(lambda v:v*0.45))
    sh.alpha_composite(s,(150,40+22)); sh=sh.filter(ImageFilter.GaussianBlur(18)); bg.alpha_composite(sh); bg.alpha_composite(holder,(130,30))
    # flat coffee cup in hand area
    cup=Image.new('RGBA',(200,260),(0,0,0,0)); dc=ImageDraw.Draw(cup)
    dc.polygon([(20,40),(180,40),(160,250),(40,250)],fill=(250,250,250,255),outline=(20,20,20,255),width=6)
    dc.rectangle((10,20,190,48),fill=(30,30,30,255)); dc.rectangle((32,110,168,170),fill=RED+(255,))
    cup=cup.rotate(8,expand=True,resample=Image.BICUBIC); bg.alpha_composite(cup,(470,700))
    d=ImageDraw.Draw(bg)
    text(d,(1020,120),'4,90 €',SERIF(230,900),(20,18,16))
    text(d,(1030,450),'FÜR EINEN',SANS(78,900),(20,18,16)); text(d,(1030,540),'KAFFEE?',SANS(78,900),(20,18,16))
    # tape label
    tape=Image.new('RGBA',(820,120),(255,255,255,0)); dt=ImageDraw.Draw(tape); dt.rectangle((0,0,819,119),fill=(250,248,240,235))
    dt.text((30,18),'Wem die Autobahn gehört',font=MARK(58),fill=RED); tape=tape.rotate(3,expand=True,resample=Image.BICUBIC)
    bg.alpha_composite(tape,(1020,700))
    return grain(bg.convert('RGB'),7)
# ===== 4 Dark Luxury =====
def m4():
    bg=Image.new('RGB',(W,H),(10,9,8))
    p=cover(turner,1300,H,.5,.5,zoom=1.05)
    a=np.asarray(p).astype(float); x=np.linspace(0,1,1300)[None,:,None]; m=np.clip((x-0.0)/0.35,0,1)**1.4
    y=np.linspace(0,1,H)[:,None,None]; m=m*np.clip(1-np.abs(y-.5)*0.9,0,1)
    bg.paste(Image.fromarray((a*m+10*(1-m)).astype(np.uint8)),(620,0))
    bg=vignette(bg,.5).convert('RGBA'); d=ImageDraw.Draw(bg)
    d.line((140,300,250,300),fill=GOLD,width=3)
    text(d,(140,330),'DIE GESCHICHTE EINES CRASHS',SANS(26,500),GOLD,spacing=5)
    for i,l in enumerate(['Als das Geld','unterging']): text(d,(132,400+i*130),l,SERIF(120,500),(240,234,222))
    text(d,(140,700),'Wie aus dem sichersten Investment',SANS(34,300),(170,160,148)); text(d,(140,746),'der Welt ein Schiffbruch wurde.',SANS(34,300),(170,160,148))
    lab=Image.new('RGBA',(330,70),RED+(255,)); ImageDraw.Draw(lab).text((22,12),'2008',font=SANS(40,800),fill=(255,255,255)); bg.alpha_composite(lab,(140,850))
    return grain(bg.convert('RGB'),6)
# ===== 5 Swiss overpaint (Minimal-Infografik) =====
def m5():
    p=ImageOps.grayscale(cover(turner,W,H,.5,.5)).convert('RGB'); p=ImageEnhance.Contrast(p).enhance(1.1)
    col=cover(turner,W,H,.5,.5); p=Image.blend(p,col,.25).convert('RGBA')
    d=ImageDraw.Draw(p)
    blk=Image.new('RGBA',(W,H),(0,0,0,0)); db=ImageDraw.Draw(blk); db.rectangle((0,0,700,H),fill=RED+(255,)); p.alpha_composite(blk)
    # grid lines
    for gx in range(760,W,160): d.line((gx,120,gx,960),fill=(255,255,255,60),width=1)
    # chart: rises then crashes into the wave
    xs=np.linspace(780,1800,60); ys=[]
    for i,x in enumerate(xs):
        t=i/59; ys.append(820-520*(t**1.6) if t<.72 else 820-520*(.72**1.6)+ ((t-.72)/.28)**0.8*230)
    pts=list(zip(xs,ys)); d.line(pts,fill=(255,255,255),width=8,joint='curve')
    pk=pts[int(.72*59)]; d.ellipse((pk[0]-16,pk[1]-16,pk[0]+16,pk[1]+16),fill=(255,255,255))
    text(d,(pk[0]-10,pk[1]-70),'Höchststand',SANS(30,600),(255,255,255),anchor='ra')
    d.line((760,960,1840,960),fill=(255,255,255),width=3)
    for i,yr in enumerate(['2000','2002','2004','2006','2008']): text(d,(780+i*255,980),yr,SANS(26,500),(255,255,255))
    text(d,(80,120),'01',SANS(40,800),(255,255,255))
    for i,l in enumerate(['WIE','EINE','BLASE','PLATZT']): text(d,(76,330+i*125),l,SANS(130,900),(255,255,255))
    text(d,(80,900),'Hauspreise USA, schematisch',SANS(26,400),(255,225,220))
    return grain(p.convert('RGB'),5)
names=['1_museum_minimal','2_graffiti','3_collage','4_dark_luxury','5_minimal_infografik']
ims=[m1(),m2(),m3(),m4(),m5()]
for n,im in zip(names,ims): im.save(OUT+n+'.jpg',quality=90)
# overview
th=[im.resize((960,540)) for im in ims]; ov=Image.new('RGB',(1920+30,540*3+40),(20,20,20))
for i,t in enumerate(th): ov.paste(t,((i%2)*(960+30),(i//2)*(540+20)))
ov.save(OUT+'0_uebersicht.jpg',quality=85)
