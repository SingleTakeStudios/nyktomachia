"""Records every line of src/story/lines.json (English) and lines.el.json (Greek) with VoxCPM2 (Apache-2.0), running locally.

Each character has a stock Kokoro-82M voice (Apache-2.0). Kokoro reads a short sample, and VoxCPM2 acts the lines in that voice,
following the direction for the line in directions.json: an emotion, and sometimes a sound tag such as [sigh].
Both languages share one cast, and no real person is cloned. "lead" and "partner" lines are recorded by both heroes.

Several takes are made of every line. Whisper checks the words, a speaker model checks that it is still the same character,
and pitch and loudness are compared with the direction. The best take is kept; <dir>/report-<lang>.tsv lists them.

Setup: uv venv; uv pip install mlx-audio mlx-whisper kokoro-onnx resemblyzer librosa "setuptools<81" soundfile scipy   (Apple Silicon)
Usage: python voice.py <dir with kokoro.onnx + voices-v1.0.bin> en|el [line id ...]
Clips already in the report are skipped, so an interrupted run can go on. Named lines are always recorded again.
"""
import functools, json, os, re, subprocess, sys, unicodedata, warnings
from difflib import SequenceMatcher
warnings.filterwarnings("ignore")
import librosa, mlx.core as mx, mlx_whisper, numpy as np, soundfile as sf, torch
from scipy.signal import butter, resample_poly, sosfilt
from kokoro_onnx import Kokoro
from mlx_audio.tts.utils import load
from resemblyzer import VoiceEncoder, preprocess_wav

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, "../.."); DIR, LANG = sys.argv[1:3]; want = set(sys.argv[3:])
OUT = os.path.join(ROOT, "public/audio/voice", "el" if LANG == "el" else ""); REF = os.path.join(DIR, "ref"); os.makedirs(OUT, exist_ok=True); os.makedirs(REF, exist_ok=True)
CAST = {"danae": "af_heart", "nikos": "am_michael", "nar": "bm_fable", "sol": "am_eric", "dora": "bf_emma", "sgt": "am_onyx", "prof": "bm_george", "envoy": "bf_isabella", "radio": "am_puck", "civ_f": "af_bella", "civ_m": "am_fenrir", "irini": "af_sarah", "mother": "bf_alice", "heleny": "jf_alpha", "stratos": "bm_lewis", "fotini": "bf_lily", "iordanis": "bm_daniel", "leyla": "af_kore", "vera": "af_aoede", "lali": "af_nova", "noor": "af_sky", "asha": "af_jessica", "wen": "am_echo", "haru": "am_liam", "tomo": "af_nicole", "merle": "af_alloy", "halvor": "am_santa", "eldri": "af_river", "jussara": "pf_dora", "iracema": "if_sara", "sal": "am_adam", "vinnie": "im_nicola", "colette": "ff_siwis", "thandi": "hf_alpha", "kamau": "hm_psi", "layla": "hf_beta", "ome": "ef_dora", "tak": "em_alex", "regent": "hm_omega"}
RADIO = {"dora", "sgt", "prof", "radio", "irini", "stratos", "fotini", "iordanis", "leyla", "vera", "lali", "noor", "asha", "wen", "haru", "merle", "halvor", "jussara", "iracema", "sal", "vinnie", "colette", "thandi", "kamau", "layla", "regent"}; IN_PERSON = ("rc_", "lz_", "g_", "tr_", "un_", "m3_prof", "gl_", "dl_", "fw_", "a1_meds", "ae_", "te_", "t1_hello", "t1_meds", "s1_hello", "s1_meds", "se_", "x1_hello", "x1_meds", "xe_", "i1_hello", "i1_meds", "ie_", "k1_hello", "k1_meds", "ke_", "g1_hello", "g1_meds", "ge_", "db_3", "de_", "b1_hello", "b1_meds", "bt_1", "be_", "h1_hello", "h1_meds", "h1_kite", "sl_", "sg_", "j1_hello", "j1_meds", "jw_", "je_", "ja_", "y1_hello", "y1_meds", "ye_", "yf_", "u1_hello", "u1_tea", "us_", "ue_3", "r1_hello", "r1_paint", "rf_1", "re_", "f1_hello", "f1_rope", "ff_", "fe_", "n1_hello", "n1_jacks", "n2_times", "nh_", "ne_", "l1_hello", "l1_pads", "lf_1", "le_", "p1_hello", "p1_candle", "p3_napkin", "pd_1", "pe_", "c1_hello", "c1_silk", "c2_hold", "cf_1", "ce_", "w1_hello", "w1_note", "w2_hold", "wv_", "wf_1", "we_", "e1_hello", "e1_mirrors", "es_", "er_", "e3_eld", "eb_", "e4_lay", "e4_end", "e5_eld", "e5_up", "el_1", "ee_1", "ee_2", "ee_3", "ee_4", "ee_5", "va_2", "va_4", "os_", "hp_", "ug_", "od_")  # these speakers stand in front of you
SAMPLE = "The boat leaves the harbour at seven in the morning. By noon we are out on open water, with bread, olives and a good strong wind."
LOUD = re.compile(r"shout|scream|loud|calling out|panick"); QUIET = re.compile(r"whisper|quiet|soft|low\b|sleepy|hissing")
read = lambda p: json.load(open(os.path.join(ROOT, p)))
lines, greek, notes = read("src/story/lines.json"), read("src/story/lines.el.json"), read("tools/audio/directions.json")
report = os.path.join(DIR, f"report-{LANG}.tsv"); done = {l.split("\t")[1] for l in open(report)} if os.path.exists(report) else set()
jobs = [(i, w, greek[i] if LANG == "el" else text) for i, (role, text) in lines.items() for w in (("danae", "nikos") if role in ("lead", "partner") else (role,))]
jobs = [j for j in jobs if (j[0] in want if want else f"{j[0]}.{j[1]}" not in done)]

