"""Cuts the recorded sounds in assets-src/sounds to length, brings them to the loudness of the others and writes public/audio/sfx. With a WAV as argument, also the boss music.
Needs NumPy and ffmpeg: python tools/audio/recorded.py [Epic Boss Battle.wav]"""
import os, subprocess, sys
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); SRC, OUT = f"{ROOT}/assets-src/sounds", f"{ROOT}/public/audio"; SR = 44100
# name: (seconds, loudness of the first tenth of a second, [recording, level] ...). `own_` is our synthesised sound underneath, for the weight that small microphones miss
SOUNDS = {
    "rifle": (0.6, 0.42, ("ar_single_near_02.wav", 1)), "rifle2": (0.6, 0.42, ("ar_single_near_01.wav", 1)), "rifle3": (0.6, 0.42, ("ar_single_near_03.wav", 1)),
    "pistol": (0.6, 0.4, ("pi_hand_single_near_03.wav", 1)), "pistol2": (0.6, 0.4, ("pi_hand_single_near_04.wav", 1)), "pistol3": (0.32, 0.4, ("pi_hand_single_near_01.wav", 1)),
    "shotgun": (1.2, 0.46, ("sg_single_near_04.wav", 1)), "shotgun2": (0.7, 0.46, ("sg_single_near_06.wav", 1)),
    "explosion": (3.2, 0.5, ("fx_exp_single_near_01.wav", 1), ("own_explosion.mp3", 0.6)), "explosion2": (2.2, 0.5, ("fx_exp_single_near_04.wav", 1), ("own_explosion.mp3", 0.7)), "explosion3": (2.2, 0.5, ("fx_exp_single_near_03.wav", 1), ("own_explosion.mp3", 0.7)),
    "crash": (0.85, 0.4, ("metal_08.ogg", 1), ("own_crash.mp3", 0.7)), "crash2": (1, 0.4, ("metal_07.ogg", 1), ("glass_05.ogg", 0.5), ("own_crash.mp3", 0.7)),
    "elephant": (1.1, 0.4, ("527845__djones__elephant-trumpets-growls.flac", 1)),
    "door": (0.5, 0.24, ("door_close_04.ogg", 1)),
}
# Loops: name: (recording, where to start, length that src/config/sounds.json repeats, channels). The end melts into the beginning, and a little of the loop is added on both sides for the silence that MP3 puts there
BEDS = {
    "cicadas": ("272169__dethrok__cicadas.wav", 2, 40, 2), "gulls": ("328807__ivolipa__harbour_seagulls_day_2.wav", 10, 45, 2), "traffic_newyork": ("214319__lazymonk__new-york-street-ambience.wav", 180, 45, 2), "traffic_paris": ("512142__lupalenzuela__paris_traffic.wav", 4, 40, 2),
    "traffic_mumbai": ("319360__rohanpp786__1mumbai-traffic.aiff", 0.3, 9.5, 2), "rain": ("167034__soundrecorder7__light-rain.wav", 1.5, 22, 2), "sandstorm": ("632771__gbayles__sandstorm-looping.mp3", 20, 45, 2),
    "jet": ("883850__qvantor__fighter-cockpit-flight-loop.wav", 0.2, 10, 1), "burner": ("104883__stoneyj__afterburner-sound.wav", 8, 22, 1), "van": ("842194__joeffl__van-engine-start-then-idle.wav", 9, 18, 1), "heavy": ("54909__qubodup__bus-motorengine-sound-loop.flac", 0.2, 10, 1),
}
# Fly-bys swell and fade by themselves: name: (recording, start, length)
PASSES = {"flyby": ("189446__qubodup__jet-plane-flyby.flac", 0, 17), "flyby2": ("395419__hhoffren__mcdonnell-douglas-fa-18-hornet-air-show-kuopio-finland.wav", 283, 14)}
# The van's starter and the moment it catches: seconds after the key is heard, length, and how much louder the starter gets than in the recording, where it is lost under the engine. VAN_START in src/entities/vehicles.ts is this length
START = ("842194__joeffl__van-engine-start-then-idle.wav", 0.95, 2.0, 5)
def cut(f, start, secs, ch): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start), "-t", str(secs), "-i", f"{SRC}/{f}", "-af", "highpass=f=35", "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float).reshape(-1, ch)
def even(x, want): return limit(x * want / np.sqrt(np.mean(x ** 2)))
def load(f):
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{SRC}/{f}", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
    e = np.array([np.abs(x[i:i + 88]).max() for i in range(0, len(x), 88)]); start = max(0, int(np.argmax(e > e.max() * 0.12)) * 88 - 44); return x[start:]  # nothing before the sound itself
