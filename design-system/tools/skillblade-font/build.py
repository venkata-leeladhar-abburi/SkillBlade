"""Draws the Skillblade heading font from the rules of the SKILLBLADE logo word:
16.5 degree lean, 45 degree blade-cut bar ends, open slit under the top bar of B D E F P R.
Edge, Compact and Upright are for big headings; Clear (no slits, lighter) is for small titles.
Run: python build.py OUT_DIR   (needs fonttools, brotli, skia-pathops)"""
import sys, math
from pathops import Path, op, PathOp, simplify
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
H=700
B_STYLE='solid'
def poly(*p):
    P=Path();n=P.getPen();n.moveTo(p[0]);[n.lineTo(q) for q in p[1:]];n.closePath();return P
def rr(x0,y0,x1,y1,tl=0,tr=0,br=0,bl=0):
    P=Path();n=P.getPen();n.moveTo((x0+bl,y0));n.lineTo((x1-br,y0))
    if br:n.qCurveTo((x1,y0),(x1,y0+br))
    n.lineTo((x1,y1-tr))
    if tr:n.qCurveTo((x1,y1),(x1-tr,y1))
    n.lineTo((x0+tl,y1))
    if tl:n.qCurveTo((x0,y1),(x0,y1-tl))
    n.lineTo((x0,y0+bl))
    if bl:n.qCurveTo((x0,y0),(x0+bl,y0))
    n.closePath();return P
def U(*a):
    r=a[0]
    for b in a[1:]: r=op(r,b,PathOp.UNION)
    return r
def D(a,*bs):
    for b in bs:a=op(a,b,PathOp.DIFFERENCE)
    return a
def I(a,b):return op(a,b,PathOp.INTERSECTION)

