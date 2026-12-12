# Nutzung: python3 -I tools/motion_audio_xcorr.py VIDEO FPS
# Korrelation zwischen Bildbewegung (Frame-Differenz) und Audio-Onsetstärke; bester Versatz in Frames.
import sys, subprocess, numpy as np
src, fps = sys.argv[1], float(sys.argv[2]); W,H=160,90
g = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",src,"-vf",f"scale={W}:{H}","-f","rawvideo","-pix_fmt","gray","-"],capture_output=True).stdout,np.uint8).reshape(-1,H,W).astype(np.float32)
m = np.abs(np.diff(g,axis=0)).mean((1,2)); m = np.diff(m, prepend=m[0]).clip(0)  # Bewegungs-Einsatz
sr=22050; a=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",src,"-ac","1","-ar",str(sr),"-f","f32le","-"],capture_output=True).stdout,np.float32)
hop=int(sr/fps); n=len(a)//hop; fr=a[:n*hop].reshape(n,hop)
sp=np.log1p(np.abs(np.fft.rfft(fr*np.hanning(hop),axis=1))); fl=np.maximum(np.diff(sp,axis=0),0).sum(1)
L=min(len(m),len(fl)); m=m[:L]; fl=fl[:L]
z=lambda x:(x-x.mean())/x.std()
res={k:float(np.mean(z(m)[max(0,k):L+min(0,k)]*z(fl)[max(0,-k):L-max(0,k)])) for k in range(-6,7)}
best=max(res,key=res.get)
rng=np.random.default_rng(0); null=[float(np.mean(z(m)*np.roll(z(fl),rng.integers(48,L-48)))) for _ in range(200)]
print(f"r(0)={res[0]:.3f} best_lag={best} r={res[best]:.3f} null95={np.percentile(null,95):.3f}")
