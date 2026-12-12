# Nutzung: python3 -I tools/twos_check.py VIDEO  (Anteil "auf Zweiern" animierter Bewegung)
import sys,subprocess,numpy as np
W,H=320,180
p=subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-vf",f"scale={W}:{H}","-f","rawvideo","-pix_fmt","gray","-"],capture_output=True)
g=np.frombuffer(p.stdout,np.uint8).reshape(-1,H,W).astype(np.float32)
d=np.abs(np.diff(g,axis=0)).mean((1,2))
# moving windows: rolling max over 4 frames > 3
mv=np.array([d[max(0,i-2):i+3].max()>3 for i in range(len(d))])
dup=d<0.9*np.median(d[d<2]) if (d<2).any() else d<0
print(sys.argv[1],"frames",len(g),"moving",int(mv.sum()),"dup_in_moving %.2f"%(dup[mv].mean()), "median_static_diff %.2f"%np.median(d[d<2]))
# alternation pattern: in moving, share of i where d[i] small and d[i+1] large
alt=[(d[i]<1.0 and d[i+1]>3) or (d[i]>3 and d[i+1]<1.0) for i in range(len(d)-1) if mv[i]]
print("alternation %.2f"%np.mean(alt))
