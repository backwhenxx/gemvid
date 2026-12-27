# сборка episode.json «Ёлочный шар»; времена E — концы фраз по озвучке
import json
S=[];TM=[]
def sc(t0,t1,say,cont,cam,tod='day',sfx=None,**k):
    TM.append([t0,round(t1-t0,3)]); p=dict(world='zershar',post={'bloom':.16},bannerY=130,tod=tod,cont=cont,cam=cam); p.update(k)
    if sfx: p['sfx']=[dict(file='kit/'+f,at=a,volume=v) for f,a,v in sfx]
    S.append(dict(type='fs',say=say,props=p))
def tg(s,t,dx,dy,at=.3,end=1): return dict(s=s,t=t,dx=dx,dy=dy,at=at,end=end)
def K(k,at): return dict(k=k,at=at)
try: E=json.load(open('research/stand/zershar.ends.json'))
except Exception: E=[2.9,4.6,9.9,14.2,17.4,23,25.2,30.2,32.6,37,39.6,42.2,44.6,48,49.6,53.6,55.8,56.8]
B=[0]+E[:-1]; I=iter(zip(B,E)); D=[b-a for a,b in zip(B,E)]
def n(*a,**k): sc(*next(I),*a,**k)
n('В пустой пузырь налили прозрачную воду.',False,['h0','h1'],'day',loc=0,flask=1,jet=[.12,.5,0,.3],lv=[0,.62,.12,1],sv=0)
n('И он стал зеркалом!',True,['h1','h1'],'day',loc=0,flask=[1,0,0,.6],jet=[.5,1,0,.25],lv=[.62,0,.25,.8],sv=[0,1,.02,.8])
n('Только это не вода, а серебро с сахаром. И такая вещь есть у тебя дома.',True,['h1','ing'],['day','golden'],loc=0,flask=0,sv=1,camDur=.4,tags=[tg('серебро','silver',20,200,.24),tg('сахар','sugar',-10,200,.38)],banner='ЧТО ЭТО?',bannerAt=.68,bannerSize=100)
n('Сначала греют стеклянную трубку, пока не потечёт, как карамель.',False,['b0','b1'],'dusk',loc=1,heat=[0,1,.05,.6],sag=[0,1,.5,1],fl=[.55,1,0,.25],bub=0,tags=[tg('стекло','tube',-20,-330,.1,.5)],sfx=[('fire',.05,.7)])
n('Дунули — и вырос пузырь, тонкий, как скорлупа.',True,['b1','b2'],['dusk','day'],loc=1,heat=[1,0,.15,.75],sag=[1,0,0,.3],fl=[1,0,0,.25],bub=[0,1,.05,.6],tags=[tg('скорлупа','egg',-60,260,.62)])
n('Но он прозрачный и почти не блестит. Раньше внутрь лили свинец и ртуть.',False,['c0','c1'],['golden','golden','dusk'],loc=0,lead=1,flask=[0,1,.4,.55],jet=[0,.5,.53,.63],lv=[0,.6,.62,1],sv=0,tags=[tg('жидкий свинец','lead',60,330,.76)],sfx=[('pour',.62,.7)])
n('Блестело! Но это яд.',True,['c1','c2'],'dusk',loc=0,lead=1,flask=[1,0,0,.35],jet=[.5,1,0,.2],lv=[.6,0,.15,.6],sv=[0,1,.02,.55],fume=[0,1,.35,.75],banner='ЯД!',bannerAt=.55,bannerSize=130)
n('Поэтому яд заменили сахаром. Он выгоняет серебро из раствора,',False,['g0','g1'],'day',loc=2,sug=[0,1,.02,.55],set=[0,.42,.5,1],lay=0,tags=[tg('серебро','ion',-20,-300,.1,.5),tg('сахар','sug2',40,-330,.42,.9),tg('стекло','glass',20,240,.1)])
n('и оно само садится на стекло.',True,['g1','g2'],['day','morning'],loc=2,sug=1,set=[.42,1,0,.75],lay=[0,1,.62,1],tags=[tg('стекло','glass',20,240,0),tg('зеркало','lay',30,-380,.72)])
n('Потом пузырь окунают в краску: снаружи цвет, внутри зеркало.',False,['p0','p1'],'morning',loc=5,dip=dict(k=[0,1,2,2],at=[0,.3,.58,1]),op=[0,1,.7,.88],sfx=[('splash',.24,.6)],tags=[tg('цвет','out',-60,-280,.6),tg('зеркало','inside',60,420,.86)])
n('Мастер успевал шестьсот штук в день.',False,['f0','f0'],'day',loc=3,fovK=[1,.93],banner='600 в день',bannerAt=.2,bannerSize=96)
n('А потом взяли машину для лампочек,',True,['f0','f1'],'day',fovK=[.93,1],loc=3,camDur=.75,sfx=[('motor',.15,.7)],tags=[tg('жидкое стекло','ribbon',-20,-300,.62)])
n('и она выдула триста тысяч!',True,['f1','f2'],['day','golden'],loc=3,heap=[0,1,.05,1],banner='300 000 в день',bannerAt=.3,bannerSize=92)
n('Осталось надеть колпачок с петелькой. Узнал?',False,['k0','k1'],'golden',loc=5,cap=dict(k=[0,1,1,2],at=[.1,.5,.62,.95]),sfx=[('click',.45,.7)])
n('Это ёлочный шар!',False,['t2','t0'],'golden',loc=4)
n('А у тебя какие: стекло, пластик или бабушкины на прищепках?',True,['t0','t1'],['golden','dusk'],loc=4,camDur=.45,tags=[tg('стекло','glassB',-60,-300,.3),tg('пластик','plast',60,-300,.45),tg('на прищепке','clip',-60,260,.68)])
n('Подпишись. И загляни в старый шар.',True,['t1','t2'],['dusk','golden'],loc=4)
n('Ведь однажды…',False,['h0','h0'],'day',loc=0,flask=1,jet=[0,.12],lv=0,sv=0)
ep=dict(title='В стеклянный пузырь налили серебро с сахаром. Он висит у тебя дома',music=False,whisper='medium',captionStyle='word',autoOutro=False,stillPairs=False,parts=12,tail=.4,ambience=[],
 cover=dict(lines=['Серебро','с *сахаром*'],sub='эта вещь висит у тебя дома',fs=dict(world='zershar',tod='golden',post={'bloom':.16},cam=['cover','cover'],loc=4,t=3)),scenes=S)
json.dump(ep,open('episodes/zershar/episode.json','w'),ensure_ascii=False,indent=1); json.dump(TM,open('research/stand/zershar.times.json','w'))
print(len(S),'планов',sum(not s['props']['cont'] for s in S)-1,'склеек')
