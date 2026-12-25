"""Ticket face and latte art as HTML/SVG, so Chrome can turn them into textures."""
import math, random
F='@font-face{font-family:S;src:url(../../../../portal-colors/public/fonts/saira-extra-condensed-800-latin.woff2)}@font-face{font-family:I;src:url(../../../../portal-colors/public/fonts/inter-latin.woff2)}*{box-sizing:border-box;margin:0}'
r=random.Random(9);n=25;g=[[r.random()<.5 for _ in range(n)] for _ in range(n)]
for oy,ox in((0,0),(0,n-7),(n-7,0)):
    for i in range(-1,8):
        for j in range(-1,8):
            if 0<=oy+i<n and 0<=ox+j<n:g[oy+i][ox+j]=(0<=i<7 and 0<=j<7)and(i in(0,6)or j in(0,6)or(2<=i<=4 and 2<=j<=4))
qr=f'<svg viewBox="0 0 {n} {n}" width="430" height="430" shape-rendering="crispEdges">'+''.join(f'<rect x="{j}" y="{i}" width="1" height="1"/>' for i in range(n) for j in range(n) if g[i][j])+'</svg>'
open('ticket.html','w').write(f'''<meta charset=utf-8><style>{F}body{{width:760px;height:1340px;background:#f3f1e8;color:#0b0f0d;font:600 30px I}}
.t{{background:#097526;color:#f5f5f0;height:430px;padding:62px 60px}}h1{{font:800 172px/.84 S;text-transform:uppercase}}.t p{{font:600 32px I;margin-top:26px;color:#cfe8d2}}
.m{{display:flex;justify-content:space-between;padding:50px 60px 0}}.m b{{display:block;font:800 66px/1 S;margin-top:8px}}.m span{{color:#5a625e;font-size:26px}}
hr{{border:0;border-top:7px dashed #9aa19d;margin:46px 50px 0}}.q{{text-align:center;margin-top:52px}}</style>
<div class=t><h1>Campus<br>Fest 26</h1><p>Three days, one pass</p></div><div class=m><div><span>Gate</span><b>B</b></div><div><span>Doors</span><b>6:30 PM</b></div><div><span>Admits</span><b>One</b></div></div><hr><div class=q>{qr}</div>''')
# rosetta: stacked leaves pulled through by one stroke, wobbled so no edge is perfect
lv='';N=11
for k in range(N):
    t=k/(N-1); y=330+k*47; w=60+250*math.sin(math.pi*(.16+.80*t))**.8; u=w*.42; h=34
    lv+=f'<path d="M500 {y+h} C {500-w*.5} {y+h-4},{500-w*.95} {y-u*.35},{500-w} {y-u} C {500-w*1.03} {y-u-22},{500-w*.93} {y-u-26},{500-w*.86} {y-u-8} C {500-w*.7} {y-u*.42},{500-w*.35} {y-4},500 {y} C {500+w*.35} {y-4},{500+w*.7} {y-u*.42},{500+w*.86} {y-u-8} C {500+w*.93} {y-u-26},{500+w*1.03} {y-u-22},{500+w} {y-u} C {500+w*.95} {y-u*.35},{500+w*.5} {y+h-4},500 {y+h}Z"/>'
open('latte.html','w').write(f'''<style>body{{margin:0;background:#5a2a0d}}</style><svg width="1000" height="1000" viewBox="0 0 1000 1000"><defs><radialGradient id="c"><stop offset="0" stop-color="#8f4e1e"/><stop offset=".7" stop-color="#743a13"/><stop offset="1" stop-color="#3a1806"/></radialGradient>
<filter id="w" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="3" seed="6"/><feDisplacementMap in="SourceGraphic" scale="26"/><feGaussianBlur stdDeviation="3.6"/></filter>
<filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".05 .06" numOctaves="4" seed="3"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .09  0 0 0 0 .02  0 0 0 1.5 -.55"/></filter></defs>
<rect width="1000" height="1000" fill="url(#c)"/><rect width="1000" height="1000" filter="url(#n)" opacity=".55"/><g filter="url(#w)" fill="#f0dcb8">{lv}<path d="M500 300 C 430 215,395 170,430 135 C 462 108,492 132,500 160 C 508 132,538 108,570 135 C 605 170,570 215,500 300Z"/><path d="M496 300 L504 300 L507 860 L500 930 L493 860Z"/></g></svg>''')
S=lambda t,sub,c,bg:f'''<meta charset=utf-8><style>{F}body{{width:900px;height:460px;background:{bg};color:{c};display:grid;place-content:center;text-align:center;font:700 124px/1 "Bodoni 72",serif}}small{{display:block;font:600 36px I;margin-top:22px;opacity:.8}}</style>{t}<small>{sub}</small>'''
open('sleeve.html','w').write(S('Brew &amp; Bloom','20 seats, one good roast','#f5f5f0','#097526'))
open('sleeve-w.html','w').write(S('Brew &amp; Bloom','20 seats, one good roast','#024b18','#efece0'))
open('reserved.html','w').write(S('Reserved','Table 4 at 7:30 PM','#0b0f0d','#f3f1e8'))
bars=''.join(f'<i style="height:{h}px;background:{c}"></i>' for h,c in zip((120,210,170,290,240,380,330),('#259f3c','#259f3c','#e7ca56','#259f3c','#e7ca56','#259f3c','#d29c27')))
open('stage.html','w').write(f'''<meta charset=utf-8><style>{F}body{{width:1600px;height:800px;background:linear-gradient(120deg,#024b18,#030504 70%);color:#f5f5f0;padding:70px 80px;display:flex;justify-content:space-between}}h1{{font:800 250px/.82 S;text-transform:uppercase}}p{{font:600 40px I;white-space:nowrap;margin-top:34px;color:#e7ca56}}
.p{{width:360px;height:660px;border-radius:44px;background:#f5f5f0;color:#0b0f0d;padding:34px 30px;font:600 26px I}}.p b{{display:block;font:800 66px/1 S;margin-bottom:18px}}.p div{{background:#e4e8df;border-radius:16px;padding:18px;margin-top:14px}}.p div.on{{background:#097526;color:#fff}}.b{{display:flex;gap:16px;align-items:end}}.b i{{width:44px}}</style>
<div><h1>Campus<br>Fest 26</h1><p>Every gate, stage and stall</p></div><div class=b>{bars}</div><div class=p><b>Tonight</b><div class=on>6:30 Main stage</div><div>7:15 Dance finals</div><div>8:00 Food court</div><div>9:00 Band night</div><div>10:30 Fireworks</div></div>''')
