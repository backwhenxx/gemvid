import json
W='gaes'
SC=[
 ("Эта электростанция тратит больше энергии, чем выдаёт.", ["hook","hall"], "golden", dict(lv=0,dn=1,up=0,sp=(3,3)), dict(banner="тратит больше, чем выдаёт",bannerAt=0.35, tags=[dict(s="генераторы",t="gen",dx=-150,dy=-260,at=0.6,end=1.0)], sounds=[dict(q="water rushing pipe",at=0,volume=0.07,len=3)])),
 ("И её всё равно построили. Это ГАЭС Бат-Каунти в Вирджинии: два озера, одно над другим.", ["hall","wide"], "golden", dict(lv=0,dn=1,up=0,sp=(3,3)), dict(banner="ГАЭС Бат-Каунти, США",bannerAt=0.3, tags=[dict(s="верхнее озеро",t="up",dx=-60,dy=-200,at=0.62,end=1.0),dict(s="нижнее озеро",t="low",dx=-120,dy=-160,at=0.75,end=1.0)])),
 ("Между ними — триста восемьдесят метров высоты и тоннели внутри горы.", ["wide","sect"], "golden", dict(lv=0,dn=1,up=0,sp=(3,3)), dict(banner="380 метров",bannerAt=0.3, tags=[dict(s="тоннель",t="tun",dx=120,dy=-160,at=0.55,end=1.0),dict(s="шахта",t="shaft",dx=150,dy=-120,at=0.7,end=1.0)])),
 ("Ночью электричество дешёвое.", ["sect","hall"], ["golden","night"], dict(lv=0,dn=(1,0,0.2,0.7),up=0,sp=(3,0)), dict(banner="ночью — дёшево",bannerAt=0.3)),
 ("Турбины крутятся наоборот — и работают как насосы.", ["hall","gen"], "night", dict(lv=0,dn=0,up=(0,1,0.4,0.8),sp=(0,-3)), dict(tags=[dict(s="турбина = насос",t="unit",dx=-160,dy=-300,at=0.45,end=1.0)], sounds=[dict(q="electric motor start",at=0.2,volume=0.06,len=2.5)])),
 ("Они гонят воду вверх, и верхнее озеро за ночь поднимается на тридцать метров.", ["gen","upper"], "night", dict(lv=(0,1,0.45,1),dn=0,up=1,sp=(-3,-3)), dict(banner="+30 метров за ночь",bannerAt=0.6, tags=[dict(s="верхнее озеро",t="up",dx=-80,dy=-220,at=0.7,end=1.0)])),
 ("Днём, когда все включают чайники, воду отпускают вниз.", ["upper","wide"], ["night","day"], dict(lv=(1,0.85),dn=(0,1,0.5,0.85),up=(1,0,0,0.35),sp=(-3,3)), dict(sounds=[dict(q="waterfall",at=0.55,volume=0.05,len=2.5)])),
 ("Восемьсот пятьдесят кубометров в секунду падают на шесть турбин.", ["wide","hall"], "day", dict(lv=(0.85,0.7),dn=1,up=0,sp=(3,3)), dict(banner="850 м³ в секунду",bannerAt=0.25, tags=[dict(s="6 турбин",t="gen",dx=-140,dy=-280,at=0.75,end=1.0)])),
 ("Это три гигаватта — как три атомных реактора.", ["hall","lake"], "day", dict(lv=(0.7,0.55),dn=1,up=0,sp=(3,3)), dict(banner="3 гигаватта",bannerAt=0.2, tags=[dict(s="вода уходит в нижнее озеро",t="out",dx=-60,dy=-260,at=0.6,end=1.0)])),
 ("Но назад возвращается только около восьмидесяти процентов. Пятая часть энергии теряется.", ["lake","bat"], "day", dict(lv=(0.55,0.4),dn=1,up=0,sp=(3,3),bat=(0,1,0.1,0.4),loss=(0,1,0.62,0.66)), dict(banner="возвращается около 80 %",bannerAt=0.3, tags=[dict(s="минус пятая часть",t="bat",dx=-120,dy=-300,at=0.7,end=1.0)])),
 ("Зачем? Ночью энергию покупают дёшево, а днём продают дорого.", ["bat","town"], ["day","golden"], dict(lv=(0.4,0.3),dn=1,up=0,sp=(3,3),bat=1,loss=1), dict(banner="купили дёшево —\nпродали дорого",bannerAt=0.3)),
 ("Это гигантская батарейка из воды. Батарейка, которая теряет пятую часть заряда, — гениально или глупо?", ["town","end"], "golden", dict(lv=(0.3,0.15),dn=1,up=0,sp=(3,3),bat=1,loss=1), dict(banner="гениально или глупо?",bannerAt=0.62)),
 ("Подпишись.", ["end","end2"], "golden", dict(lv=(0.15,0.1),dn=1,up=0,sp=(3,3),bat=1,loss=1), dict()),
]
def dur(s): return max(2.0, len(s)/14.0)
ang=0.0; scenes=[]
for i,(say,cam,tod,q,ex) in enumerate(SC):
  d=dur(say); p=dict(world=W,cam=cam,cont=i>0,tod=tod)
  for k,v in q.items():
    if k=='sp':
      continue
      a0=ang; ang=ang+(v[0]+v[1])/2*d; p['ang']=[round(a0,3),round(ang,3)]
    else: p[k]=list(v) if isinstance(v,tuple) else v
  p.setdefault('bat',0); p.setdefault('loss',0)
  for k,v in ex.items(): p[k]=v
  if 'banner' in p: p['bannerY']=250
  scenes.append(dict(type='fs',say=say,props=p))
ep=dict(title="Эта электростанция тратит больше, чем вырабатывает",music=False,whisper="medium",captionStyle="word",autoOutro=False,stillPairs=False,
 ambience=[dict(q="mountain stream birds",frm=0,to=70,volume=0.02)],
 cover=dict(lines=["Батарейка","*из двух озёр*"],sub="как устроена ГАЭС",fs=dict(world=W,cam=["cover","cover"],tod="golden",t=3,lv=0.5,dn=1,ang=1,bat=0,loss=0)),
 scenes=scenes)
s=json.dumps(ep,ensure_ascii=False,indent=1).replace('"frm"','"from"')
open('/home/claude/gemvid/episodes/gaes/episode.json','w').write(s)
print(len(scenes), round(sum(dur(x[0]) for x in SC),1))
