"""책장과 형광펜을 부드럽게 다시 만든다 (v20261228-X). 사용: python3 soft.py raw폴더 낼폴더
   태찬이 고른 것: 책장은 나(page1b, page2b 를 page1, page2 로 이름만 바꿔 씀), 형광펜은 가.
   가: 녹음에서 '움직임'(느린 크기 변화)만 따오고, 결은 낮고 고른 바람 소리로 새로 채운다. 바스락거리는 알갱이가 없다.
   나: 녹음 그대로에서 높은 소리와 튀는 끝을 크게 줄인다. 종이 느낌이 조금 남는다."""
import sys,os
sys.argv=[sys.argv[0],*sys.argv[1:3]];src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'mk.py')).read().split('# 책장:')[0];exec(src)
from scipy.ndimage import gaussian_filter1d as gs
def air(n,lo,hi):
    x=S.sosfiltfilt(S.butter(2,[lo,hi],'bp',fs=sr,output='sos'),rng.standard_normal(n+sr));x=x[sr//2:sr//2+n]
    for _ in range(3):x=S.sosfiltfilt(S.butter(2,[lo*.8,hi*1.15],'bp',fs=sr,output='sos'),x/env(x,9))   # 자잘한 떨림을 편다
    return x/np.sqrt((x**2).mean())
LOW=[(0,0),(120,.2),(260,.9),(500,1),(1100,.8),(2000,.34),(3200,.09),(5000,.015),(8000,0),(22050,0)]
p=load('pages');m=load('marker')
for n,a,b,c in(('page1',.04,.80,(420,1500)),('page2',4.72,5.52,(360,1300))):
    x=cut(p,a,b);e=gs(env(x,30),.045*sr);e=(e/e.max())**.8;save(n,fade(air(len(x),*c)*e,.09,.3),-33)
    y=tone(x,LOW)
    for w in(6,4,3):y=even(y,w)
    y=y/env(y,60).max();z=air(len(x),*c)*e;z=z/env(z,60).max();save(n+'b',fade(even(y*.75+z*.65,2),.08,.3),-33)
L=int(3.4*sr);t=np.arange(L)/sr;save('pen',fade(air(L,380,1150)*(1+.10*np.sin(2*np.pi*.9*t)),.06,.2),-37)
g=[s/np.sqrt((s**2).mean()) for s in(tone(cut(m,.30,.55),LOW),tone(cut(m,1.08,1.35),LOW))];G=int(.16*sr);o=np.zeros(L+G)
for i in range(0,L,G//8):
    s=g[rng.integers(2)];k=rng.integers(0,len(s)-G);o[i:i+G]+=s[k:k+G]*np.hanning(G)*rng.choice([1,-1])
o=o[:L]/env(o[:L],25);save('penb',fade(even(o,2),.06,.2),-36)
