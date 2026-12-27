# сборка episode.json «Мост из травы»; времена — из слов озвучки (research/stand/ichu.words.json) или черновые
import json,os
S=[];TM=[]
def sc(t0,t1,say,cont,cam,tod='day',sfx=None,**k):
    TM.append([t0,round(t1-t0,3)]); p=dict(world='ichu',post={'bloom':.16},bannerY=130,tod=tod,cont=cont,cam=cam); p.update(k)
    if sfx: p['sfx']=[dict(file='kit/'+f,at=a,volume=v) for f,a,v in sfx]
    S.append(dict(type='fs',say=say,props=p))
def tg(s,t,dx,dy,at=.3,end=1): return dict(s=s,t=t,dx=dx,dy=dy,at=at,end=end)
def K(k,at): return dict(k=k,at=at)
def lin(t0,a,b): return dict(h=[[0,1,a,b,1,1]])  # секунды идут ровно
A=dict(loc=0); B=dict(loc=1); C=dict(loc=2)
E=json.load(open('research/stand/ichu.ends.json')) if os.path.exists('research/stand/ichu.ends.json') else [3.0,4.8,7.4,9.6,13.2,15.4,19.2,23.0,25.0,30.6,31.8,34.4,38.2,41.0,43.4,45.4,47.2]
B0=[0]+E[:-1]
def at(i): return B0[i],E[i]
d=[b-a for a,b in zip(B0,E)]
sc(*at(0),'Каждый июнь этот мост бросают в реку!',False,['h0','h1'],'day',**A,o=1,fo=lin(0,.05,.05+d[0]),steel=0)
sc(*at(1),'А ему пятьсот лет.',True,['h1','h2'],'day',**A,o=1,fo=lin(0,.05+d[0],.05+d[0]+d[1]),banner='500 лет',bannerAt=.25,bannerSize=96,sfx=[('splash',.02,.8)])
sc(*at(2),'Зачем? Потому что он из травы.',False,['g0','g1'],'day',**A,o=1,ag=.35,camDur=.85,tags=[tg('трава ичу','grass',120,-330,.72)])
sc(*at(3),'Одну травинку порвёт и ребёнок.',False,['a0','a1'],'day',**B,sn=[0,1,.1,.95])
sc(*at(4),'Но траву мочат, бьют камнем и скручивают в шнур.',True,['a1','p1'],'day',camDur=.3,**B,sn=1,wa=[0,1,.1,.42],hit=K([0,0,3.4,3.4],[0,.42,.7,1]),tw=[0,1,.7,1],sfx=[('pour',.2,.5)])
sc(*at(5),'Его нужно шестнадцать километров!',True,['p1','k0'],'day',camDur=.6,**B,sn=1,wa=1,hit=3.4,tw=1,co=[0,1,.1,.95],banner='16 км шнура',bannerAt=.35,bannerSize=92)
sc(*at(6),'Чем сильнее тянешь, тем крепче травинки сжимают друг друга.',True,['k0','u1'],'day',camDur=.45,**B,sn=1,wa=1,hit=3.4,tw=1,co=1,pu=[0,1,.2,.7],sq=[0,1,.5,.8],sfx=[('creak',.35,.5)])
sc(*at(7),'Сплели тридцать шесть шнуров — вышел канат толщиной с бедро.',True,['u1','r1'],'day',camDur=.5,**B,sn=1,wa=1,hit=3.4,tw=1,co=1,pu=1,sq=1,bf=K([-3,-1.8,-.7,5.8],[0,.38,.6,1]),tags=[tg('36 шнуров','cords',-60,-230,.42,.72),tg('канат 15 см','rope',-120,420,.8)])
sc(*at(8),'Он держит почти две тонны!',False,['c0','c1'],'day',**C,li=[0,1,.05,.9],banner='почти 2 тонны',bannerAt=.35,bannerSize=88)
sc(*at(9),'Новые канаты тянут прямо по старому мосту: четыре вниз, два вместо перил.',False,['n0','n1'],'day',**A,o=1,nc=[.02,1,.02,.5],nt=[0,1,.52,.9],nl=0,tags=[tg('4 вниз','fl',-60,330,.62),tg('2 перила','rail',110,-330,.8)])
sc(*at(10),'Старый режут.',True,['n1','d1'],'day',**A,o=1,nc=1,nt=1,nl=0,fo=lin(0,.01,.01+d[10]))
sc(*at(11),'И за три дня сплетают новый.',True,['d1','w1'],'day',**A,o=1,nc=1,nt=1,nl=[0,1,.12,.95],fo=lin(0,.01+d[10],.01+d[10]+d[11]),banner='3 дня',bannerAt=.3,bannerSize=100,sfx=[('splash',.08,.6)])
sc(*at(12),'А если пропустить год? В пандемию мост не сменили.',True,['w1','y1'],['day','night','day'],**A,nc=1,nt=1,nl=1,na=[0,1,.1,.95],banner='2020',bannerAt=.45,bannerSize=100)
sc(*at(13),'Он обвис, и в марте рухнул сам.',True,['y1','y2'],'day',**A,nc=1,nt=1,nl=1,na=1,br=dict(h=[[0,.42,-.02,-.01,0,0],[.42,1,0,.58*d[13],1,1]]),banner='март 2021',bannerAt=.4,bannerSize=92,sfx=[('crack',.42,.8)])
sc(*at(14),'Рядом давно есть стальной мост.',False,['s0','s1'],'day',**A,steel=1,nc=1,nt=1,nl=1,na=.15,tags=[tg('стальной','steel',120,-300,.35)])
sc(*at(15),'А ты бы пошёл по травяному?',False,['v0','v1'],'day',**A,nc=1,nt=1,nl=1,na=.1,sw=.3)
sc(*at(16),'Подпишись. Ведь',False,['h0','h0'],'day',**A,o=1,sw=.12)
ep=dict(title='Мосту 500 лет. И каждый июнь его бросают в реку',music=False,whisper='medium',captionStyle='word',autoOutro=False,stillPairs=False,parts=12,tail=.4,ambience=[],
 cover=dict(lines=['Мост','из *травы*'],sub='500 лет над пропастью',fs=dict(world='ichu',tod='golden',post={'bloom':.16},cam=['cover','cover'],loc=0,nc=1,nt=1,nl=1,t=3)),scenes=S)
json.dump(ep,open('episodes/ichu/episode.json','w'),ensure_ascii=False,indent=1); json.dump(TM,open('research/stand/ichu.times.json','w'))
