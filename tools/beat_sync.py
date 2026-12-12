# Nutzung: python3 -I tools/beat_sync.py VIDEO METRICS_JSON
# Misst, wie nah die Schnitte (aus motion_metrics) an Audio-Onsets liegen.
import sys, subprocess, json, numpy as np
sr = 22050
a = np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-ac","1","-ar",str(sr),"-f","f32le","-"],capture_output=True).stdout, np.float32)
hop = 256; n = len(a)//hop
frames = a[:n*hop].reshape(n, hop)
spec = np.abs(np.fft.rfft(frames*np.hanning(hop), axis=1))
flux = np.maximum(np.diff(np.log1p(spec), axis=0), 0).sum(1)
flux = (flux - flux.mean())/flux.std()
t = (np.arange(len(flux))+1)*hop/sr
on = [t[i] for i in range(2,len(flux)-2) if flux[i]>1.5 and flux[i]==flux[i-2:i+3].max()]
on = np.array(on)
cuts = np.array(json.load(open(sys.argv[2]))["cuts"])
dist = np.array([np.abs(on-c).min() for c in cuts])
rng = np.random.default_rng(1); rnd = rng.uniform(0, t[-1], 2000)
rd = np.array([np.abs(on-c).min() for c in rnd])
iv = np.diff(on); 
print(json.dumps({"onsets": len(on), "onsets_per_s": round(len(on)/t[-1],2),
 "cuts": len(cuts), "cuts_within_2frames(83ms)": round(float((dist<0.084).mean()),2),
 "random_within_83ms": round(float((rd<0.084).mean()),2),
 "median_cut_to_onset_ms": int(np.median(dist)*1000), "median_random_ms": int(np.median(rd)*1000)}))
