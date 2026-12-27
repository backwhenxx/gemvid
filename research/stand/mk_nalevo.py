# сборка episode.json «Грузовики не поворачивают налево»; времена E — концы фраз по озвучке
import json,sys
S=[];TM=[]
def sc(t0,t1,say,cont,cam,tod='day',sfx=None,**k):
    TM.append([t0,round(t1-t0,3)]); p=dict(world='nalevo',post={'bloom':.16},bannerY=130,tod=tod,cont=cont)
    if cam: p['cam']=cam
    p.update(k)
    if sfx: p['sfx']=[dict(file='kit/'+f,at=a,volume=v) for f,a,v in sfx]
    S.append(dict(type='fs',say=say,props=p))
def tg(s,t,dx,dy,at=.3,end=1): return dict(s=s,t=t,dx=dx,dy=dy,at=at,end=end)
def K(k,at): return dict(k=k,at=at)
try: E=json.load(open('research/stand/nalevo.ends.json'))
except Exception: E=[2.9,6.6,8.9,12.5,16.6,18.2,20,22,26,29.5,33,36.5,39.5,43.5,46.5,48.5,52,53.2]
B=[0]+E[:-1]; I=iter(zip(B,E)); D=[b-a for a,b in zip(B,E)]
def n(*a,**k): sc(*next(I),*a,**k)
V=7.0 # колонна, ед./с
city=dict(tr=1,ew=1)
def lin(a,v,d): return dict(h=[[0,1,a,round(a+v*d,3),v,v]])
c0=54; c1=c0+V*D[0]
n('Эти грузовики почти никогда не поворачивают налево!',False,['h0','h0'],orbit='hook',hook=dict(lines=['ИМ НЕЛЬЗЯ','*НАЛЕВО*'],y=230,end=.95),c=lin(c0,V,D[0]),cn=5,sg=1,**city)
n('И экономят тридцать восемь миллионов литров топлива в год.',True,['h0','h1'],c=lin(c1,V,D[1]),cn=7,sg=1,banner='38 000 000 литров',bannerAt=.12,bannerSize=84,sfx=[('truck',.1,.8)],**city)
n('Но погоди. Вместо одного поворота',False,['t0','t1'],dl=[0,1,.35,.95],cp=1,cn=1,big=1.5,cs=1.7,c=16,tags=[tg('1 налево','left',-60,-230,.6)])
v3=(150-16)/D[3]
n('они делают три направо. Путь же длиннее!',True,['t1','t1'],dl=1,dr=[0,1,0,.6],cp=1,cn=1,big=1.5,cs=1.7,c=dict(h=[[0,1,16,16+v3*D[3]*.93,8,v3*.9]]),tags=[tg('1 налево','left',-60,-230,0),tg('3 направо','loop',0,-190,.3)])
n('Да. Но посмотри на поворот налево. Грузовик ждёт встречных.',False,['w0','w1'],h=dict(h=[[0,.42,16,35.4,10,0],[.42,1,35.4,35.4,0,0]]),bl=1,tk=1,fu=1,sm=.7,tags=[tg('встречные','onc',-120,-330,.62)],**city)
n('Мотор работает, бак пустеет,',True,['w1','k0'],h=35.4,bl=1,tk=1,fu=[1,.35,.2,1],sm=1,camDur=.75,tags=[tg('бак','tank',220,-330,.3)],sfx=[('motor',.05,.8)],**city)
n('а сзади растёт хвост.',True,['k0','q0'],h=35.4,bl=1,tk=1,fu=.35,sm=1,qu=[0,1,.1,1],**city)
n('А направо повернул и поехал!',True,['q0','r0'],h=35.4,bl=1,tk=1,fu=.35,sm=[1,.35,0,.3],qu=1,cg=200,cn=1,c=lin(30,15,D[7]),**city)
n('На одну машину выходит чуть больше литра в день. Копейки?',False,['j0','j1'],loc=2,jar=[0,1,.05,.72],jet=K([0,1,1,0],[0,.05,.7,.76]),banner='1,2 литра в день',bannerAt=.5,bannerSize=84,sfx=[('pour',.06,.8)])
n('Умножь на сто тысяч машин и на триста дней.',False,['l0','l1'],['day','day','golden'],loc=1,banner='× 100 000 машин\n× 300 дней',bannerAt=.3,bannerSize=84)
n('Получится куб топлива с одиннадцатиэтажный дом!',False,['c0','c1'],'golden',cu=[0,1,.05,.85],cn=4,c=lin(50,V,D[10]),tags=[tg('38 млн литров','cube',-20,-330,.55),tg('11 этажей','house',60,240,.7)],**city)
n('Дальше страннее. Без ожидания водитель успевает больше.',True,['c1','p1'],['golden','day'],cu=1,tr=1,ew=1,cn=4,c=dict(h=[[0,1,round(50+V*D[10],3),round(50+V*D[10]+7.6*D[11],3),V,8]]),pa=[0,1,.4,1],camDur=.6)
n('И тысяча сто грузовиков стали не нужны!',False,['l1','l1'],loc=1,go=[0,1,.1,1],banner='−1100 машин',bannerAt=.3,bannerSize=100,sfx=[('truck',.15,.9)])
n('В Нью-Йорке левый поворот калечит людей втрое чаще правого.',False,['d0','d1'],'morning',tr=0,ew=0,dl=[0,.42,0,.3],dg=[0,1,.3,.95],h=dict(h=[[0,.45,20,35.4,8,0],[.45,1,35.4,35.4,0,0]]),bl=1,tags=[tg('налево: 3','cornerL',-40,-330,.55),tg('направо: 1','cornerR',30,-330,.88)],sfx=[('thud',.45,.8)])
n('Налево им всё же можно, но только один раз из десяти.',False,['f0','f1'],'day',loc=3,fan=[0,1,.06,1],tags=[tg('9 направо','nine',0,-240,.6),tg('1 налево','one',60,-200,.6)])
n('Так ездит доставка в Америке.',True,['f1','f1'],'day',loc=3,fan=1,fovK=[1,.93],banner='доставка UPS, США',bannerAt=.15,bannerSize=72)
n('А ты бы поехал вокруг квартала? Или ждал бы до последнего?',False,['e0','e0'],'golden',h=35.4,bl=1,sm=.8,qu=1,cg=200,cn=1,c=lin(26,11,D[16]),cp=1,dr=K([0,1,1,0],[.03,.42,.5,.62]),dl=[0,1,.55,.85],**city)
n('Подпишись. Ведь',True,['e0','e1'],['golden','day'],h=35.4,sm=0,qu=1,dl=[1,0,0,.3],**city)
ep=dict(title='Эти грузовики не поворачивают налево. Экономят 38 млн литров',music=False,whisper='medium',captionStyle='word',autoOutro=False,stillPairs=False,parts=12,tail=.4,ambience=[],
 cover=dict(lines=['Им нельзя','*налево*'],sub='и это экономит 38 млн литров',fs=dict(world='nalevo',tod='day',post={'bloom':.16},cam=['cover','cover'],tr=1,ew=1,c=56.5,cn=3,sg=1,t=3)),scenes=S)
json.dump(ep,open('episodes/nalevo/episode.json','w'),ensure_ascii=False,indent=1); json.dump(TM,open('research/stand/nalevo.times.json','w'))
print(len(S),'планов',sum(not s['props']['cont'] for s in S)-1,'склеек')
