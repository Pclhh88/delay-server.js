"""Mischt die Tonspur der Testszene: Platzhalter-Stimme + synthetische Papiergeräusche
+ Platzhalter-Rhythmus (100 BPM, 1 Schlag = 15 Frames bei 25 fps).
Alles hier ist Platzhalter für Timing-Tests (keine echte Musik, keine echte Stimme).

Aufruf: python3 -I tools/build_audio.py
"""
import json, os, wave
import numpy as np

SR = 48000
FPS = 25
TOTAL_FRAMES = 980
HERE = os.path.dirname(__file__)
AUD = os.path.join(HERE, "..", "public", "audio")
rng = np.random.default_rng(1)
N = int(TOTAL_FRAMES / FPS * SR)
mix = np.zeros(N, np.float32)
music = np.zeros(N, np.float32)


def at(frame):
    return int(frame / FPS * SR)


def add(buf, sig, frame, gain=1.0):
    i = at(frame)
    j = min(N, i + len(sig))
    if i < N:
        buf[i:j] += sig[: j - i] * gain


def env(n, a=0.002, d=0.2):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
    return e.astype(np.float32)


def lowpass(x, k):
    return np.convolve(x, np.ones(k) / k, mode="same").astype(np.float32)


def noise(sec):
    return rng.normal(0, 1, int(sec * SR)).astype(np.float32)


# ---------- Geräusche ----------
def whoosh(sec=0.45):  # Papier schiebt
    n = noise(sec)
    n = n - lowpass(n, 30)  # Hochpass-artig
    t = np.linspace(0, 1, len(n))
    return n * np.sin(np.pi * t) ** 1.5 * 0.35


def tick():  # Diamant „ploppt“ auf
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 2600 * t) * env(n, 0.0005, 0.008) * 0.35).astype(np.float32)


def thud(freq=70, sec=0.5, g=1.0):  # Nadel, Stempel
    n = int(sec * SR)
    t = np.arange(n) / SR
    f = freq * (1 + 1.5 * np.exp(-t / 0.03))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.12)
    s += lowpass(noise(sec), 8) * env(n, 0.0005, 0.03) * 0.6
    return (s * g).astype(np.float32)


def flick():  # Kalenderblatt
    n = noise(0.06)
    n = n - lowpass(n, 6)
    return n * env(len(n), 0.001, 0.015) * 0.5


def scratch(sec):  # Kreide/Strich zeichnet
    n = noise(sec)
    band = lowpass(n, 4) - lowpass(n, 20)
    t = np.arange(len(n)) / SR
    am = 0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)
    return band * am * 0.25


def type_click():
    n = noise(0.03)
    return (n - lowpass(n, 5)) * env(len(n), 0.0003, 0.006) * 0.6


# ---------- Platzhalter-Rhythmus ----------
BEAT = 15  # Frames


def pluck(freq, sec=0.5):
    """Karplus-Strong-Zupfton (Pizzicato-ähnlich)."""
    n = int(sec * SR)
    p = int(SR / freq)
    buf = rng.uniform(-1, 1, p).astype(np.float32)
    out = np.zeros(n, np.float32)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.5 * (buf[i % p] + buf[(i + 1) % p]) * 0.994
    return out * env(n, 0.001, 0.25)


def kick():
    return thud(55, 0.35, 0.8)


def shaker():
    n = noise(0.05)
    return (n - lowpass(n, 3)) * env(len(n), 0.002, 0.02) * 0.12


