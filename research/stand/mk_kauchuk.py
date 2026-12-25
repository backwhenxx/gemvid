import json
S=[];TM=[];END=64.26
W='kauchuk'
def sc(t0,t1,say,cont,cam,tod='day',**k):
    TM.append([t0,round(t1-t0,3)]); p=dict(world=W,post={'bloom':0.15},bannerY=230); p.update(tod=tod,cont=cont)
    if cam: p['cam']=cam
    p.update(k); S.append(dict(type='fs',say=say,props=p))
def tg(s,t,dx,dy,at=.5,end=1): return dict(s=s,t=t,dx=dx,dy=dy,at=at,end=end)
def fx(*a): return [dict(file=f,at=at,volume=v) for f,at,v in a]
M='morning'
sc(0,3.05,'Это дерево надрезали, и потекло молоко.',False,None,M,orbit='hook',loc=0,cut=[0,1,0,.5],kn=dict(k=[1,1,0],at=[0,.5,.62]),milk=[0,1,.3,.85],cup=[.05,.15,.8,1],hook=dict(lines=['ДЕРЕВО,','КОТОРОЕ','*ДОЯТ*'],y=250),sfx=fx(('banan_jungle',0,.25),('chemodan_slide',.15,.25),('nasos_water',.6,.25)))
sc(3.05,5.3,'Скоро оно удержит сто тонн.',False,['tr0','tr1'],M,loc=0,cut=1,milk=1,cup=[.15,.3],wt=[0,1,0,.62],banner='100 тонн?',bannerAt=.55,sfx=fx(('shield_rise',0,.25),('shield_low',.55,.4)))
sc(5.3,7.75,'За раз дерево даёт меньше стакана.',False,['cu0','cu1'],M,loc=0,cut=1,milk=1,cup=[.3,1,0,.9],tags=[tg('меньше стакана','cup',60,330,.45)],sfx=fx(('nasos_water',0,.3),))
sc(7.75,9.1,'Капнули кислоты —',False,['pa0','pa0'],M,loc=1,acid=[.2,1,0,.35],curd=0,tags=[tg('кислота','acid',0,-260,.2)],sfx=fx(('banan_splash',.35,.25),))
sc(9.1,10.95,'и молоко свернулось в творог.',True,['pa0','pa1'],M,loc=1,acid=[1,.2,.1,.5],curd=[0,1,0,.8],sfx=fx(('banan_cold',.1,.25),))
sc(10.95,12.5,'Творог раскатали в коврик',False,['ro0','ro1'],M,loc=1,roll=[0,1,0,1],sfx=fx(('shield_roll',0,.4),))
sc(12.5,14.65,'и повесили коптиться, как рыбу.',False,['sm0','sm1'],M,loc=2,hang=[0,1,0,.45],am=[0,.35,.4,1],sfx=fx(('seif_torch',0,.25),('chemodan_flap',.2,.3)))
sc(14.65,15.8,'На пять дней.',True,['sm1','sm1'],M,loc=2,hang=1,am=[.35,1],days=[1,5],sfx=fx(('seif_torch',0,.25),('nasos_click',.3,.3),('nasos_click',.6,.3)))
sc(15.8,17.45,'Теперь он тянется.',False,['st0','st1'],loc=3,str=[1,2.1,.25,.8],heat=0,frost=0,sfx=fx(('shield_rise',.25,.3),))
sc(17.45,18.9,'Но в жару липнет,',True,['st1','st1'],loc=3,str=2.1,heat=[0,1,.1,.85],frost=0,banner='жара: липнет',bannerAt=.5,sfx=fx(('banan_gas',.2,.25),))
sc(18.9,20.45,'а на морозе дубеет.',True,['st1','st0'],loc=3,str=2.1,heat=[1,0,0,.3],frost=[0,1,.2,.75],banner='мороз: дубеет',bannerAt=.5,sfx=fx(('seif_wind',0,.35),('solpesh_crack',.65,.35)))
sc(20.45,22.8,'Поэтому добавили серу и нагрели.',False,['mi0','mi0'],loc=4,slip=[-1.2,0,0,.4],sul=[0,.55,.45,1],pull=0,tags=[tg('нити каучука',[-3,8.6,.4],-60,-420,.05,.5)],sfx=fx(('banan_low',.1,.2),('solpesh_coin',.6,.25)))
sc(22.8,25.35,'Она сшила нити внутри, как мостики:',True,['mi0','mi1'],loc=4,slip=0,sul=[.55,1,0,.6],pull=0,tags=[tg('мостик из серы',[1.6,7,.9],60,-430,.5)],sfx=fx(('nasos_click',.15,.35),('nasos_click',.4,.35)))
sc(25.35,27.2,'потяни — и прыгнет назад.',True,['mi1','mi1'],loc=4,slip=0,sul=1,pull=dict(k=[0,1,1,-.08,.03,0],at=[0,.4,.52,.68,.8,.92]),sfx=fx(('shield_rise',0,.3),('seif_snap',.55,.5)))
sc(27.2,28.95,'Но белый быстро стирается.',False,['gr0','gr0'],loc=5,gr=1,wear=[.08,1,.1,1],soot=0,pr=0,tags=[tg('белый','wear',-60,-360,.05)],sfx=fx(('shield_saw',0,.35),))
sc(28.95,30.9,'Поэтому всыпали сажу:',True,['gr0','gr1'],loc=5,gr=0,wear=1,soot=[0,1,.2,1],pr=0,tags=[tg('сажа','sootB',60,-400,.55)],sfx=fx(('banan_box',.35,.4),))
sc(30.9,33.25,'чёрный служит в десять раз дольше.',True,['gr1','gr2'],loc=5,gr=0,wear=1,soot=1,pr=[0,1,0,.25],wearB=[0,.09,.25,1],banner='в 10 раз дольше',bannerAt=.45,sfx=fx(('shield_saw',.2,.3),))
sc(33.25,36.25,'Чёрную ленту намотали слой за слоем,',False,['dr0','dr1'],loc=6,wind=dict(h=[[0,1,.12,1.04,.3,.38]]),sfx=fx(('chemodan_belt',0,.35),))
sc(36.25,38.15,'внутрь — стальные тросы.',True,['dr1','dr1'],loc=6,wind=dict(h=[[0,1,1.04,1.85,.38,.42]]),tags=[tg('стальные тросы','cord',40,-420,.35)],sfx=fx(('chemodan_belt',0,.35),('shield_clank',.4,.3)))
sc(38.15,40.35,'И запекли в форме, как вафлю.',False,['pr0','pr1'],loc=6,wind=5,lid=[1,0,0,.4],bake=[0,1,.4,.7],steam=[0,1,.4,.6],sfx=fx(('shield_clamp',.36,.5),('banan_gas',.5,.4)))
sc(40.35,41.6,'Догадался, что это?',True,['pr1','pr1'],loc=6,wind=5,lid=0,bake=1,steam=1,banner='что это?',bannerAt=.1,bannerSize=84,sfx=fx(('banan_gas',0,.3),('seif_tick',.3,.4),('seif_tick',.7,.4)))
Q=dict(loc=7,drv=-60)
sc(41.6,44.55,'Шина! Четыре метра, пять тонн.',False,None,'golden',orbit='tyre',**Q,lone=1,ry=-.5,car=1,banner='4 метра · 5 тонн',bannerAt=.45,sfx=fx(('shield_burst',0,.3),))
sc(44.55,47.6,'Восемь таких везут самый большой самосвал в мире.',False,['t0','t1'],'golden',loc=7,lone=0,car=1,drv=dict(h=[[0,1,-26,2,10,8]]),banner='БелАЗ-75710',bannerAt=.5,sfx=fx(('shield_hum',0,.45),('banan_horn',.4,.2)))
sc(47.6,49.5,'По сто тонн на колесо!',False,['w0','w1'],'golden',**Q,lone=1,ry=-.5,car=0,w7=[0,1,0,.42],sq=dict(k=[0,0,1,.8,.86],at=[0,.4,.52,.66,.8]),sfx=fx(('banan_thud',.4,.7),('shield_low',.4,.4)))
sc(49.5,51.75,'Из нефти резину тоже делают.',False,['oi0','oi0'],loc=8,load=[0,1,.2,.9],hot=0,tear=0,tags=[tg('из нефти','oil',-60,-420,.2),tg('из дерева','tree',60,-420,.2)],sfx=fx(('shield_rise',.2,.25),))
sc(51.75,54.45,'Но она сильнее греется и легче рвётся.',True,['oi0','oi1'],loc=8,load=[1,1.35],hot=[0,1,.1,.55],tear=[0,1,.7,.92],tags=[tg('из нефти','oil',-60,-420,0,.66),tg('из дерева','tree',60,-420,0)],sfx=fx(('banan_gas',.2,.25),('seif_snap',.7,.6),('banan_thud',.88,.5)))
sc(54.45,57.55,'Поэтому для гигантов до сих пор доят деревья.',False,None,M,orbit='farm',loc=9,big=1,sfx=fx(('banan_jungle',0,.3),))
sc(57.55,61.6,'На чём ты догадался: на твороге, на коптильне или на саже?',False,['ch0','ch1'],M,loc=1,tags=[tg('творог','r1',0,-330,.36),tg('коптильня','r2',0,-250,.56),tg('сажа','r3',0,-330,.82)],banner='На чём догадался?',bannerEnd=.98,sfx=fx(('nasos_click',.38,.35),('nasos_click',.58,.35),('nasos_click',.84,.35)))
sc(61.6,END,'Подпишись. А начинается всё так…',False,['tr1','tr0'],M,loc=0,cut=[0,.05,.85,1],kn=[0,1,.3,.6],milk=0,cup=.02,sfx=fx(('banan_jungle',0,.25),))
ep=dict(title='Из этого молока делают вещь, которая держит 100 тонн',music=False,whisper='medium',captionStyle='word',autoOutro=False,stillPairs=False,parts=12,ambience=[],
 cover=dict(lines=['МОЛОКО','*из дерева*'],sub='держит 100 тонн',fs=dict(world=W,tod=M,post={'bloom':.15},cam=['cover','cover'],loc=0,cut=1,milk=1,cup=.7,wt=.85,t=3)),scenes=S)
json.dump(ep,open('episodes/kauchuk/episode.json','w'),ensure_ascii=False,indent=1); json.dump(TM,open('research/stand/kauchuk.times.json','w'))