def glyphs(W,S,B,slant,clear=False):
    c=B*(1-math.tan(math.radians(slant)))*.92; R=min(95,W*.16); q=R*.32
    m0=(H-B)/2;m1=m0+B;t=H-B
    box=lambda a,b,x,y:rr(a,b,x,y)
    barR=lambda x0,x1,y:poly((x0,y),(x1-c,y),(x1,y+B),(x0,y+B))
    barL=lambda x0,x1,y:poly((x0,y),(x1,y),(x1,y+B),(x0+c,y+B))
    def ring(x0,y0,x1,y1,tl=1,tr=1,br=1,bl=1):
        return D(rr(x0,y0,x1,y1,tl*R,tr*R,br*R,bl*R),rr(x0+S,y0+B,x1-S,y1-B,tl*q,tr*q,br*q,bl*q))
    slit=box(-60,m1,W-S-q*2,t)                     # the open cut under the top bar
    e=lambda s:min(24,B*.16)
    g={}
    sm=H if clear else m1                          # clear cut: stems run full height, no slit
    if clear: slit=box(-90,0,-80,1)
    aw=W*1.17;hx=aw/2;ap=S*.54;ft=S*1.13
    outer=poly((0,0),(hx-ap,H),(hx+ap,H),(aw,0));ia=H-B*1.25
    inner=poly((ft,0),(hx,ia),(aw-ft,0))
    big=poly((ft+S*.36,0),(hx+S*.36,ia),(aw,ia),(aw,0))
    g['A']=U(D(outer,poly((ft,-1),(hx,ia),(aw-ft,-1))),I(inner if clear else I(inner,big),box(0,H*.15,aw,H*.15+B*(.95 if clear else .78))))
    top=rr(0,t,W,H,0,R,0,0)
    waist=poly((W+1,H/2+34),(W-34,H/2),(W+1,H/2-34))
    b0=U(ring(0,0,W,H,0,1,1,0),box(0,m0,W-20,m1))
    # B shapes: solid = closed stem (default), notch = small blade nick on the stem, step = upper bowl narrower, open = the logo's slit
    if B_STYLE=='open' and not clear: g['B']=D(b0,slit,waist)
    elif B_STYLE=='notch' and not clear: g['B']=D(b0,waist,poly((-1,t),(S*.62,t),(S*.36,t-B*.36),(-1,t-B*.36)))
    elif B_STYLE=='step' and not clear:
        u=W*.92; g['B']=U(ring(0,m0,u,H,0,1,0,0),ring(0,0,W,m1,0,1,1,0))
    else: g['B']=D(b0,waist)
    g['C']=U(D(ring(0,0,W,H,1,0,0,1),box(W-S-60,-9,W+9,H+9)),barR(W-S-62,W+c*.35,t),barR(W-S-62,W+c*.35,0))
    g['D']=D(ring(0,0,W,H,0,1,1,0),slit if clear else box(-60,m1,S,t))
    st=box(0,0,S,sm)
    g['E']=U(barR(0,W,t),barR(0,W*.88,m0),barR(0,W*.96,0),st)
    g['F']=U(barR(0,W,t),barR(0,W*.88,m0),st)
    g['G']=U(D(ring(0,0,W,H,1,0,1,1),box(W-S-60,m1-60,W+9,H+9)),barR(W-S-62,W+c*.35,t),box(W*.52,m1-60-B*.86,W,m1-60))
    g['G']=D(g['G'],box(W*.3,m1-60,W+99,t))
    g['H']=U(box(0,0,S,H),box(W-S,0,W,H),box(0,m0,W,m1))
    g['I']=box(0,0,S,H)
    jw=W*.86
    g['J']=U(D(ring(0,0,jw,H,0,0,1,1),box(-9,H*.36,jw-S,H+9)),box(jw-S,0+R,jw,H))
    k=S*1.28;kw=W*1.03
    g['K']=U(box(0,0,S,H),poly((S*.9,H/2),(kw-k,H),(kw+c*.2,H),(S+S*.92,H/2),(kw,0),(kw-k,0)))
    g['L']=U(box(0,0,S,H),barR(0,W*.94,0))
    mw=W*1.24;s=S*.94
    g['M']=poly((0,0),(0,H),(S*1.06,H),(mw/2,H*.46),(mw-S*1.06,H),(mw,H),(mw,0),(mw-s,0),(mw-s,H*.56),(mw/2,H*.13),(s,H*.56),(s,0))
    nw=W*1.04
    g['N']=poly((0,0),(0,H),(S*1.12,H),(nw-s,H*.37),(nw-s,H),(nw,H),(nw,0),(nw-S*1.12,0),(s,H*.63),(s,0))
    g['O']=ring(0,0,W*1.04,H)
    pb=U(rr(0,m0-30,W,H,0,R,R,0));pin=rr(S,m1-30,W-S,t,0,q,q,0)
    ps=slit if clear else box(-60,m1-30,S+1,t)
    g['P']=U(D(pb,pin,ps),box(0,0,S,H if clear else m1-30))
    g['R']=U(D(pb,pin,ps),box(0,0,S,H if clear else m1-30),poly((W*.40,m0),(W*.40+S*1.2,m0),(W*1.04,0),(W*1.04-S*1.28,0)))
    ow=W*1.04
    g['Q']=U(g['O'],poly((ow*.47,H*.30),(ow*.47+S*.95,H*.30),(ow+S*.22,-B*.42),(ow+S*.22-S*1.05,-B*.42)))
    up=D(rr(0,m0,W,H,R,0,0,R),rr(S,m1,W+99,t,q,0,0,0));up=D(up,box(W-c-30,-9,W+99,H+9));
    lo=D(rr(0,0,W,m1,0,R,R,0),rr(-99,B,W-S,m0,0,q,q,0));lo=D(lo,box(-99,-9,c+30,H+9))
    mid=box(R,m0,W-R,m1)
    g['S']=U(D(up,box(W-R,m0,W+9,m1)),barR(W-c-60,W+c*.3,t),D(lo,box(-9,m0,R,m1)),mid,barL(-c*.3,c+60,0))
    tw=W*1.02
    g['T']=U(poly((0,t),(tw-c,t),(tw,H),(c*.0,H)),box((tw-S)/2-10,0,(tw+S)/2-10,H))
    g['U']=D(rr(0,0,W,H,0,0,R,R),rr(S,B,W-S,H+99,0,0,q,q))
    vw=W*1.12
    g['V']=poly((0,H),(S*1.14,H),(vw/2,H*.27),(vw-S*1.14,H),(vw,H),(vw/2+S*.56,0),(vw/2-S*.56,0))
    ww=W*1.66;x=ww/2;a=S*1.02
    g['W']=poly((0,H),(a,H),(ww*.27,H*.33),(x-S*.42,H),(x+S*.42,H),(ww*.73,H*.33),(ww-a,H),(ww,H),(ww*.79+S*.18,0),(ww*.79-S*.72,0),(x,H*.50),(ww*.21+S*.72,0),(ww*.21-S*.18,0))
    xw=W*1.08;k=S*1.2
    g['X']=U(poly((0,H),(k,H),(xw,0),(xw-k,0)),poly((xw-k,H),(xw,H),(k,0),(0,0)))
    yw=W*1.08
    g['Y']=poly((0,H),(S*1.25,H),(yw/2,H*.54),(yw-S*1.25,H),(yw,H),(yw/2+S/2,H*.33),(yw/2+S/2,0),(yw/2-S/2,0),(yw/2-S/2,H*.33))
    zb=S*.42
    g['Z']=U(barL(0,W,t) if 0 else poly((c*.4,t),(W,t),(W,H),(0,H)),poly((0,0),(W-c*.4,0),(W,B),(0,B)),poly((0,B*.9),(W-S*1.45,t+1),(W,t+1),(S*1.45,B*.9)))
    # figures share one width so scores and timers line up
    F=W*.94
    def sh(p):return p
    g['zero']=ring(0,0,F,H)
    g['one']=U(box(F*.5-S*.5+20,0,F*.5+S*.5+20,H),poly((F*.5-S*.5-F*.2,t),(F*.5,t),(F*.5,H),(F*.5-S*.5-F*.2+c,H)))
    hiR=D(rr(0,m0,F,H,0,R,R,0),rr(-99,m1,F-S,t,0,q,q,0))
    loR=D(rr(0,0,F,m1,0,R,R,0),rr(-99,B,F-S,m0,0,q,q,0))
    loL=D(rr(0,0,F,m1,R,0,0,0),rr(S,B,F+99,m0,q,0,0,q))
    hiL=D(rr(0,m0,F,H,R,0,0,R),rr(S,m1,F+99,t,q,0,0,0))
    cutL=lambda y:poly((-9,y-1),(0,y-1),(c*.7,y+B+1),(-9,y+B+1))
    cutR=lambda y:poly((F+9,y-1),(F-c*.7,y-1),(F,y+B+1),(F+9,y+B+1))
    g['two']=U(D(hiR,box(-9,m0,R,m1),cutL(t)),D(loL,box(F-R,m0,F+9,m1),cutR(0)),box(R,m0,F-R,m1))
    fw=poly((F+1,H/2+34),(F-34,H/2),(F+1,H/2-34))
    g['three']=D(U(hiR,loR,box(F-S,m0,F,m1)),box(-9,m0-1,F*.22,m1+1),cutL(t),cutL(0),fw)
    g['four']=U(box(0,m0-40,S,H),box(0,m0-40,F,m1-40),box(F-S,0,F,H))
    g['five']=U(D(rr(0,m0,F,H,0,0,0,0),rr(S,m1,F+99,t),cutR(t),box(F-R,m0,F+9,m1)),D(loR,cutL(0)),)
    g['six']=U(D(rr(0,0,F,H,R,0,0,R),box(S,-9,F+9,H+9)),D(poly((R,t),(F-c*.7,t),(F,H),(R,H))),ring(0,0,F,m1,0,1,1,1))
    g['seven']=U(poly((c*.0,t),(F,t),(F,H),(0,H)),poly((F*.5-S*.86,0),(F*.5+S*.3,0),(F,t+1),(F-S*1.2,t+1)))
    g['eight']=D(U(ring(0,0,F,H),box(20,m0,F-20,m1)),fw,poly((-1,H/2+34),(34,H/2),(-1,H/2-34)))
    g['nine']=U(D(rr(0,0,F,H,0,R,R,0),box(-9,-9,F-S,H+9)),poly((0,0),(F-R,0),(F-R,B),(c*.7,B)),ring(0,m0,F,H,1,1,0,1))
    d=S*.82
    g['period']=box(0,0,d,B*.95);g['comma']=poly((0,B*.95),(d,B*.95),(d,0),(d*.45,-B*.7),(0,-B*.7),(d*.3,0),(0,0))
    g['colon']=U(box(0,60,d,60+B*.95),box(0,H-190-B*.95,d,H-190))
    g['hyphen']=box(0,m0+20,W*.5,m0+20+B*.72);g['endash']=box(0,m0+20,W*.8,m0+20+B*.72);g['minus']=g['endash'];g['emdash']=box(0,m0+20,W*1.3,m0+20+B*.72)
    g['plus']=U(box(0,m0+20,W*.7,m0+20+B*.75),box(W*.35-B*.375,m0+20+B*.375-W*.35,W*.35+B*.375,m0+20+B*.375+W*.35))
    g['slash']=poly((0,0),(S*.8,0),(W*.62,H),(W*.62-S*.8,H))
    g['exclam']=U(box(0,0,d,B*.95),poly((d*.1,B*.95+55),(d*.9,B*.95+55),(d,H),(0,H)))
    qF=F*.9
    g['question']=U(D(rr(0,m0,qF,H,0,R,R,0),rr(-99,m1,qF-S,t,0,q,q,0),box(-9,m0-1,qF*.34,m1+1)),box(qF*.34,B*.95+50,qF*.34+d,m1),box(qF*.34,0,qF*.34+d,B*.95))
    g['quotesingle']=poly((0,H),(d*.8,H),(d*.6,H-210),(d*.15,H-210));g['quoteright']=g['quotesingle']
    g['periodcentered']=box(0,H/2-B*.42,d*.9,H/2+B*.42)
    g['percent']=U(poly((W*.16,0),(W*.16+S*.6,0),(W*1.1,H),(W*1.1-S*.6,H)),D(rr(0,H*.55,W*.5,H,40,40,40,40),box(S*.5,H*.55+B*.55,W*.5-S*.5,H-B*.55)),D(rr(W*.76,0,W*1.26,H*.45,40,40,40,40),box(W*.76+S*.5,B*.55,W*1.26-S*.5,H*.45-B*.55)))
    g['numbersign']=U(poly((W*.14,0),(W*.14+S*.62,0),(W*.26+S*.62,H),(W*.26,H)),poly((W*.58,0),(W*.58+S*.62,0),(W*.70+S*.62,H),(W*.70,H)),box(0,H*.2,W*1.02,H*.2+B*.72),box(W*.05,H*.58,W*1.07,H*.58+B*.72))
    aw2=W*1.0
    g['ampersand']=U(D(g['eight'],box(F-S-1,m0,F+9,m1+9),box(F-S-1,B,F+9,m0+1)),poly((F*.52,m1),(F*.52+S*.7,m1),(F*1.16,0),(F*1.16-S*1.0,0)),box(F-S*.5,B*1.1,F*1.12,B*1.9))
    g['parenleft']=D(rr(0,-60,S*1.5,H+60,R,0,0,R),rr(S*.8,30,S*1.5+9,H-30,q,0,0,q));g['parenright']=D(rr(0,-60,S*1.5,H+60,0,R,R,0),rr(-9,30,S*.7,H-30,0,q,q,0))
    g['multiply']=U(poly((0,H*.2),(B*.8,H*.2),(W*.72,H*.2+W*.6),(W*.72-B*.8,H*.2+W*.6)),poly((W*.72-B*.8,H*.2),(W*.72,H*.2),(B*.8,H*.2+W*.6),(0,H*.2+W*.6)))
    ay=H/2
    g['arrowright']=U(box(0,ay-B*.36,W*.8,ay+B*.36),poly((W*.42,H*.12),(W*.42+S*.9,H*.12),(W*1.05,ay),(W*.42+S*.9,H*.88),(W*.42,H*.88),(W*1.05-S*.95,ay)))
    ac=poly((W*.42,H+45),(W*.42+S*.75,H+45),(W*.42+S*1.35,H+175),(W*.42+S*.45,H+175))
    g['Eacute']=U(g['E'],ac)
    return g,F