note = {"D2": 73.42, "A2": 110.0, "D3": 146.83, "F3": 174.61, "E3": 164.81, "C3": 130.81, "A1": 55.0, "Bb2": 116.54}
plucks = {k: pluck(v) for k, v in note.items()}
pattern = ["D2", "D3", "A2", "F3", "D2", "E3", "A2", "C3"]  # Achtel
START, STOP = 54, 800
step = 0
fr = START
while fr < STOP:
    k = pattern[step % len(pattern)]
    sec = fr
    dark = fr >= 548
    name = "A1" if (dark and step % 8 == 0) else k
    add(music, plucks[name], fr, 0.55 if not dark else 0.5)
    if step % 2 == 0 and fr >= 190:  # Viertel-Kick ab Kapitel Grube
        if (step // 2) % 2 == 0:
            add(music, kick(), fr, 0.7)
    if fr >= 120:
        add(music, shaker(), fr + 3.75, 1.0)
    step += 1
    fr += BEAT / 2
# Musik bricht bei STOP hart ab (die Stille ist Teil der Inszenierung)
music[at(STOP):] = 0
mix += music * 0.55

# ---------- Geräusch-Platzierung (Frames wie in Testszene.tsx) ----------
add(mix, thud(90, 0.4, 0.6), 36)                 # Kapitelwort rastet ein
add(mix, whoosh(0.5), 52)                         # Karte wird weggezogen
add(mix, thud(140, 0.25, 0.35), 66)               # Stein landet
for i in range(150):                              # Diamanten vermehren sich
    fr = 128 + int((48 * np.log(i + 1)) / np.log(150) / 2) * 2
    add(mix, tick(), fr + rng.uniform(0, 1.5), 0.5)
add(mix, whoosh(0.6) * 0.8, 178)                  # alles fällt
add(mix, scratch(0.75), 190)                      # Hügel-Linie
add(mix, whoosh(0.5), 208)                        # Seilnetz-Foto kommt
add(mix, scratch(1.9) * 0.7, 218)                 # Seile zeichnen sich
for i in range(8):
    add(mix, type_click(), 236 + i * 0.7)         # Etikett
add(mix, whoosh(0.6), 282)                        # Foto fällt weg
add(mix, scratch(0.6), 286)                       # Hügel kippt zum Loch
add(mix, thud(60, 0.6, 0.5), 300)                 # Loch öffnet sich
add(mix, whoosh(1.2) * 0.7, 322)                  # Sturz
add(mix, thud(200, 0.2, 0.3), 354)                # Lupe
add(mix, whoosh(0.7), 398)                        # Iris
add(mix, whoosh(0.5), 418)                        # Profile
for fr in range(440, 498, 6):                     # Zerren
    add(mix, flick() * 0.6, fr)
add(mix, thud(65, 0.6, 1.1), 500)                 # Nadel
for i in range(10):
    add(mix, type_click(), 512 + i * 0.7)
add(mix, whoosh(0.7), 548)                        # Split
add(mix, whoosh(0.5), 556)                        # Arbeiter-Foto
add(mix, whoosh(0.5), 628)                        # Compound
add(mix, scratch(0.6), 642)                       # Netz
for i in range(16):
    add(mix, thud(180, 0.15, 0.25), 656 + i * 2)  # Pfosten
add(mix, scratch(0.8), 678)                       # Drähte
for i in range(16):
    add(mix, flick(), 672 + i * 2)                # Kalender
add(mix, whoosh(0.4), 708)                        # Vertrag
add(mix, thud(75, 0.5, 1.0), 746)                 # Stempel
add(mix, scratch(0.3), 776)
add(mix, whoosh(1.4) * 0.5, 918)                  # Vorhang
# leises Raumrauschen in der Stille
room = lowpass(noise(TOTAL_FRAMES / FPS - 32), 40) * 0.01
add(mix, room, 800)

# ---------- Stimme ----------
lines = {m["id"]: m for m in json.load(open(os.path.join(AUD, "lines.json")))}
VO = {"l01": 72, "l02": 114, "l03": 205, "l04": 278, "l05": 318, "l06": 436, "l07": 482, "l08": 566, "l09": 630, "l10": 744, "l11": 812}
for lid, fr in VO.items():
    with wave.open(os.path.join(AUD, f"{lid}.wav")) as w:
        sr = w.getframerate()
        s = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32767
    # auf 48 kHz umrechnen (linear)
    x = np.interp(np.arange(0, len(s), sr / SR), np.arange(len(s)), s).astype(np.float32)
    add(mix, x, fr, 0.95)

peak = np.max(np.abs(mix))
mix = mix / max(peak, 1e-6) * 0.89
pcm = (mix * 32767).astype(np.int16)
with wave.open(os.path.join(AUD, "mix.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("mix.wav", round(N / SR, 2), "s, peak", round(float(peak), 3))
