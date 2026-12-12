import sys, subprocess, numpy as np, json
# Nutzung: python3 -I tools/motion_metrics.py VIDEO FPS STILL_SCHWELLE  (Bewegungsenergie, Schnitte, Stillstand, Palette)
src, fps_out = sys.argv[1], sys.argv[2]
W,H=160,90
p = subprocess.run(["ffmpeg","-v","error","-i",src,"-vf",f"scale={W}:{H}","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True)
a = np.frombuffer(p.stdout,np.uint8).reshape(-1,H,W,3).astype(np.float32)
fps=float(fps_out)
g = a.mean(3)
d = np.abs(np.diff(g,axis=0)).mean((1,2))  # motion energy
# histogram-correlation cut detection
def hist(f):
    h=np.histogramdd(f.reshape(-1,3)//32,bins=(8,8,8),range=((0,8),)*3)[0].ravel(); return h/h.sum()
hs=[hist(f) for f in a]
hd=np.array([0.5*np.abs(hs[i+1]-hs[i]).sum() for i in range(len(hs)-1)])
t=np.arange(1,len(a))/fps
cuts=[round(float(t[i]),2) for i in range(len(hd)) if hd[i]>0.35 and (i==0 or hd[i]>hd[i-1]) and (i+1>=len(hd) or hd[i]>=hd[i+1])]
# still = motion < 0.6 grey levels
still = d<float(sys.argv[3])
# run lengths
runs=[];cur=still[0];n=0
for s in still:
    if s==cur:n+=1
    else: runs.append((bool(cur),n/fps));cur=s;n=1
runs.append((bool(cur),n/fps))
sr=[r for s,r in runs if s and r>=0.3]; mr=[r for s,r in runs if not s and r>=0.1]
# per-second motion profile
sec=[round(float(d[int(i*fps):int((i+1)*fps)].mean()),2) for i in range(int(len(d)/fps))]
# palette via kmeans-lite on downsampled pixels
px=a[::6,::4,::4].reshape(-1,3)
rng=np.random.default_rng(0); C=px[rng.choice(len(px),8)]
for _ in range(20):
    lab=((px[:,None]-C[None])**2).sum(2).argmin(1)
    C=np.array([px[lab==k].mean(0) if (lab==k).any() else C[k] for k in range(8)])
cnt=np.bincount(lab,minlength=8)/len(lab)
pal=sorted([('#%02x%02x%02x'%tuple(int(v) for v in c),round(float(w),3)) for c,w in zip(C,cnt)],key=lambda x:-x[1])
# saturation share
mx=a.max(3);mn=a.min(3);sat=((mx-mn)/(mx+1e-6))
print(json.dumps(dict(frames=len(a),cuts=cuts,n_cuts=len(cuts),
 still_share=round(float(still.mean()),3),still_runs_mean=round(float(np.mean(sr)),2),still_runs_n=len(sr),
 still_runs_long=[round(x,2) for x in sorted(sr)[-8:]],move_runs_mean=round(float(np.mean(mr)),2),
 motion_per_sec=sec,palette=pal,mean_sat=round(float(sat.mean()),3),mean_luma=round(float(g.mean()),1))))
