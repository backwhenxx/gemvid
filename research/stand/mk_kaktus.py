import json
S=[];TM=[]
W='kaktus'
TT=json.load(open('research/stand/kaktus.cuts.json')); END=TT[-1]; ix=0
def sc(say,cont,cam,tod='golden',**k):
    global ix
    t0,t1=TT[ix],TT[ix+1]; ix+=1
    TM.append([t0,round(t1-t0,3)]); p=dict(world=W,post={'bloom':0.16},bannerY=230); p.update(tod=tod,cont=cont)
    if cam: p['cam']=cam
    p.update(k); S.append(dict(type='fs',say=say,props=p))
def tg(s,t,dx,dy,at=.4,end=1): return dict(s=s,t=t,dx=dx,dy=dy,at=at,end=end)
def fx(*a): return [dict(file=f,at=at,volume=v) for f,at,v in a]
ST='storm'; D='day'; G='golden'; N='night'
TR=dict(H=3.6,R=.3,pl=0,gr=0,tree=1,lv=1,br=1)
PO=dict(H=6,R=.42,pl=0)                       # голый столб
GP=dict(H=8,R=.62,pl=.12)                     # гармошка
thirst=dict(R=.52,pl=.2); full=dict(R=.86,pl=.045)
def P(*ds,**k):
    o={}
    for d in ds:o.update(d)
    o.update(k); return o
