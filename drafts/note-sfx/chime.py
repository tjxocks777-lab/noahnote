"""목표 시간을 다 채웠을 때의 알람 (v20261229-A). 사용: python3 chime.py raw폴더 낼폴더
   글로켄슈필 녹음 한 음을 높이만 바꿔 쓴다. 앱이 3.4초마다 되풀이하므로 그보다 짧게 끝난다.
   bell: 맑은 종이 차례로 올라가는 가락, bellb: 두 종을 번갈아 치는 따르릉"""
import sys,os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'mk.py')).read().split('# 책장:')[0];exec(src)
z=load('glock');z=z[int(np.argmax(np.abs(z)>.004)):];q=np.abs(np.fft.rfft(z[:sr*3]*np.hanning(sr*3)));f0=np.argmax(q)/3;print('원음',round(f0),'Hz')
def note(hz,v,d):
    y=rate(z,hz/f0)[:int(d*sr)];y=y/np.abs(y).max()
    return v*fade(tone(y,[(0,0),(300,.4),(600,1),(2300,1),(4000,.42),(7000,.14),(11000,.02),(22050,0)]),.004,d*.55)
def lay(total,hits):
    x=np.zeros(int(total*sr))
    for t,hz,v,d in hits:
        y=note(hz,v,d);a=int((t+rng.uniform(0,.004))*sr);n=min(len(y),len(x)-a);x[a:a+n]+=y[:n]
    m=int(1.1*sr);ir=S.sosfilt(S.butter(1,[500,4200],'bp',fs=sr,output='sos'),rng.standard_normal(m))*np.exp(-np.arange(m)/sr/.28);ir[:int(.012*sr)]=0;ir/=np.sqrt((ir**2).sum())
    return fade(x+.2*S.fftconvolve(x,ir)[:len(x)],.003,.5)
A,Cs,E,Ab=880,1108.73,1318.51,1760
save('bell',lay(3.3,[(0,A,.8,1.8),(.19,Cs,.8,1.8),(.38,E,.85,1.9),(.57,Ab,1,2.2),(1.14,E,.6,1.6),(1.33,Ab,.85,1.9)]),-23)
roll=lambda t0,n:[(t0+i*.072,(E,E*1.2599)[i%2],.45+.3*min(1,i/3),.9) for i in range(n)]
save('bellb',lay(3.0,roll(0,9)+[(.66,E,.8,1.2)]+roll(1.15,9)+[(1.81,E,.8,1.2)]),-24)
