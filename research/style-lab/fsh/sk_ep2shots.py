import json,math,sys,re
ep=json.load(open(sys.argv[1])); ps=[float(x) for x in sys.argv[3].split(',')]
src=open('/home/claude/gemvid/src/scenes/fs/worlds/skachki.ts').read()
TH={'S':[19.5,78],'G':[-26,-15],'M':[44,-81],'V':[-19,-165]}; ZM=[30,-95]
OR={'hook':dict(c=[19.5,6,78],r=[21,15],h=[7,4],a=[-55,30],fov=42),'mid':dict(c=[44,6,-81],r=[22,16],h=[6,3],a=[-45,15],fov=44),'fin':dict(c=[19.5,6,78],r=[15,21],h=[4,7],a=[30,-55],fov=42)}
ease=lambda x:x*x*(3-2*x); cl=lambda x:max(0,min(1,x))
whip=lambda x:4*x**3 if x<0.5 else 1-(-2*x+2)**3/2
def orb(o,p):
    k=whip(cl(p)); L=lambda v:v[0]+(v[1]-v[0])*k
    a=math.radians(L(o['a'])); r=L(o['r']); h=L(o['h']); c=o['c']
    return {"pos":[c[0]+r*math.sin(a),c[1]+h,c[2]+r*math.cos(a)],"look":c,"fov":o['fov']}
def rng(v,p):
    if isinstance(v,list): 
        f=cl((p-v[2])/max(1e-6,v[3]-v[2])) if len(v)>2 else p; return v[0]+(v[1]-v[0])*ease(f)
    if isinstance(v,dict):
        k,at=v['k'],v['at']; 
        if p<=at[0]: return k[0]
        if p>=at[-1]: return k[-1]
        i=0
        while i<len(k)-2 and p>at[i+1]: i+=1
        return k[i]+(k[i+1]-k[i])*ease(cl((p-at[i])/(at[i+1]-at[i])))
    return v
out=[];t=0
for si,s in enumerate(ep['scenes']):
    P=s['props']
    for p in ps:
        q={k:rng(v,p) for k,v in P.items() if k in 'tS tG tM tV clk mS mG mM mV front arch windM windS frost carZ'.split()}
        tod=P['tod'] if isinstance(P['tod'],list) else [P['tod']]
        n=len(tod)
        if n==1: td=[tod[0]];tp=0
        else:
            seg=min(n-2,int(p*(n-1))); td=[tod[seg],tod[seg+1]]; tp=p*(n-1)-seg
        d={"q":q,"tod":td,"k":ease(cl(tp)),"t":si*4+p*3}
        if 'orbit' in P: d.update(cam=['_'],pc=orb(OR[P['orbit']],p),p=0)
        else: d.update(cam=P['cam'],p=cl(p/P.get('camDur',1)))
        out.append(d)
json.dump(out,open(sys.argv[2],'w'))
print(len(out))