# 0 хук
sc('Оно выпивает семьсот пятьдесят литров за один ливень.',False,None,ST,orbit='hook',**P(GP,R=[.5,.88,.1,.95],pl=[.2,.045,.1,.95]),rain=1,wet=.8,pud=1,hook=dict(lines=['ВЫПИВАЕТ','*750 ЛИТРОВ*','ЗА ЛИВЕНЬ'],y=230),sfx=fx(('banan_whoosh',0,.3),('kaktus_rain',0,.5),('shield_rise',.25,.3)))
sc('Собери такое сам.',False,['put0','put0'],D,**P(TR,lift=[7,3,0,1]),banner='собери сам',bannerAt=.1,bannerY=1330,sfx=fx(('banan_whoosh',.2,.2),))
sc('Сажаешь в пустыне дерево.',True,['put0','put1'],D,**P(TR,lift=[3,0,0,.45]),sfx=fx(('banan_thud',.42,.6),('nasos_wind',0,.2)))
sc('Оно сохнет: вода улетает через листья.',False,['cr0','cr1'],D,**P(TR,vap=[0,1,.0,.3],wilt=[0,1,.15,.95]),tags=[tg('вода уходит','crown',60,-420,.35)],sfx=fx(('banan_gas',.1,.35),('banan_wave',.4,.25)))
sc('Поэтому листья — долой!',True,['cr1','put1'],D,**P(TR,wilt=1,fall=[0,1,.25,1]),sfx=fx(('banan_wave',.3,.45),))
sc('Но листья — это кухня.',False,['pile0','pile1'],D,**P(TR,wilt=1,fall=1,br=0,H=4.6),tags=[tg('кухня дерева','pile',40,330,.3)],sfx=fx(('nasos_click',.3,.3),))
sc('Без них дерево голодает.',False,['hung0','hung1'],D,**P(PO,H=5,R=[.32,.26],gr=0,pale=[0,1,0,.8],bn=[0,.75,.1,1]),sfx=fx(('shield_low',.1,.4),))
sc('Поэтому красишь ствол в зелёный:',False,['gr0','gr0'],D,**P(PO,R=.38,gr=[0,1,.15,.95],bn=[.3,0,0,.6]),sfx=fx(('banan_wave',.1,.35),('shield_rise',.2,.25)))
sc('теперь солнце ловит он.',True,['gr0','gr1'],D,**P(PO,R=.38),ray=[0,1,.05,.6],tags=[tg('ствол вместо листьев','trunk',120,-330,.45)],sfx=fx(('nasos_click',.15,.3),('nasos_click',.3,.3),('nasos_click',.45,.3)))
sc('Но дождя нет месяцами,',False,['dry0','dry0'],D,loc=1,**P(PO,R=.36,pale=[0,.5]),rd=1,tags=[tg('сухо','deep',240,-120,.35)],sfx=fx(('nasos_wind',0,.35),))
sc('а лужи быстро высыхают.',True,['dry0','dry1'],D,loc=1,**P(PO,R=.36,pale=.5),rd=1,pud=dict(k=[0,1,0],at=[0,.25,1]),wd=dict(k=[0,.45,0],at=[0,.25,1]),wet=dict(k=[0,.6,0],at=[0,.25,1]),vap=[0,1,.35,.6],vlow=1,sfx=fx(('banan_splash',.05,.3),('banan_gas',.4,.35)))
sc('Поэтому корни — не вглубь, а вширь,',False,['root0','root1'],G,loc=1,**P(PO,R=.38),rd=[1,0,.1,.45],rw=[0,1,.4,1],sfx=fx(('shield_low',.1,.3),('shield_dig',.45,.35)))
sc('на глубине ладони.',False,['rootM0','rootM1'],G,loc=1,**P(PO,R=.38),rw=1,wd=[0,.3,.2,.8],suck=[0,1,.3,.7],tags=[tg('всего 8 см','wide',-150,360,.2)],banner='до 30 метров вширь',bannerAt=.35,sfx=fx(('nasos_water',.1,.35),))
sc('Ливень!',False,['fl0','fl0'],ST,**P(PO,H=7,R=[.45,.55]),rain=1,wet=.8,pud=1,sfx=fx(('kaktus_rain',0,.6),('kaktus_thunder',0,.5)))
sc('Ствол напился — и лопнул.',True,['fl0','fl1'],ST,**P(PO,H=7,R=[.55,.98,0,.62]),rain=1,wet=.8,pud=1,crack=[0,1,.62,.7],jet=[0,1,.64,.72],sfx=fx(('kaktus_rain',0,.5),('shield_rise',.05,.35),('shield_burst',.6,.55),('banan_splash',.66,.4)))
sc('Поэтому — складки, как у гармошки:',False,['cap0','cap1'],G,H=2,cap=1,R=dict(k=[.8,.8,.62],at=[0,.2,.9]),pl=dict(k=[0,0,.2],at=[0,.2,.9]),tags=[tg('складки','pleat',170,-330,.6)],sfx=fx(('kaktus_accord',.25,.4),))
sc('пьёт — раздувается,',False,['ac0','ac0'],ST,**P(GP,R=[.52,.9,.05,.9],pl=[.2,.04,.05,.9]),rain=1,wet=.8,pud=1,sfx=fx(('kaktus_rain',0,.45),('kaktus_accord',.1,.4)))
sc('жажда — сжимается.',False,['ac0','ac1'],D,**P(GP,R=[.9,.5,.05,.9],pl=[.04,.22,.05,.9]),sfx=fx(('kaktus_accord',.1,.35),('nasos_wind',0,.2)))
sc('Но теперь в нём тонны воды.',False,['bend0','bend0'],G,**P(GP,full,bn=[0,.12]),wet=.4,pud=.6,banner='5 тонн',bannerAt=.45,bannerSize=90,sfx=fx(('shield_low',.4,.5),))
sc('Он гнётся, как варёная макаронина.',True,['bend0','bend1'],G,**P(GP,full,bn=dict(k=[.12,1.3,1.75,1.65],at=[0,.5,.8,1])),wet=.4,pud=.6,sfx=fx(('kaktus_creak',.05,.5),))
sc('Поэтому внутрь — деревянные прутья,',False,['rib0','rib1'],G,**P(GP,R=.74,pl=.09,op=[0,1.0,0,.3]),rb=[0,1,.3,1],sfx=fx(('seif_clunk',.35,.35),('seif_clunk',.55,.35),('seif_clunk',.75,.35)))
sc('как арматура.',False,['cap1','cap0'],G,H=2,cap=1,R=.74,pl=.12,rb=[.15,1,0,.6],tags=[tg('прутья кольцом','rodC',150,-360,.3)],sfx=fx(('seif_clunk',.15,.35),('seif_clunk',.4,.35)))
sc('Но бочку воды в пустыне хотят все.',False,None,G,orbit='mid',**P(GP,R=.74,pl=.09),sfx=fx(('banan_whoosh',0,.2),))
sc('Её грызут!',False,['bite0','bite1'],G,**P(GP,R=.74,pl=.09),bite=[0,1.05,0,.95],sfx=fx(('kaktus_crunch',.02,.6),('kaktus_crunch',.3,.6),('kaktus_crunch',.6,.6)))
sc('Поэтому — иголки.',False,['sm0','sp1'],G,**P(GP,R=.74,pl=.12),sp=[0,1,0,.7],sfx=fx(('kaktus_prick',.05,.45),))
sc('Осталось дышать. Откроешь поры днём —',False,['po0','po0'],D,**P(GP,R=.74,pl=.09),sp=1,pv=1,po=[0,1,.5,.85],tags=[tg('поры','pore',200,-360,.35)],sfx=fx(('banan_gas',.55,.3),))
sc('вода снова улетит.',True,['po0','po1'],D,**P(GP,R=[.74,.66],pl=[.09,.13]),sp=1,pv=1,po=1,pvap=[0,1,0,.3],sfx=fx(('banan_gas',0,.4),))
sc('Поэтому он дышит только ночью.',False,['po1','nt0'],[N],**P(GP,R=.7,pl=.1),sp=1,pv=1,po=[0,1,.05,.3],air=[0,1,.15,.4],night=1,sfx=fx(('kaktus_night',0,.5),))
sc('Узнал?',False,['end0','end0'],[N,'morning'],**P(GP,H=[8,9],R=.7),sp=1,ss=.7,night=[1,0,0,.5],sfx=fx(('banan_whoosh',0,.2),))
sc('Ты собрал кактус сагуаро!',True,['end0','end1'],['morning',G],**P(GP,H=[9,10.5],R=.7),sp=1,ss=.7,fam=[0,1,.1,.9],arm=[0,1.4,.05,1],sfx=fx(('kaktus_grow',.05,.5),))
sc('Двенадцать метров, пять тонн.',True,['end1','end1'],G,**P(GP,H=[10.5,12,0,.4],R=.72),sp=1,ss=.7,fam=1,arm=1.4,rul=[0,1,.05,.6],banner='12 метров · 5 тонн',bannerAt=.3,sfx=fx(('nasos_click',.1,.3),('nasos_click',.25,.3),('nasos_click',.4,.3),('nasos_click',.55,.3)))
sc('А первую руку отрастит лет через семьдесят.',False,['arm0','arm1'],G,**P(GP,H=10,R=.7),sp=1,ss=.7,fam=1,only=1,arm=[0,.66,.15,.95],banner='через 70 лет',bannerAt=.55,tags=[tg('первая рука','arm',-60,330,.6)],sfx=fx(('kaktus_grow',.15,.45),))
sc('Что тут главное: гармошка, иголки или ночное дыхание?',False,['q0','q1'],G,**P(GP,H=12,R=dict(k=[.6,.84,.68],at=[0,.35,.7]),pl=dict(k=[.17,.05,.12],at=[0,.35,.7])),sp=1,ss=.7,fam=1,arm=1.4,banner='гармошка\nиголки\nили ночное дыхание?',bannerAt=.25,bannerSize=54,sfx=fx(('nasos_click',.3,.3),('nasos_click',.5,.3),('nasos_click',.65,.3)))
sc('Подпишись — и жди ливня.',False,None,[G,ST],orbit='fin',**P(GP,H=12,R=.62,pl=.16),sp=1,ss=.7,fam=1,arm=1.4,rain=[0,1,.4,.85],wet=[0,.8,.4,1],sfx=fx(('banan_whoosh',0,.2),('kaktus_thunder',.45,.5),('kaktus_rain',.5,.5)))
assert ix==len(TT)-1,(ix,len(TT))
ep=dict(title='Собери растение, которое пьёт 750 литров за ливень',music=False,whisper='medium',captionStyle='word',autoOutro=False,stillPairs=False,parts=12,ambience=[],
 cover=dict(lines=['ПЬЁТ','*750 ЛИТРОВ*'],sub='за один ливень',fs=dict(world=W,tod=G,post={'bloom':.16},cam=['cover','cover'],H=11,R=.7,pl=.12,sp=1,ss=.7,arm=1.4,fam=1,t=3)),scenes=S)
json.dump(ep,open('episodes/kaktus/episode.json','w'),ensure_ascii=False,indent=1); json.dump(TM,open('research/stand/kaktus.times.json','w'))
