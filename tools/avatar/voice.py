# After say.ps1 (pwsh say.ps1 -Out ravi): tightens the pauses, remaps the lip and word timings, warms up the sound.
# `runs` lists where each phrase starts and ends in ravi.wav, `gap` the pause after it. Update both when the words change.
import json,wave,numpy as np,subprocess
d=json.load(open('ravi.json')); k=16000/44100; w=wave.open('ravi.wav'); sr=w.getframerate(); a=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)/32768
runs=[(0.14,0.36),(1.33,2.41),(3.5,5.49),(6.77,8.71),(9.1,9.86),(10.95,12.14),(12.6,13.35),(13.51,14.87),(16.22,18.62),(19.18,20.09),(20.65,21.64),(22.05,23.62),(24.97,25.66),(26.15,27.91)]
gap=[.40,.50,.62,.20,.56,.24,.14,.66,.30,.30,.22,.68,.26]; LEAD=.75; TAIL=1.35; pad=.055
seg=[];t=LEAD
for i,(s,e) in enumerate(runs): seg.append((s-pad,e+pad,t-pad)); t+=e-s+(gap[i] if i<len(gap) else 0)
total=t+TAIL; out=np.zeros(int(total*sr)+1,np.float32)
for s,e,o in seg:
    x=a[max(0,int(s*sr)):int(e*sr)].copy(); n=int(.018*sr); x[:n]*=np.linspace(0,1,n); x[-n:]*=np.linspace(1,0,n); i=int(o*sr); out[i:i+len(x)]+=x[:len(out)-i]
def mp(u):
    for s,e,o in seg:
        if u<=e: return o+max(u-s,0) if u>=s else o
    return seg[-1][2]+(u-seg[-1][0])
vis=[[round(mp(v[0]*k),3),round(v[1],3),v[2]] for v in d['visemes']]; words=[[round(mp(x[0]*k),3),x[1]] for x in d['words']]
hop=int(sr/100); env=[float(np.sqrt((out[i:i+hop]**2).mean())) for i in range(0,len(out)-hop,hop)]
wavw=wave.open('tight.wav','wb'); wavw.setnchannels(1); wavw.setsampwidth(2); wavw.setframerate(sr); wavw.writeframes((np.clip(out,-1,1)*32767).astype(np.int16).tobytes()); wavw.close()
json.dump(dict(total=round(total,3),vis=vis,words=words,env=[round(x,4) for x in env],phr=[[round(o+pad,3),round(o+(e-s)-pad,3)] for s,e,o in seg]),open('voice.json','w'))
subprocess.run(['ffmpeg','-v','error','-y','-i','tight.wav','-af','highpass=f=75,equalizer=f=180:t=q:w=1:g=2.2,equalizer=f=420:t=q:w=1.1:g=-2.2,equalizer=f=3000:t=q:w=1.0:g=3.2,treble=g=4:f=5200,aexciter=level_in=1:level_out=1:amount=2.2:drive=6:freq=4200:ceil=15000,acompressor=threshold=-20dB:ratio=2.6:attack=8:release=140:makeup=2,aecho=0.9:0.55:23|37:0.075|0.05,loudnorm=I=-16:TP=-1.5:LRA=7','-ar','44100','-ac','1','voice.flac'],check=True)
print('total',round(total,2),'s'); print([(x[1],x[0]) for x in words if x[1] in ('Hi','Suresh','Welcome','engineer','build','agents','answer','show','person','critical','Scroll',"I'll",'built')])
