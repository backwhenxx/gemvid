import json
S=[];TM=[];END=60.75
W='yolka'
def sc(t0,t1,say,cont,cam,tod='golden',**k):
    TM.append([t0,round(t1-t0,3)]); p=dict(world=W,post={'bloom':0.18},bannerY=230); p.update(tod=tod,cont=cont)
    if cam: p['cam']=cam
    p.update(k); S.append(dict(type='fs',say=say,props=p))
def tg(s,t,dx,dy,at=.5,end=1): return dict(s=s,t=t,dx=dx,dy=dy,at=at,end=end)
def fx(*a): return [dict(file=f,at=at,volume=v) for f,at,v in a]
R=dict(loc=0); M=dict(loc=1); N='dusk'
sc(0,2.7,'Эта ёлка простоит месяц.',False,None,orbit='hook',**R,hook=dict(lines=['ЁЛКА ПРОСТОИТ','ЦЕЛЫЙ','*МЕСЯЦ*'],y=230),sfx=fx(('banan_whoosh',0,.3),))
sc(2.7,5.02,'А эта высохнет за неделю.',False,['b0','b1'],**R,wilt=[0,1,.05,.8],fall=[0,1,.2,.9],days=[1,7],sfx=fx(('banan_wave',.1,.3),))
sc(5.02,7.4,'Разница — два сантиметра.',False,['s2','s3'],**M,ty=14,tank=0,fill=1,line=[0,1,.3,.6],tags=[tg('2 см','slice',240,260,.55)],banner='2 сантиметра',bannerAt=.45,sfx=fx(('nasos_click',.42,.35),))
sc(7.4,9.44,'Срубленная ёлка ещё жива.',False,['v0','v1'],**R,sap=[0,1,.1,.9],sfx=fx(('shield_rise',.1,.25),))
sc(9.44,13.9,'Корней нет, а она пьёт: до четырёх литров в первые сутки!',False,['bo0','bo1'],**R,sap=1,drunk=[0,4,.1,.92],banner='до 4 литров в сутки',bannerAt=.45,sfx=fx(('nasos_water',.1,.35),('nasos_click',.3,.25),('nasos_click',.5,.25),('nasos_click',.7,.25),('nasos_click',.9,.25)))
sc(13.9,16.7,'И без насоса. Хвоя испаряет воду',False,None,orbit='mid',**R,sap=1,vap=[0,1,.25,.6],tags=[tg('хвоя испаряет','needles',130,-330,.5)],sfx=fx(('banan_whoosh',0,.2),('banan_gas',.4,.25)))
sc(16.7,20.15,'и тянет новую снизу, как через тысячи соломинок.',False,['m0','m1'],**M,ty=0,lvl=4,fill=[.1,1,.02,.7],flow=1,tags=[tg('«соломинки» в стволе','tubes',-30,-330,.5)],sfx=fx(('nasos_water',0,.35),))
sc(20.15,23.95,'Но шесть часов без воды — и срез затянула смола.',False,['r0','r1'],**M,ty=[4,14,0,.3],lvl=4,tank=0,fill=1,air=[0,1,.3,.9],resin=[0,1,.38,.95],clock=[0,360],tags=[tg('смола','resin',-150,330,.62)],sfx=fx(('nasos_spit',.03,.25),('seif_tick',.3,.35),('seif_tick',.5,.35),('seif_tick',.7,.35)))
sc(23.95,25.3,'Соломинки закрыты.',True,['r1','r1'],**M,ty=14,lvl=4,tank=0,fill=1,air=1,resin=1,banner='закупорено',bannerAt=.3,sfx=fx(('shield_stop',.35,.35),))
sc(25.3,28.2,'Теперь ставь хоть в ведро: пить она не может.',False,['w0','w1'],**M,ty=[14,0,0,.35],lvl=4,fill=1,air=1,resin=1,flow=0,tags=[tg('вода не проходит','resinW',60,-480,.5)],sfx=fx(('banan_splash',.2,.45),('shield_no',.6,.35)))
sc(28.2,30.95,'Поэтому отпили снизу два сантиметра.',False,['s0','s1'],**M,ty=14,tank=0,fill=1,air=1,resin=1,line=[0,1,.2,.45],saw=[0,.3,.45,1],tags=[tg('2 см','slice',230,230,.42)],sfx=fx(('shield_saw',.6,.4),))
sc(30.95,32.45,'Ровно, не наискось.',True,['s1','s1'],**M,ty=14,tank=0,fill=1,air=1,resin=1,line=[1,0,.6,.75],saw=[.3,1,0,.68],drop=[0,1,.66,1],sfx=fx(('shield_saw',0,.45),('banan_box',.92,.5)))
sc(32.45,33.88,'И сразу в воду!',False,['w0','w1'],**M,gone=1,ty=[14,-2,0,.4],lvl=4,fill=1,air=[1,0,.4,.95],flow=[0,1,.6,1],sfx=fx(('banan_splash',.28,.5),))
D=dict(loc=3)
sc(33.88,36.1,'Только не стёсывай бока под подставку:',False,['d0','d1'],**D,drink=1,shave=[0,1,.25,1],sfx=fx(('seif_drill',.2,.18),('banan_box',.5,.3),('banan_box',.8,.3)))
sc(36.1,38.1,'пьёт как раз наружный слой.',False,['d1','d0'],**D,drink=[0,1,.02,.5],shave=0,tags=[tg('этот слой пьёт','ring',60,-430,.35)],sfx=fx(('nasos_water',0,.35),))
sc(38.1,40.28,'Сахар и аспирин? Не нужны.',False,['w0','w1'],**M,gone=1,ty=-2,lvl=4,fill=1,flow=1,sug=[0,1,0,.35],no=[0,1,.6,.85],tags=[tg('сахар','sugar',-20,-300,.2,.6),tg('аспирин','pills',20,-420,.38,.6)],sfx=fx(('banan_thud',.15,.3),('banan_thud',.32,.3),('shield_no',.62,.4)))
sc(40.28,41.45,'Простая вода.',True,['w1','w1'],**M,gone=1,ty=-2,lvl=4,fill=1,flow=1,sug=[1,0,0,.4],no=[1,0,0,.25],banner='просто вода',bannerAt=.15,sfx=fx(('nasos_water',0,.35),))
sc(41.45,45.5,'Но следи: ушла вода ниже среза — и смола вернётся.',True,['w1','w0'],**M,gone=1,ty=-2,lvl=[4,-5,.05,.55],fill=1,flow=dict(k=[1,1,0],at=[0,.4,.55]),air=[0,.8,.5,.95],resB=[0,1,.55,.95],tags=[tg('вода ниже среза','lvl',-250,190,.45)],sfx=fx(('banan_low',.35,.35),))
F=dict(loc=2)
sc(45.5,47.55,'А сухая ёлка вспыхивает',False,['f0','f0'],N,**F,ig=[0,1,0,.4],fire1=[0,.75,.45,1],fire2=[0,1,.42,.6],tags=[tg('сухая','dry',-60,-560,0,.45),tg('с водой','wet',60,-560,0,.45)],sfx=fx(('seif_torch',.3,.45),))
sc(47.55,48.92,'за семь секунд.',True,['f0','f1'],N,**F,ig=[1,0,0,.35],fire1=[.75,1],char=[0,.3],fire2=[1,.6],banner='7 секунд!',bannerAt=.1,bannerSize=90,sfx=fx(('seif_torch',0,.6),('shield_burst',0,.3)))
sc(48.92,51.25,'Та, что пьёт, — гаснет сама.',True,['f1','f1'],N,**F,fire1=[1,.45],char=[.3,1],fire2=[.6,0,.1,.5],smoke2=[0,1,.35,.65],tags=[tg('погасла','wet',30,-560,.5)],sfx=fx(('seif_torch',0,.45),('banan_gas',.4,.35)))
sc(51.25,54.6,'Ель простоит недели три, пихта — до пяти.',False,None,orbit='weeks',**R,days=[1,35],banner='ель — 3 недели\nпихта — до 5',bannerAt=.2,bannerY=1330,sfx=fx(('banan_whoosh',0,.2),('nasos_click',.2,.25),('nasos_click',.4,.25),('nasos_click',.6,.25)))
sc(54.6,57.65,'А у тебя какая: живая или искусственная?',False,['k0','k1'],**R,art=[0,1,.1,.45],tags=[tg('живая','live',60,-430,.35),tg('искусственная','art',-30,-520,.62)],sfx=fx(('banan_box',.3,.35),('nasos_click',.4,.3),('nasos_click',.66,.3)))
sc(57.65,END,'Подпишись — и долей воды своей ёлке.',False,None,orbit='fin',**R,sfx=fx(('banan_whoosh',.3,.2),('nasos_water',.35,.25)))
ep=dict(title='Ёлка простояла месяц. Секрет — срезать 2 сантиметра',music=False,whisper='medium',captionStyle='word',autoOutro=False,stillPairs=False,parts=12,ambience=[],
 cover=dict(lines=['ЁЛКА','*ЦЕЛЫЙ МЕСЯЦ*'],sub='секрет — срезать 2 см',fs=dict(world=W,tod='golden',post={'bloom':.18},cam=['cover','cover'],loc=0,t=3)),scenes=S)
json.dump(ep,open('episodes/yolka/episode.json','w'),ensure_ascii=False,indent=1); json.dump(TM,open('research/stand/yolka.times.json','w'))
