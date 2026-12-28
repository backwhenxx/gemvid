# сборка episode.json «Озеро из олова»; времена E — концы фраз по озвучке
import json
S=[];TM=[]
def sc(t0,t1,say,cont,cam,tod='day',sfx=None,**k):
    TM.append([t0,round(t1-t0,3)]); p=dict(world='olovo',post={'bloom':.16},bannerY=150,tod=tod,cont=cont); p.update(k)
    if cam=='orbit': p['orbit']='hook'
    else: p['cam']=cam
    if sfx: p['sfx']=[dict(file='kit/'+f,at=a,volume=v) for f,a,v in sfx]
    S.append(dict(type='fs',say=say,props=p))
def tg(s,t,dx,dy,at=.3,end=1): return dict(s=s,t=t,dx=dx,dy=dy,at=at,end=end)
def K(k,at): return dict(k=k,at=at)
try: E=json.load(open('research/stand/olovo.ends.json'))
except Exception: E=[2.2,4.6,6.8,11.4,13.6,16,19.8,23.2,26.4,29.6,34.5,38,41.2,45.2,48,51,54,56.2,60,63,64.5]
B=[0]+E[:-1]; I=iter(zip(B,E))
def n(*a,**k): sc(*next(I),*a,**k)
n('Твоё окно когда-то плавало!',False,'orbit','day',loc=0,s=[23,25],hero=1,hook=dict(lines=['ТВОЁ ОКНО','*ПЛАВАЛО*'],y=300))
n('По озеру из жидкого олова.',True,['h1','h2'],'day',loc=0,s=[25,27],hero=1,tags=[tg('жидкое олово','tin2',-60,300,.35)])
n('Сначала это был песок.',False,['s0','s1'],'morning',loc=0,s=[-39,-36],tags=[tg('песок','sand',-120,-330,.15)])
n('Печь на полторы тысячи градусов плавит его двое суток.',True,['s1','f1'],['morning','golden'],loc=0,s=[-36,-15],banner='1500 °C',bannerAt=.45,bannerSize=110,sfx=[('fire',.4,.8)])
n('Стекло течёт, как мёд. Но как сделать его ровным?',True,['f1','p1'],['golden','day'],loc=0,s=[-15,-.5],ph=1.2,camDur=.7)
n('Раньше катали валом и шлифовали с двух сторон.',False,['t0','t1'],'golden',loc=1,rl=[0,1,.02,.42],sh1=[1,0,.2,.5],gr=[0,1,.5,1],tags=[tg('вал','roll',-60,-330,.05,.4)],sfx=[('motor',.55,.7)])
n('А теперь стеклу дают не стол, а озеро!',True,['t1','t2'],['golden','day'],loc=1,rl=1,sh1=0,gr=1,lake=[0,1,0,.7],pr=[0,1,.55,1],sfx=[('pour',.3,.7)])
n('Олово тяжелее, и стекло не тонет.',False,['c0','c1'],'day',loc=2,drop=[0,1,0,.7],spr=[0,.2,.7,1],tags=[tg('стекло','cGl',150,-330,.55),tg('олово','cTin',-10,240,.1)])
n('Лента сама растекается до семи миллиметров.',True,['c1','c1'],'day',loc=2,drop=1,spr=[.2,1,0,.75],rm=[0,1,.35,.75],banner='7 мм',bannerAt=.7,bannerSize=120)
n('Но окну хватит четырёх.',True,['c1','c2'],'day',loc=2,drop=1,spr=1,rm=1,m4=1,thin=0,banner='нужно 4 мм',bannerAt=.2,bannerSize=100)
n('Поэтому её тянут за кромки, как тесто.',False,['r0','r1'],'day',loc=0,s=[8.6,12.2],hero=1,tags=[tg('зубчатый ролик','teeth',-60,290,.2)],sfx=[('chain',.1,.5)])
n('Но на воздухе олово покроется грязной коркой.',True,['r1','r2'],['day','dusk'],loc=0,s=[12.2,15],hero=1,dirt=[0,1,.1,.95],tags=[tg('грязная корка','crust',-40,300,.5)])
n('Поэтому вместо воздуха тут азот.',True,['r2','r3'],['dusk','day'],loc=0,s=[15,18],hero=1,dirt=[1,0,.2,.9],n2=[0,1,0,.25],tags=[tg('азот','n2',-60,-260,.2)],sfx=[('wind',.1,.5)])
n('Через пятьдесят метров стекло твердеет прямо на плаву.',True,['r3','l2'],'day',loc=0,s=[18,47],hero=1,n2=[1,0,0,.4],banner='50 метров',bannerAt=.5,bannerSize=100)
n('Но остынет быстро — и лопнет!',False,['k0','k1'],'dusk',loc=3,coo=[0,1,0,.5],cr=[0,1,.35,.68],sh=[0,1,.68,1],sfx=[('crack',.4,.6),('glass',.68,.9)])
n('Поэтому дальше — сто метров печи.',False,['l0','l1'],'golden',loc=0,s=[62,150],hero=1,banner='100 метров',bannerAt=.35,bannerSize=100)
n('Резак —',True,['l1','l2'],['golden','day'],loc=0,s=[150,157.6],hero=1,cut=[0,1,.3,1],tags=[])
n('и лист стоит в твоей комнате.',False,['w0','w1'],'day',loc=4)
n('А олово он помнит: под особой лампой одна сторона светится.',True,['w1','w3'],['day','dusk','night'],loc=4,li=[0,1,.1,.45],uv=[0,1,.5,.75],tags=[tg('сторона, что лежала на олове','pane',60,-420,.72)],sfx=[('click',.5,.7)])
n('Какая у тебя: к улице или к комнате?',True,['w3','w2'],'night',loc=4,li=1,uv=1,sd=[0,1,.3,.5],sd2=[0,1,.6,.8],tags=[tg('к улице?','out',100,-330,.35),tg('к комнате?','inn',-60,330,.65)])
n('Подпишись. И знай:',False,['h0b','h0a'],'day',loc=0,s=[21,23],hero=1)
ep=dict(title='Твоё окно плавало. По озеру из жидкого металла',music=False,whisper='medium',captionStyle='word',autoOutro=False,stillPairs=False,parts=12,tail=.4,ambience=[],
 cover=dict(lines=['Твоё окно','*плавало*'],sub='по озеру из жидкого металла',fs=dict(world='olovo',tod='day',post={'bloom':.16},cam=['h1','h1'],loc=0,s=25,hero=1,t=3)),scenes=S)
json.dump(ep,open('episodes/olovo/episode.json','w'),ensure_ascii=False,indent=1); json.dump(TM,open('research/stand/olovo.times.json','w'))
print(len(S),'планов',sum(not s['props']['cont'] for s in S)-1,'склеек')
