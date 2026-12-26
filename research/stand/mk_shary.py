# сборка episode.json «Шары» (времена — из ответа ElevenLabs)
import json
S=[];TM=[]
def sc(t0,t1,say,cont,cam,tod='day',sfx=None,**k):
    TM.append([t0,round(t1-t0,3)]); p=dict(world='shary',post={'bloom':.16},bannerY=130,tod=tod,cont=cont,cam=cam); p.update(k)
    if sfx: p['sfx']=[dict(file='kit/'+f,at=a,volume=v) for f,a,v in sfx]
    S.append(dict(type='fs',say=say,props=p))
def tg(s,t,dx,dy,at=.3,end=1): return dict(s=s,t=t,dx=dx,dy=dy,at=at,end=end)
def K(k,at): return dict(k=k,at=at)
A=dict(loc=0); B=dict(loc=1); C=dict(loc=2)
sc(0,4.8,'Девяносто шесть миллионов чёрных шаров высыпали в питьевую воду!',False,['h0','h1'],'day',**A,cov=[.05,.24],pour=1,banner='96 000 000 шаров',bannerAt=.04,bannerEnd=.8,bannerSize=84,sfx=[('splash',.12,.6)])
sc(4.8,6.56,'Чтобы она не испарялась?',True,['h1','h1'],'day',**A,cov=[.24,.27],pour=1,ev=[0,1,0,.5])
sc(6.56,9.2,'Нет. Её спрятали от солнца.',True,['h1','h2'],['day','golden'],**A,cov=[.27,.62],pour=1,ev=[1,0,0,.3])
sc(9.2,12.08,'В воде есть бромид, природная соль.',False,['u0','u0'],'day',**A,cov=0,br=[0,1,.05,.6],tags=[tg('бромид','brT',60,330,.38)])
sc(12.08,16.32,'Добавь хлор, посвети солнцем — и получишь вредный бромат.',True,['u0','u1'],'day',**A,cov=0,br=1,cl=[0,1,0,.24],ray=[0,1,.24,.42],bad=[0,1,.46,.86],tags=[tg('хлор','clT',-60,-330,.1,.44),tg('бромат','badT',40,360,.78)],sfx=[('drip',.05,.5)])
sc(16.32,20.0,'Из-за него два озера Лос-Анджелеса слили до дна.',True,['u1','dr'],['day','golden'],camDur=.6,**A,cov=0,br=[1,0,0,.2],cl=1,bad=1,ray=[1,0,0,.2],lvl=[0,-10,.12,.92],sfx=[('river',.35,.7)])
sc(20.0,23.52,'Накрыть третье крышкой? Триста миллионов долларов.',False,['cp0','cp1'],'day',**A,cov=0,cap=[.02,1,0,.62],banner='$300 000 000',bannerAt=.48,bannerSize=96)
sc(23.52,26.37,'А шарик стоит тридцать шесть центов.',False,['b0','b1'],'morning',**B,op=0,coin=[0,1,.25,.55],banner='36 центов',bannerAt=.42,bannerSize=96,sfx=[('coins',.5,.7)])
sc(26.37,28.72,'Внутри вода, чтобы не сдуло ветром.',True,['b1','b1'],'morning',**B,op=[0,1,0,.4],coin=1,emp=1,gust=[0,1,.45,.6],wind=[0,1,.5,1],tags=[tg('вода','inW',-190,360,.35)],sfx=[('wind',.4,.6)])
sc(28.72,31.84,'Шары сомкнулись, и озеро стало чёрным.',False,['f0','f1'],'day',**A,cov=[.42,1,0,.8],pour=[1,0,.55,.8])
sc(31.84,33.84,'Нет солнца — нет бромата!',True,['f1','u2'],'day',**A,cov=1,pour=0,br=[0,1,.4,.8],tags=[tg('остаётся солью','brT',60,330,.62)])
sc(33.84,36.16,'И вода почти не испаряется.',True,['u2','u3'],['day','golden'],**A,cov=1,br=1,banner='испарение −85 %',bannerAt=.3,bannerSize=76)
sc(36.16,39.84,'Но погоди. Чтобы сделать шарик, тоже нужна вода.',False,['k0','k0'],'golden',**B,op=0,gran=1,fovK=[1,.93])
sc(39.84,41.84,'Тридцать литров на каждый!',True,['k0','k1'],'golden',camDur=.55,**B,op=0,gran=1,fovK=[.93,1],bk=[0,3,.1,.85],banner='30 литров на шар',bannerAt=.3,bannerSize=80,sfx=[('clank',.45,.7)])
sc(41.84,44.56,'Вместе — почти три миллиона тонн.',False,['q0','q1'],'day',**C,c1=[0.2,29,.02,.85],tags=[tg('на шары: 2,9 млн т','tag1',60,-190,.82)],sfx=[('pour',.05,.6)])
sc(44.56,47.28,'Больше, чем они сберегли за полтора года.',True,['q1','q1'],'day',**C,c1=29,c2=[0,17,.05,.8],tags=[tg('на шары: 2,9 млн т','tag1',60,-190,0),tg('сберегли: 1,7','tag2',40,-160,.5)])
sc(47.28,53.52,'Выходит, зря? Нет. Года через три долг вернётся, а служат шары десять лет.',True,['q1','q2'],['day','golden'],**C,c1=29,mark=[0,1,.24,.38],c2=K([17,17,30.5,30.5,43],[0,.33,.62,.68,.98]),days=None,banner='служат 10 лет',bannerAt=.72,bannerSize=84)
sc(53.52,56.64,'Ты бы пил воду из-под пластика? Подпишись.',False,['g0','g1'],'golden',**B,op=0,hx=3.9,glass=1,gran=1,tags=[])
sc(56.64,59.0,'И представь:',False,['h0','h0'],'day',**A,cov=[0,.05],pour=1)
for s in S:
    for k in [k for k,v in s['props'].items() if v is None or v==[]]: del s['props'][k]
ep=dict(title='Озеро прячут от солнца под 96 миллионами шаров',music=False,whisper='medium',captionStyle='word',autoOutro=False,stillPairs=False,parts=12,tail=.6,ambience=[],
 cover=dict(lines=['96 млн','*шаров*'],sub='в питьевой воде',fs=dict(world='shary',tod='day',post={'bloom':.16},cam=['cover','cover'],loc=0,cov=.45,pour=1,t=3)),scenes=S)
json.dump(ep,open('episodes/shary/episode.json','w'),ensure_ascii=False,indent=1); json.dump(TM,open('research/stand/shary.times.json','w'))
