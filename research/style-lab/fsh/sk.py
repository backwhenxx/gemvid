import json,math
TH={'S':[19.5,46],'M':[19,-83]}
def orb(c,r,h,a): a=math.radians(a); return {"pos":[c[0]+r*math.sin(a),c[1]+h,c[2]+r*math.cos(a)],"look":c,"fov":42}
base=dict(tS=-20,tG=-36,tM=7,tV=-68,clk=30,mS=0,mG=0,mM=0,mV=0,front=0,arch=0,windM=0,windS=0,frost=0,carZ=90)
def s(cam,q={},tod='day',p=1,pc=None):
    d={"cam":cam,"p":p,"tod":[tod],"q":{**base,**q},"t":3.0}
    if pc: d["pc"]=pc
    return d
L=[s(["_"],pc=orb([19.5,6,46],19,1.5,-70)), s(["hookEnd"],{"tS":7,"mS":0.6}), s(["clk0"],{}), s(["wideA"],{"tS":7,"mS":0.6},'morning'),
 s(["v5a"],{},'morning'), s(["v5c"],{"tV":38,"mV":1}), s(["m4a"],{"front":1,"tM":-49},'dusk'), s(["m3b"],{"tM":9,"mM":0.4,"arch":1}),
 s(["midStart"],{"windM":1,"mM":0.6,"arch":1,"tM":9}), s(["g2a"],{}), s(["s1a"],{}), s(["s1c"],{"tS":7,"windS":1,"mS":0.5,"clk":32}),
 s(["s1e"],{"carZ":54,"frost":1,"tS":-20,"mS":0.5,"clk":147}), s(["vs"],{"mS":0.5,"mV":0}), s(["finStart"],{})]
json.dump(L,open('sk.json','w'))
