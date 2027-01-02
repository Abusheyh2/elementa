"""Records the voice of the classes with Kokoro (open source, Apache 2.0, runs on this computer). Run it after changing a sentence:

    pip install "torch==2.8.0" kokoro soundfile     (Python 3.10 to 3.12; also needs node and ffmpeg)
    python tools/record-voice.py

It records only sentences that are new, and writes them to src/screens/physics/classes/voice/ together with lines.js: sentence -> [file, seconds].
Another voice: change VOICE, delete the folder, and run it again. All voices: huggingface.co/hexgrad/Kokoro-82M, VOICES.md
"""
import json, re, subprocess, sys
from pathlib import Path

VOICE, SPEED = {'af_heart': 0.65, 'af_nicole': 0.35}, 0.93      # a warm voice, made softer by a breathy one
ROOT = Path(__file__).parent.parent
OUT = ROOT / 'src/screens/physics/classes/voice'
SOUND = 'bass=g=2.5:f=190,treble=g=-1.5:f=7000,loudnorm=I=-18:TP=-2:LRA=7,aresample=24000'

def main():
    OUT.mkdir(exist_ok=True); lines = OUT / 'lines.js'
    if not lines.exists(): lines.write_text('export const LINES = {};\n')
    ask = "import('./src/screens/physics/classes/list.js').then(async ({ CLASSES }) => console.log(JSON.stringify([CLASSES.flatMap((c) => c.beats.map((b, i) => [`${c.id}-${i}`, b.say])), (await import('./src/screens/physics/classes/voice/lines.js')).LINES])))"
    wanted, old = json.loads(subprocess.run(['node', '-e', ask], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
    made, todo = {}, []
    for name, text in wanted:
        if old.get(text, [''])[0] == name and (OUT / f'{name}.mp3').exists(): made[text] = old[text]
        else: todo.append((name, text))
    print(len(todo), 'to record', flush=True)
    if todo:
        import numpy as np, soundfile as sf
        from kokoro import KPipeline
        pipe = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M'); voice = sum(w * pipe.load_voice(v) for v, w in VOICE.items())
        for name, text in todo:
            say = re.sub(r'\b2 F\b', 'two F', text)
            a = np.concatenate([r.audio.numpy() for r in pipe(say, voice=voice, speed=SPEED)]); loud = np.flatnonzero(np.abs(a) > 0.01); a = a[max(0, loud[0] - 1200):loud[-1] + 3600]      # no long silence around it
            wav = OUT / f'{name}.wav'; sf.write(wav, a, 24000)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', SOUND, '-ac', '1', '-b:a', '56k', OUT / f'{name}.mp3'], check=True); wav.unlink()
            made[text] = [name, round(len(a) / 24000, 2)]; print(name, made[text][1], flush=True)
    lines.write_text('// Written by tools/record-voice.py: sentence -> [file, seconds]. Do not edit.\nexport const LINES = ' + json.dumps({t: made[t] for _, t in wanted}, ensure_ascii=False, indent=0) + ';\n')
    for f in OUT.glob('*.mp3'):
        if f.stem not in {n for n, _ in wanted}: f.unlink()

if __name__ == '__main__': sys.exit(main())
