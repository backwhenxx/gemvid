import json,math,sys,re
# python3 ep2shots.py episode.json out.json 0,0.5,1 world.ts
ep=json.load(open(sys.argv[1])); ps=[float(x) for x in sys.argv[3].split(',')]
src=open(sys.argv[4]).read()
m=re.search(r'export const ORBITS = \{(.*?)\n\};',src,re.S); OR={}
for name,body in re.findall(r'(\w+): \{(.*?)\},?\n',m.group(1)+'\n'):
    d={}
    for k,v in re.findall(r'(\w+): (\[[^\]]*\]|[-\d.]+)',body): d[k]=json.loads(v)
    OR[name]=d
ease=lambda x:x*x*(3-2*x); cl=lambda x:max(0,min(1,x))
whip=lambda x:4*x**3 if x<0.5 else 1-(-2*x+2)**3/2
RES=set('orbit hook fovK camDur bannerAt bannerEnd bannerY bannerSize cont cam tags banner world tod post sounds'.split())
def orb(o,p):
    k=whip(cl(p)); L=lambda v:v[0]+(v[1]-v[0])*k if isinstance(v,list) else v
    a=math.radians(L(o['a'])); r=L(o['r']); h=L(o['h']); c=o['c']
    return {"pos":[c[0]+r*math.sin(a),c[1]+h,c[2]+r*math.cos(a)],"look":c,"fov":o.get('fov',40)}
def rng(v,p):
    if isinstance(v,list):
        f=cl((p-v[2])/max(1e-6,v[3]-v[2])) if len(v)>2 else p; return v[0]+(v[1]-v[0])*ease(f)
    return v
out=[]
for si,s in enumerate(ep['scenes']):
    P=s['props']
    for p in ps:
        q={k:rng(v,p) for k,v in P.items() if k not in RES and (isinstance(v,(int,float)) or (isinstance(v,list) and all(isinstance(x,(int,float)) for x in v)))}
        d={"q":q,"tod":[P['tod']],"k":0,"t":si*4+p*3}
        if 'orbit' in P: d.update(cam=['_'],pc=orb(OR[P['orbit']],p),p=0)
        else: d.update(cam=P['cam'],p=cl(p/P.get('camDur',1)))
        out.append(d)
json.dump(out,open(sys.argv[2],'w')); print(len(out))
