"""New trailer narration, acted by VoxCPM2 in the voice of the synthetic narrator of the game.
Setup: uv pip install mlx-audio mlx-whisper soundfile scipy "numba>=0.61"   Usage: python narrate.py <project folder> <out dir> [lines.json]      lines.json: {"id": ["how to say it", "text"]}"""
import glob, json, os, re, subprocess, sys
from difflib import SequenceMatcher
import numpy as np, soundfile as sf, mlx.core as mx
from mlx_audio.tts.utils import load
from pathlib import Path
R=sys.argv[1]; O=sys.argv[2]; os.makedirs(O,exist_ok=True); ref=f"{O}/ref.wav"
subprocess.run(["ffmpeg","-v","error","-y","-i",f"{R}/public/audio/voice/in_isle.nar.mp3","-ac","1","-ar","16000",ref],check=True)
L={
 "v_couriers":("amused storyteller, light","Danae and Nikos deliver the parcels. All of them. Mostly in one piece."),
 "v_nosender":("quiet storyteller, uneasy, slow","Then came one, with no sender."),
 "v_sun":("grave storyteller, slow","They put out the sun."),
 "v_army":("grave storyteller, dry","The army was running out of soldiers. So it hired two couriers."),
 "v_island":("grave storyteller, building, determined","One island. Two heroes. And a night that will not end."),
 "v_title":("grave storyteller, slow, low","Nyktomachia. The night has come for us."),
 "v_title2":("grave storyteller, slow, low","The night has come for us."),
}
if len(sys.argv)>3: L={k:tuple(v) for k,v in json.load(open(sys.argv[3])).items()}
p="mlx-community/VoxCPM2-8bit"
m=load(p); sr=m.sample_rate; print("loaded",sr,flush=True)
for k,(note,text) in L.items():
  for seed in range(4):
    mx.random.seed(seed+11); good=len(text)/14.5
    a=np.concatenate([np.asarray(r.audio,dtype=np.float32).reshape(-1) for r in m.generate(text=f"({note}){text}",ref_audio=ref,max_tokens=int(good*16)+50)])
    i=np.where(np.abs(a)>.02*np.abs(a).max())[0]; a=a[max(0,i[0]-sr//25):i[-1]+sr//6]
    sf.write(f"{O}/{k}.{seed}.wav",a,sr); print(k,seed,round(len(a)/sr,2),flush=True)
import mlx_whisper
from scipy.signal import resample_poly
for k,(n,text) in L.items():
  for seed in range(4):
    a,s=sf.read(f"{O}/{k}.{seed}.wav"); h=mlx_whisper.transcribe(resample_poly(a,1,s//16000).astype(np.float32),path_or_hf_repo="mlx-community/whisper-large-v3-turbo-q4",language="en",temperature=0.0)["text"].strip()
    q=lambda t:re.sub(r"[^a-z]","",t.lower()); print(k,seed,round(len(a)/s,2),round(SequenceMatcher(None,q(text),q(h)).ratio(),2),h,flush=True)
