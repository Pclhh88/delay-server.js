"""Platzhalter-Stimme (Piper Thorsten via sherpa-onnx) für Timing-Tests. Nicht veröffentlichen.
Aufruf: python3 tools/tts_placeholder.py MODELLORDNER AUSGABEORDNER"""
import json, sys, wave, numpy as np, sherpa_onnx
md, out = sys.argv[1], sys.argv[2]
LINES = [
 "Der Kiesel ist ein Diamant.",
 "Und er ist nicht allein.",
 "In wenigen Jahren graben Zehntausende nach mehr.",
 "Aus einem Hügel wird ein Loch.",
 "So tief, dass die Menschen darin aussehen wie Ameisen.",
 "Um das Land streiten andere.",
 "Am Ende nimmt Großbritannien es sich.",
 "Die schwere Arbeit machen afrikanische Männer.",
 "Man sperrt sie in eingezäunte Lager, monatelang, solange ihr Vertrag läuft.",
 "Offiziell, damit niemand Steine stiehlt.",
 "Der Reichtum, von dem dieser Film erzählt, beginnt hinter einem Zaun.",
]
cfg = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
    vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=f"{md}/de_DE-thorsten-high.onnx",
        tokens=f"{md}/tokens.txt", data_dir=f"{md}/espeak-ng-data", length_scale=1.12),
    num_threads=4))
tts = sherpa_onnx.OfflineTts(cfg)
meta = []
for i, t in enumerate(LINES):
    a = tts.generate(t, sid=0, speed=1.0)
    s = np.array(a.samples, dtype=np.float32)
    # Stille an den Rändern abschneiden
    idx = np.where(np.abs(s) > 0.01)[0]; s = s[max(idx[0]-200,0): idx[-1]+800]
    pcm = (np.clip(s, -1, 1) * 32767).astype(np.int16)
    fn = f"{out}/l{i+1:02d}.wav"
    with wave.open(fn, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(a.sample_rate); w.writeframes(pcm.tobytes())
    meta.append({"id": f"l{i+1:02d}", "text": t, "sec": round(len(s)/a.sample_rate, 3)})
    print(meta[-1])
json.dump(meta, open(f"{out}/lines.json", "w"), ensure_ascii=False, indent=1)
