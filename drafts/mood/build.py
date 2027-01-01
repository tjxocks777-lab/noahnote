# mood.src.css 의 선언을 모두 우선하게 만들어 mood.css 로 낸다
import re,os
d=os.path.dirname(os.path.abspath(__file__))+'/'
s=re.sub(r'/\*.*?\*/','',open(d+'mood.src.css').read(),flags=re.S)
s=re.sub(r'(^|(?<=\}))([^{}@]*(?:@[@123])[^{}]*?):is\(:before,:after\)(?=\{)',lambda m:m[1]+m[2]+':before,'+m[2].strip()+':after',s,flags=re.M)
X=':not(#a#a#a#a#a)'
s=re.sub(r'(?<![\w:])@@',f'html[data-mood]{X}',s)
for k in '123':s=re.sub(rf'@{k}(?!\d)',f'html[data-mood="{k}"]{X}',s)
def f(m):return '{'+';'.join(p if p.strip().startswith('--') or '!important' in p or not p.strip() else p+'!important' for p in re.split(r';(?![^(]*\))',m[1]))+'}'
h,b=s.split('\n',2)[:0],s
out=re.sub(r'\{([^{}]*)\}',f,b)
open(d+'mood.css','w').write('/* build.py 가 mood.src.css 로 만든 파일 */\n'+out.strip()+'\n')
