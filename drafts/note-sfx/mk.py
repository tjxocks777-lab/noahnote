"""노트 효과음 만들기: raw/ 의 녹음(모두 CC0)을 자르고, 튀는 끝을 눌러 부드럽게 한 뒤 크기를 맞춘다."""
import subprocess,sys,numpy as np
from scipy import signal as S
from scipy.ndimage import minimum_filter1d,gaussian_filter1d
R,O=sys.argv[1:3];sr=44100;db=lambda v:10**(v/20);rng=np.random.default_rng(7)
def load(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{R}/{f}.mp3','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
def cut(x,a,b):return x[int(a*sr):int(b*sr)].copy()
def fade(x,i,o):
    n,m=int(i*sr),int(o*sr);x=x.copy();x[:n]*=np.sin(np.linspace(0,np.pi/2,n))**2;x[-m:]*=np.cos(np.linspace(0,np.pi/2,m))**2;return x
def tone(x,pts):
    f,g=zip(*pts);return S.fftconvolve(x,S.firwin2(1025,f,g,fs=sr),mode='same')
SOFT=[(0,0),(90,.1),(220,.8),(500,1),(2500,1),(4500,.6),(8000,.25),(12000,.06),(22050,0)]
def env(x,ms):return np.sqrt(S.fftconvolve(x**2,np.ones(int(ms*sr/1000))/int(ms*sr/1000),mode='same').clip(1e-14))
def even(x,over):  # 주변보다 over dB 넘게 튀는 짧은 끝만 누른다
    fast,slow=env(x,3),env(x,90);g=np.minimum(1,slow*db(over)/fast);k=int(.004*sr);return x*gaussian_filter1d(minimum_filter1d(g,k),k/3)
def loud(x):return 20*np.log10(env(S.sosfilt(S.butter(2,150,'hp',fs=sr,output='sos'),np.pad(x,4410)),60).max())
def rate(x,r):return np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),S.sosfiltfilt(S.butter(6,min(.95*sr/2,.45*sr/r),fs=sr,output='sos'),x) if r>1 else x)
def save(n,x,l,top=-11):
    x=x*db(l-loud(x));p=np.abs(x).max()
    if p>db(top):x=np.tanh(x/db(top))*db(top)
    e=env(np.pad(x,2205),3);print(f'{n:6} {len(x)/sr:.2f}s 크기 {loud(x):.1f} 꼭대기 {20*np.log10(np.abs(x).max()):.1f} 튐 {20*np.log10(np.abs(x).max()/env(np.pad(x,2205),60).max()):.1f}')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','96k',f'{O}/noah-sfx-{n}.mp3'],input=x.astype(np.float32).tobytes(),check=True)
# 책장: 넘어가는 움직임(0.62초)에 맞춘 두 가지
p=load('pages')
for n,a,b in(('page1',.04,.80),('page2',4.72,5.52)):save(n,fade(even(even(even(tone(cut(p,a,b),SOFT),5),3),2),.05,.28),-29)
# 형광펜: 실제 마커 획의 고른 부분을 잘게 겹쳐 3.4초 동안 이어지는 한 획
m=S.sosfiltfilt(S.butter(3,300,'hp',fs=sr,output='sos'),load('marker'));src=[cut(m,.34,.44),cut(m,.45,.54),cut(m,1.12,1.33)];src=[s/np.sqrt((s**2).mean()) for s in src]
L=int(3.4*sr);G=int(.08*sr);out=np.zeros(L+G);w=np.hanning(G)
for i in range(0,L,G//4):
    s=src[rng.integers(3)];o=rng.integers(0,len(s)-G);out[i:i+G]+=s[o:o+G][::rng.choice([1,-1])]*w
slow=gaussian_filter1d(rng.standard_normal(L),.09*sr);out=out[:L]/env(out[:L],45);out=even(out,3)*(1+.13*slow/slow.std()).clip(.6,1.4)   # 따닥거리지 않게 결을 고르게 편다
save('pen',fade(tone(out,[(0,0),(250,.1),(700,.8),(1500,1),(3500,.8),(6000,.28),(7500,.06),(9500,.04),(13000,.03),(22050,0)]),.03,.1),-31)
# 카드 뒤집기
c=fade(even(tone(cut(load('card'),.13,.44),SOFT),4),.03,.12);save('card',c,-28)
# 블록 놓기: 나무 책상을 톡
t=load('tap');k=int(np.abs(t).argmax());t=t[k-int(.006*sr):k+int(.16*sr)]
drop=fade(tone(t,[(0,0),(80,.4),(180,1),(900,1),(2200,.45),(5000,.1),(9000,0),(22050,0)]),.004,.1);save('drop',drop,-27)
# 카드·사진이 종이에 붙는 소리: 종이 스침 뒤에 톡
n=len(c);x=np.zeros(n+len(drop));x[:n]+=c/env(c,60).max()*.7;at=int(.13*sr);x[at:at+len(drop)]+=drop/env(drop,60).max();save('paste',fade(x,.02,.08),-28)
# 정답·오답: 나무 건반
z=load('marimba');z=z[int(np.argmax(np.abs(z)>.02)):];f0=np.fft.rfftfreq(sr*2,1/sr)[np.abs(np.fft.rfft(z[:sr*2]*np.hanning(sr*2))).argmax()];print('건반 원음',round(f0,1),'Hz')
def key(hz,d,v=1):
    y=rate(z,hz/f0)[:int(d*sr)];return v*fade(tone(y/np.abs(y).max(),[(0,0),(120,.6),(250,1),(1500,1),(3500,.35),(7000,.05),(22050,0)]),.003,d*.6)
def mix(*a):
    x=np.zeros(max(int(s*sr)+len(y) for s,y in a))
    for s,y in a:x[int(s*sr):int(s*sr)+len(y)]+=y
    return x
save('ok',mix((0,key(523.25,.5,.8)),(.095,key(783.99,.7))),-26);save('no',key(261.63,.45),-29)
# 시간이 다 됐을 때: 작은 종을 낮추어 두 번
b=load('bell2');b=rate(b[int(np.argmax(np.abs(b)>.05)):],.42);b=tone(b,[(0,0),(500,1),(2200,1),(4000,.25),(8000,.04),(22050,0)])
save('bell',mix((0,fade(b,.012,1.2)),(.42,.75*fade(b,.012,1.2)))[:int(3.4*sr)],-27)
