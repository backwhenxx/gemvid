# сборка episode.json «Аэропорт на дне озера»; времена — из слов озвучки ElevenLabs
import json
S=[];TM=[]
def sc(t0,t1,say,cont,cam,tod='day',sfx=None,**k):
    TM.append([t0,round(t1-t0,3)]); p=dict(world='shiphol',post={'bloom':.16},bannerY=130,tod=tod,cont=cont)
    if cam: p['cam']=cam
    p.update(k)
    if sfx: p['sfx']=[dict(file='kit/'+f,at=a,volume=v) for f,a,v in sfx]
    S.append(dict(type='fs',say=say,props=p))
def tg(s,t,dx,dy,at=.3,end=1): return dict(s=s,t=t,dx=dx,dy=dy,at=at,end=end)
def K(k,at): return dict(k=k,at=at)
E=[2.84,5.35,7.52,8.9,14.0,17.04,20.84,23.5,25.7,30.75,35.08,40.54,41.88,44.3,46.92,48.76,52.4,53.76]
B=[0]+E[:-1]; I=iter(zip(B,E))
def n(*a,**k): sc(*next(I),*a,**k)
D=dict(lvl=-1.25,gw=-8.2)
n('Этот аэропорт стоит на дне озера!',False,['h0','h0'],lvl=[2.35,-1.25,.3,1],gw=[0,-2.2,.3,1],orbit='hook',hook=dict(lines=['АЭРОПОРТ','НА *ДНЕ*','ОЗЕРА'],y=240,end=.92))
n('Лодки тут плывут выше самолётов.',False,['b0','b1'],tags=[tg('канал','canal',140,-430,.2),tg('аэропорт','field',-40,-330,.45)],banner='−4 метра',bannerAt=.55,bannerSize=92,**D)
n('Сухо здесь только из-за насосов.',True,['b1','p0'],tags=[tg('насос','pump',250,260,.55)],sfx=[('river',.5,.5)],**D)
n('Давай их выключим.',True,['p0','p1'],pu=[1,0,.42,.7],im=[0,0],lvl=-1.25,gw=-8.2,sfx=[('clank',.45,.9)])
n('Первые сутки. Снизу сочится вода: сорок олимпийских бассейнов.',True,['p1','s0'],pu=0,im=0,lvl=[-1.25,-.9],gw=[-8.2,-3,.15,1],se=[0,1,.1,.35],camDur=.45,po=[0,1,.6,.97],banner='1-е сутки',bannerAt=.04,bannerEnd=.55,bannerSize=92)
n('Через месяц канавы полны, поля раскисли.',True,['s0','m1'],['day','storm'],pu=0,im=0,lvl=[-.9,.06,.2,.9],gw=[-3,-.1],se=[1,0,.3,.9],po=[1,0,0,.25],wet=[0,1,.3,1],rain=[0,1,.2,.5],camDur=.8,banner='1 месяц',bannerAt=.12,bannerSize=92,sfx=[('rain',.25,.7)])
n('Через год вода выше колена, и рейсов больше нет.',True,['m1','y1'],['storm','day'],pu=0,im=0,lvl=[.06,.62,0,.8],gw=0,wet=1,rain=[1,0,0,.35],camDur=.8,banner='1 год',bannerAt=.08,bannerSize=92)
n('А лет через шесть озеро вернулось.',True,['y1','l1'],'day',pu=0,im=0,lvl=[.62,2.35,.05,.9],gw=0,wet=1,banner='6 лет',bannerAt=.3,bannerSize=100)
n('Вода дошла до иллюминаторов!',True,['l1','i1'],pu=0,im=0,lvl=2.35,gw=0,wet=1,tags=[tg('окна','win',60,-330,.5)],sfx=[('waves',.3,.6)])
n('Озеро тут уже было. В шестнадцатом веке на нём бились двести пятьдесят кораблей.',False,['o0','o1'],'golden',old=1,lvl=2.4,gw=0,sh=1,fi=[0,1,.3,.45],wa=.12,banner='1573 год',bannerAt=.28,bannerSize=92,sfx=[('thud',.45,.9)])
n('Оно росло с каждым штормом и однажды дошло до ворот Амстердама.',True,['o1','g1'],['golden','storm','storm'],old=1,lvl=2.4,gw=0,sh=[1,0,.05,.3],fi=[1,0,0,.12],wa=[.12,.75,.05,.4],er=[0,1,.2,.85],rain=[0,1,.1,.4],camDur=.85,tags=[tg('ворота города','gate',150,-190,.72)],sfx=[('thunder',.2,.9)])
n('Тогда озеро решили выпить. Три паровые машины качали воду три года.',False,['t0','t1'],'morning',ap=0,st=1,mud=1,gw=[0,-2],lvl=[2.4,.05,.3,1],tags=[tg('паровой насос','steam',200,-170,.12,.5)],banner='3 года',bannerAt=.62,bannerSize=100,sfx=[('clank',.35,.6)])
n('И открылось дно.',True,['t1','d1'],'morning',ap=0,st=1,mud=1,gw=[-2,-4],lvl=[.05,-1.25,0,.6])
n('Теперь на нём садятся самолёты.',False,['a0','a1'],'golden',pl=0,lp=[0,1],**D)
n('А насосы гудят каждую ночь.',True,['a1','n1'],['golden','night'],pl=0,lp=1,camDur=.75,**D)
n('Это Схипхол, Амстердам.',False,['z0','z1'],'morning',banner='Схипхол\nАмстердам',bannerAt=.12,bannerSize=84,**D)
n('Купил бы дом на дне озера? Или вернул бы воду обратно?',False,['q0','q1'],'golden',ap=0,ho=1,pu=K([1,1,0],[0,.45,.55]),lvl=[-1.25,.75,.5,1],gw=[-6,0,.4,.7],tags=[tg('продаётся','sale',-30,190,.08,.55)])
n('Подпишись. Ведь',False,['h0','h0'],lvl=[1.7,2.35],gw=0,pu=0,im=0)
ep=dict(title='Аэропорт стоит на дне озера. Выключим насосы',music=False,whisper='medium',captionStyle='word',autoOutro=False,stillPairs=False,parts=12,tail=.4,ambience=[],
 cover=dict(lines=['Аэропорт','на *дне озера*'],sub='выключим насосы',fs=dict(world='shiphol',tod='day',post={'bloom':.16},cam=['cover','cover'],lvl=-1.25,t=3)),scenes=S)
json.dump(ep,open('episodes/shiphol/episode.json','w'),ensure_ascii=False,indent=1); json.dump(TM,open('research/stand/shiphol.times.json','w'))