NAMES={'period':'.','comma':',','colon':':','hyphen':'-','endash':'–','minus':'−','emdash':'—','plus':'+','slash':'/','exclam':'!','question':'?','quotesingle':"'",'quoteright':'’','periodcentered':'·','percent':'%','numbersign':'#','ampersand':'&','parenleft':'(','parenright':')','multiply':'×','arrowright':'→','Eacute':'É'}
DIG='zero one two three four five six seven eight nine'.split()
def build(fam,file,W,S,B,slant,sb,out,clear=False):
    G,F=glyphs(W,S,B,slant,clear);sk=math.tan(math.radians(slant))
    order=['.notdef','space']+list(G);gl={};mt={};cm={32:'space',160:'space'}
    e=TTGlyphPen(None);gl['.notdef']=gl['space']=e.glyph();mt['.notdef']=(500,0);mt['space']=(int(W*.40),0)
    for n,p in G.items():
        p=simplify(p,fix_winding=True,keep_starting_points=False,clockwise=True)
        x0,_,x1,_=p.bounds
        if n in DIG: adv=F+2*sb;dx=sb
        else: adv=(x1-x0)+2*sb;dx=sb-x0
        if n in('A','V','W','Y','T','X'):adv-=sb*1.1;dx-=sb*.55
        pen=TTGlyphPen(None);p.draw(TransformPen(pen,(1,0,sk,1,dx-sk*H/2,0)));gl[n]=pen.glyph();mt[n]=(int(adv),0)
        for ch in ([n] if len(n)==1 else [NAMES[n]] if n in NAMES else [str(DIG.index(n))]):
            cm[ord(ch)]=n
            if len(ch)==1 and ch.isalpha():cm[ord(ch.lower())]=n
    fb=FontBuilder(1000,isTTF=True);fb.setupGlyphOrder(order);fb.setupCharacterMap(cm);fb.setupGlyf(gl)
    mt={n:(a,getattr(fb.font['glyf'][n],'xMin',0) or 0) for n,(a,_) in mt.items()}
    fb.setupHorizontalMetrics(mt);fb.setupHorizontalHeader(ascent=930,descent=-230)
    fb.setupNameTable({'familyName':fam,'styleName':'Regular','fullName':fam,'psName':fam.replace(' ',''),'uniqueFontIdentifier':fam+' 0.1','version':'Version 0.1'})
    fb.setupOS2(sTypoAscender=930,sTypoDescender=-230,usWinAscent=950,usWinDescent=250,sCapHeight=H,sxHeight=H,usWeightClass=800);fb.setupPost(italicAngle=-slant)
    K=int(W*.13);L=int(W*.19)
    addOpenTypeFeaturesFromString(fb.font,f"feature kern {{ pos [L] [T V Y W] -{L}; pos [L] [quoteright quotesingle] -{L}; pos [A] [T V Y W] -{K}; pos [T V Y W] [A] -{K}; pos [F P] [A] -{K}; pos [F P T V W Y] [period comma] -{L}; pos [T] [O C G S] -{K//3}; pos [L] [O C G] -{K//3}; pos [R K] [T V Y W O C] -{K//3}; }} kern;")
    for ext in('woff2',):
        fb.font.flavor=ext;fb.font.save(f'{out}/{file}.{ext}')
if __name__=='__main__':
    o=sys.argv[1]
    build('Skillblade Edge','skillblade-edge',730,206,152,16.5,60,o)
    build('Skillblade Edge Compact','skillblade-edge-compact',460,156,140,13,42,o)
    build('Skillblade Edge Upright','skillblade-edge-upright',600,184,148,0,50,o)
    build('Skillblade Edge Clear','skillblade-edge-clear',540,140,116,0,58,o,clear=True)
