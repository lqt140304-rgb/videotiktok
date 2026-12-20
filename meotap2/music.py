"""Nhạc nền hộp nhạc êm, tự tổng hợp (không dùng mẫu có bản quyền) -> build/music.wav"""
import numpy as np, wave, os, json
here=os.path.dirname(os.path.abspath(__file__)); sr=44100
total=json.load(open(os.path.join(here,'build/timeline.json')))['total']+3
n=int(total*sr); out=np.zeros(n)
bpm=100; beat=60/bpm
# C maj pentatonic arpeggio over a gentle I-vi-IV-V loop
chords=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]]
def f(m): return 440*2**((m-69)/12)
def note(m,t0,dur=1.6,amp=.22):
    t=np.arange(int(dur*sr))/sr; fr=f(m)
    w=np.sin(2*np.pi*fr*t)+.35*np.sin(2*np.pi*fr*2*t)*np.exp(-t*5)+.12*np.sin(2*np.pi*fr*3*t)*np.exp(-t*8)
    w*=np.exp(-t*2.6)*(1-np.exp(-t*400))*amp
    i=int(t0*sr); out[i:i+len(w)]+=w[:max(0,n-i)] if i+len(w)<=n else w[:n-i]
B={b['id']:b['s0'] if 's0' in b else b['words'][0]['s'] for b in json.load(open(os.path.join(here,'build/timeline.json')))['beats']}
q0,q1=B['night']-.3,B['end']-.2
quiet=lambda t:q0<=t<q1
k=0
for bar in range(int(total/(4*beat))+1):
    ch=chords[bar%4]
    for j in range(8):
        t0=(bar*8+j)*beat/2
        if t0>=total: break
        m=ch[[0,1,2,1,0,2,1,2][j]]+12
        if quiet(t0) and j%2: continue
        note(m,t0,2.2 if quiet(t0) else 1.5,.2)
        if j==0: note(ch[0]-12,t0,3.0,.3)
tt=np.arange(n)/sr; g=1-.5*np.clip(np.minimum((tt-q0)/1.5,(q1-tt)/1.0),0,1); out*=g
out*= np.minimum(1,np.minimum(np.arange(n)/sr/2,(n/sr-np.arange(n)/sr)/2.5))
out=out/np.abs(out).max()*.8
with wave.open(os.path.join(here,'build/music.wav'),'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out*32767).astype('<i2').tobytes())
print('music',round(total,1),'s')