def loud(x): return np.sqrt(np.mean(x[:SR // 10] ** 2))
def limit(x):  # leaves everything below 0.7 as it is and bends the rest under 0.97
    a = np.abs(x); return np.where(a > 0.7, np.sign(x) * (0.7 + 0.27 * np.tanh((a - 0.7) / 0.27)), x)
def write(x, path, rate, ch=1): subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", str(ch), "-i", "-", "-b:a", rate, path], input=x.astype(np.float32).tobytes(), check=True)

for name, (secs, want, *layers) in SOUNDS.items():
    n = int(secs * SR); mix = np.zeros(n)
    for f, level in layers: x = load(f)[:n]; mix[:len(x)] += x / loud(x) * level
    end = max(len(load(f)[:n]) for f, _ in layers); fade = int(end * 0.35); mix[end - fade:end] *= np.linspace(1, 0, fade) ** 1.5; mix = mix[:end]; mix[:44] *= np.linspace(0, 1, 44)
    gain = want / loud(mix)
    for _ in range(12): gain *= min(1.4, want / loud(limit(mix * gain)))
    write(limit(mix * min(gain, 6 * want / loud(mix))), f"{OUT}/sfx/{name}.mp3", "96k")
f, start, secs, lift = START; x = load(f)[int(start * SR):][:int(secs * SR)]; e = np.convolve(np.abs(x), np.ones(2205) / 2205, "same"); on = int(np.argmax(e > e.max() * 0.4)); k = np.ones(len(x)); k[:on] = lift; k = np.convolve(np.pad(k, 1000, mode="edge"), np.ones(2001) / 2001, "valid"); x = x * k; x[:900] *= np.linspace(0, 1, 900); m = int(0.35 * SR); x[-m:] *= np.linspace(1, 0.25, m); x[-400:] *= np.linspace(1, 0, 400); print("ignition catches after", round(on / SR, 2)); write(even(x, 0.17), f"{OUT}/sfx/ignition.mp3", "96k")
for name, (f, start, secs, ch) in BEDS.items():
    n, m, pad = int(secs * SR), int(min(1.5, secs / 8) * SR), int(0.1 * SR); x = cut(f, start, secs + m / SR + 0.05, ch)[:n + m]; assert len(x) == n + m, name; k = np.linspace(0, np.pi / 2, m)[:, None]
    x[:m] = x[:m] * np.sin(k) + x[n:] * np.cos(k); x = even(x[:n], 0.12); write(np.concatenate([x[-pad:], x, x[:pad]]), f"{OUT}/sfx/{name}.mp3", "96k", ch)
for name, (f, start, secs) in PASSES.items():
    x = cut(f, start, secs, 1); e = int(1.5 * SR); x[:e] *= np.linspace(0, 1, e)[:, None]; x[-e:] *= np.linspace(1, 0, e)[:, None]; write(even(x, 0.16), f"{OUT}/sfx/{name}.mp3", "96k")
if len(sys.argv) > 1: subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[1], "-af", "loudnorm=I=-12.5:TP=-1:LRA=11", "-ar", str(SR), "-b:a", "128k", "-map_metadata", "-1", f"{OUT}/music/boss.mp3"], check=True)
