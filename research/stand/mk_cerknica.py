# сборка episode.json «Озеро уходит под землю»; времена — из слов озвучки ElevenLabs
import json
S=[];TM=[];st={}
def sc(t0,t1,say,cont,cam,tod='day',sfx=None,**k):
    TM.append([t0,round(t1-t0,3)]); p=dict(world='cerknica',post={'bloom':.16},bannerY=130,tod=tod,cont=cont,cam=cam); p.update(k)
    if sfx: p['sfx']=[dict(file='kit/'+f,at=a,volume=v) for f,a,v in sfx]
    S.append(dict(type='fs',say=say,props=p))
def tg(s,t,dx,dy,at=.3,end=1): return dict(s=s,t=t,dx=dx,dy=dy,at=at,end=end)
def K(k,at): return dict(k=k,at=at)
E=[3.35,5.98,9.05,12.95,15.92,17.6,20.4,24.65,28.3,30.45,34.74,37.3,42.05,44.92,47.4,48.97,51.96,53.76]
B=[0]+E[:-1]; I=iter(zip(B,E))
def n(*a,**k): sc(*next(I),*a,**k)
n('Это озеро каждый год уходит под землю!',False,['h0','h1'],lvl=[4.2,1.1],fl=1,sw=1,cw=[-20.5,-19.6])
n('А потом возвращается за три дня.',True,['h1','h2'],lvl=K([1.1,.3,4.2],[0,.25,1]),fl=[1,0,0,.25],sw=[1,0,0,.25],cw=K([-19.6,.2],[.05,.45]),up=K([0,1,1,0],[.2,.4,.6,.9]),banner='за 3 дня',bannerAt=.4,bannerSize=96,sfx=[('splash',.3,.8)])
n('Собери такое сам. Налей в долину воды.',False,['b0','b1'],'morning',vil=0,er=0,lvl=K([-1,-1,4.2],[0,.42,1]),po=K([0,1,1,0],[.2,.42,.88,1]),sfx=[('pour',.4,.7)])
n('Но дно тут из известняка, и дождь проел в нём дыры.',True,['b1','e1'],['morning','storm','day'],vil=0,er=[0,1,.38,.95],lvl=[4.2,3.7,.6,1],rain=K([0,1,1,0],[.08,.25,.75,.95]),fl=[0,1,.6,.95],cw=-20.5,tags=[tg('известняк','lime',-60,-330,.12,.6)],sfx=[('rain',.25,.6)])
n('Вода утекает в пещеры, как из ванны.',True,['e1','v1'],lvl=[3.7,1.5],fl=1,sw=[0,1,0,.3],vil=0,camDur=.9,cw=[-20.5,-19.4],sfx=[('drip',.35,.6)])
n('Через месяц сухо.',True,['v1','v2'],lvl=[1.5,-1,0,.85],fl=[1,0,.6,1],sw=[1,0,.3,.7],vil=0,cw=[-19.4,-20.5],banner='3–4 недели',bannerAt=.2,bannerSize=92)
n('И там, где плавали лодки, косят сено.',False,['s0','s1'],'day',lvl=-1,gr=1,mw=[0,1,.12,1],hy=[0,1,.25,1],sfx=[('crickets',.3,.5)])
n('Так заткни дыры! В шестьдесят девятом их перекрыли бетоном.',False,['p0','p1'],lvl=K([-1,-1,3.6],[0,.5,1]),pl=[0,1,.02,.38],banner='1969',bannerAt=.36,bannerSize=100,tags=[tg('бетон','plugT',170,-270,.42,.95)],sfx=[('thud',.3,.9)])
n('Озеро всё равно ушло: вода нашла другие щели.',True,['p1','k1'],lvl=[3.6,-1,.25,1],pl=1,crk=[0,1,.08,.8],cw=[-20.5,-19.5],tags=[tg('щели','crkT',-190,250,.5)])
n('Поэтому просто жди осени.',False,['a0','a1'],['day','storm'],lvl=-1,gr=.5)
n('Ливни заливают пещеры доверху. Вниз воде больше некуда.',True,['a1','u1'],'storm',lvl=-1,gr=.5,rain=K([0,1],[0,.2]),fl=K([0,1,1,0],[.1,.25,.5,.65]),cw=[-20.5,.2,.15,.92],camDur=1,sfx=[('thunder',.06,.8)])
n('И она бьёт вверх из-под земли!',True,['u1','h2'],['storm','storm','day'],lvl=K([-1,-.3,1.4],[0,.35,1]),gr=.5,rain=[1,0,.1,.7],cw=.2,up=[0,1,.06,.4],sfx=[('splash',.2,.9)])
n('Три дня — и перед тобой двадцать шесть квадратных километров воды.',True,['h2','z1'],lvl=[1.4,4.2,0,.6],gr=[.5,0,.2,.6],cw=.2,up=[1,0,.1,.45],camDur=.75,banner='26 км² воды',bannerAt=.45,bannerSize=92)
n('Больше трёх тысяч футбольных полей!',True,['z1','z2'],lvl=4.2,cw=.2,ff=[0,1,.02,.9],banner='3600 полей',bannerAt=.35,bannerSize=92)
n('Это озеро Церкница в Словении.',False,['l0','l1'],'golden',lvl=4.2,cw=-1,banner='Церкница\nСловения',bannerAt=.25,bannerSize=80)
n('Купил бы там дом у воды?',False,['d0','d0'],'golden',lvl=4.2,cw=-1,tags=[tg('продаётся','houseT',-120,-250,.3)])
n('Только у какой: сегодняшней или завтрашней?',True,['d0','d1'],'golden',lvl=[4.2,-1,.1,.95],gr=0,fl=0,sw=[0,1,.1,.3],cw=-20.5,sfx=[('waves',.15,.5)])
n('Подпишись. Ведь',False,['h0','h0'],lvl=4.2,fl=1,sw=[0,1],cw=-20.5)
ep=dict(title='Озеро каждый год уходит под землю. Дыры не заткнуть',music=False,whisper='medium',captionStyle='word',autoOutro=False,stillPairs=False,parts=12,tail=.4,ambience=[],
 cover=dict(lines=['Озеро','*исчезает*'],sub='каждый год',fs=dict(world='cerknica',tod='day',post={'bloom':.16},cam=['cover','cover'],lvl=2.6,fl=1,sw=1,t=3)),scenes=S)
json.dump(ep,open('episodes/cerknica/episode.json','w'),ensure_ascii=False,indent=1); json.dump(TM,open('research/stand/cerknica.times.json','w'))
