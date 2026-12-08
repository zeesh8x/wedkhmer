"""Composes the built-in background loops. Original synthesised placeholders, not traditional recordings."""
import subprocess, tempfile, wave
from pathlib import Path
import numpy as np

SR = 32000
OUT = Path(__file__).resolve().parent.parent / "frontend" / "public" / "music"
SCALE = [0, 2, 4, 7, 9]

def freq(step, base): return base * 2 ** ((SCALE[step % 5] + 12 * (step // 5)) / 12)

def note(f, dur, kind):
    t = np.arange(int(dur * SR)) / SR
    if kind == "mallet":
        w = np.sin(2*np.pi*f*t)*np.exp(-t*3.2) + .35*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*9) + .15*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*16)
    elif kind == "pluck":
        w = sum(np.sin(2*np.pi*f*h*t)*np.exp(-t*(1.6+h))/h**1.4 for h in range(1, 6))
    else:  # soft pad
        w = (np.sin(2*np.pi*f*t) + .3*np.sin(2*np.pi*f*2.003*t)) * np.minimum(t/.8, 1) * np.minimum((dur-t)/1.2, 1)
    return w * np.minimum(t/.006, 1) * np.minimum((dur-t)/.05, 1)

def compose(name, seed, bpm, base, kind, bars=12):
    rng = np.random.default_rng(seed)
    beat = 60/bpm; n = int(bars*4*beat*SR); mix = np.zeros(n)
    def add(at, w, gain):  # notes wrap round, so the loop has no seam
        i = (int(at*SR) + np.arange(len(w))) % n; np.add.at(mix, i, w*gain)
    motif = [5, 6, 7, 9, 8, 7, 5, 6]; step = 5
    for bar in range(bars):
        root = [0, 3, 4, 0][bar % 4]
        add(bar*4*beat, note(freq(root, base/2), 4*beat+1.2, "pad"), .16)
        add(bar*4*beat, note(freq(root+2, base/2), 4*beat+1.2, "pad"), .09)
        for e in range(8):
            if e % 2 and rng.random() < .35: continue
            step = motif[(bar+e) % 8] if bar % 4 < 2 else int(np.clip(step + rng.integers(-2, 3), 3, 12))
            add(bar*4*beat + e*beat/2 + rng.normal(0, .006), note(freq(step, base), 1.6, kind), .22 if e % 2 == 0 else .13)
    dry = mix.copy()
    for d, g in ((.23, .22), (.41, .14), (.67, .09)): mix += np.roll(dry, int(d*SR))*g
    mix *= .6/np.abs(mix).max()
    with tempfile.TemporaryDirectory() as tmp:
        p = Path(tmp)/"a.wav"
        with wave.open(str(p), "wb") as f:
            f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((mix*32767).astype("<i2").tobytes())
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(p), "-b:a", "96k", str(OUT/f"{name}.mp3")], check=True)

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    compose("morning-blessing", 3, 84, 262, "mallet")
    compose("lotus-pond", 8, 66, 220, "pluck")
    compose("golden-evening", 21, 96, 247, "mallet")
