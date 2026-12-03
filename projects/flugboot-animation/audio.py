import numpy as np, wave
SR=48000; DUR=10.0; t=np.arange(int(SR*DUR))/SR
rng=np.random.default_rng(1)
def engine(f0,ph):
    s=np.zeros_like(t)
    wob=1+0.004*np.sin(2*np.pi*0.3*t+ph)
    for k,amp in enumerate([1,0.6,0.45,0.25,0.18,0.1],1):
        s+=amp*np.sin(2*np.pi*f0*k*np.cumsum(wob)/SR+ph*k)
    # cylinder firing roughness
    s*=1+0.25*np.sin(2*np.pi*f0/2*t)
    return s
s=engine(62,0)+engine(64.5,1.3)
noise=rng.standard_normal(len(t))
# low-passed noise (wind/prop wash)
k=np.ones(40)/40; wind=np.convolve(noise,k,'same'); wind2=np.convolve(noise,np.ones(6)/6,'same')
mix=0.12*s+1.6*wind+0.25*wind2*(1+0.3*np.sin(2*np.pi*62*t))
env=np.minimum(1,np.minimum(t/0.8,(DUR-t)/0.8))
mix=mix*env; mix/=np.abs(mix).max()*1.12
L=mix; R=np.roll(mix,24)
d=(np.column_stack([L,R])*32767).astype(np.int16)
with wave.open('engine.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(d.tobytes())