k = None
for who, voice in CAST.items():
    if os.path.exists(f"{REF}/{who}.wav"): continue
    k = k or Kokoro(f"{DIR}/kokoro.onnx", f"{DIR}/voices-v1.0.bin")
    a, sr = k.create(SAMPLE, voice=voice, speed=1.05, lang="en-gb" if voice[0] == "b" else "en-us"); sf.write(f"{REF}/{who}.wav", a, sr)
m = load("mlx-community/VoxCPM2-8bit"); sr = m.sample_rate
torch.backends.mkldnn.enabled = False; torch_load = torch.load; torch.load = functools.partial(torch_load, weights_only=False); enc = VoiceEncoder("cpu", verbose=False); torch.load = torch_load  # an old file format: plain weights only

def pitch(a16):
    f, e = librosa.yin(a16, fmin=65, fmax=600, sr=16000), librosa.feature.rms(y=a16)[0]; n = min(len(f), len(e)); f = f[:n][e[:n] > .15 * e.max()]; return np.median(f), np.percentile(f, 85) - np.percentile(f, 15)
def ear(path): a, s = sf.read(path); return preprocess_wav(a.astype(np.float32), source_sr=s)
base = {w: (enc.embed_utterance(ear(f"{REF}/{w}.wav")), pitch(ear(f"{REF}/{w}.wav"))[0]) for w in CAST}
def voiceprint(a16):
    x = preprocess_wav(a16, source_sr=16000); x = x if len(x) > 12000 else np.resize(a16, max(len(a16), 26000))  # one-word shouts are too short by themselves
    return enc.embed_utterance(x)
def trim(a): loud = np.where(np.abs(a) > .02 * np.abs(a).max())[0]; return a[max(0, loud[0] - sr // 25): loud[-1] + sr // 8]
def plain(t): return "".join(c for c in unicodedata.normalize("NFD", t.lower().replace("ς", "σ")) if c.isalnum())
def heard(a16): return mlx_whisper.transcribe(a16, path_or_hf_repo="mlx-community/whisper-large-v3-turbo-q4", language=LANG, temperature=0.0, condition_on_previous_text=False)["text"].strip()

def take(who, text, note, seed):
    tag = " ".join(re.findall(r"\[[^\]]+\]", note)); note = re.sub(r"\s*\[[^\]]+\]", "", note); good = len(text) / 14.5
    mx.random.seed(seed); said = f"({note}){tag + ' ' if tag and seed < 3 else ''}{text}"
    a = np.concatenate([np.asarray(r.audio, dtype=np.float32).reshape(-1) for r in m.generate(text=said, ref_audio=f"{REF}/{who}.wav", max_tokens=int(good * 14) + 45)])
    if np.abs(a).max() < .01: return None
    a = trim(a); b = resample_poly(a, 1, sr // 16000).astype(np.float32); words = heard(b); right = SequenceMatcher(None, plain(text), plain(words), autojunk=False).ratio()
    length = abs(np.log((len(a) / sr + .2) / (good + .7))); same = float(voiceprint(b) @ base[who][0]); f, spread = pitch(b); up = float(np.clip(np.log2(f / base[who][1]), -1, 1))
    acted = .25 * up if LOUD.search(note) else -.12 * up - .8 * float(np.sqrt((b ** 2).mean())) if QUIET.search(note) else .06 * min(1.5, spread / 100)
    return right * 1.5 + .4 * min(same, .85) + acted - .3 * max(0, length - .5), a, words, right, same, length

for i, who, text in jobs:
    note, best, n = notes[i], None, 0
    for seed in range(1, 7):  # two takes, and more only while none of them is good enough
        t = take(who, text, note, seed); n += 1
        if t and (best is None or t[0] > best[0]): best = t
        if n >= 2 and best and best[3] > .93 and best[4] > .62 and best[5] < .75: break
    _, a, words, right, same, length = best
    if i.startswith("nw_") or who in RADIO and not i.startswith(IN_PERSON): a = np.tanh(sosfilt(butter(3, [320, 3600], "band", fs=sr, output="sos"), a / (np.abs(a).max() + 1e-6) * .5) * 2.6) * .6  # comes over the van's radio
    level = .15 if LOUD.search(note) else .085 if QUIET.search(note) else .115; g = level / np.sqrt((a ** 2).mean()); a = np.tanh(a * g * 1.05) if np.abs(a * g).max() > .92 else a * g
    wav = f"{OUT}/{i}.{who}.wav"; sf.write(wav, np.clip(a, -.98, .98), sr)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-ac", "1", "-ar", "24000", "-b:a", "56k", wav[:-3] + "mp3"], check=True); os.remove(wav)
    print(f"{right:.2f}\t{i}.{who}\tvoice {same:.2f}\t{len(a) / sr:.1f}s\t{n} takes\t{text}\t{words}", file=open(report, "a"), flush=True); mx.clear_cache()
print("done", LANG, len(jobs))
