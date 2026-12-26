import numpy as np, wave
SR=44100; rg=np.random.default_rng(7)
def bp(n,lo,hi,seed=0):
    f=np.fft.rfftfreq(n,1/SR); x=np.fft.rfft(np.random.default_rng(seed).standard_normal(n)); x*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); y=np.fft.irfft(x,n); return y/np.abs(y).max()
def env(n,a,r): t=np.arange(n)/SR; T=n/SR; return np.clip(t/a,0,1)**.7*np.clip((T-t)/r,0,1)**1.3
def save(name,y,pk=.7):
    y=y/np.abs(y).max()*pk; w=wave.open(f'public/sfx/{name}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype('<i2').tobytes()); w.close()
def N(s): return int(s*SR)
n=N(4.5); y=bp(n,700,5200,1)*.6
for i in range(260): k=rg.integers(0,n-900); m=900; y[k:k+m]+=rg.uniform(.15,.5)*np.sin(2*np.pi*rg.uniform(900,2600)*np.arange(m)/SR)*np.exp(-np.arange(m)/140)
save('kaktus_rain',y*env(n,.25,.9),.5)
n=N(3.2); t=np.arange(n)/SR; save('kaktus_thunder',bp(n,30,220,2)*(np.exp(-t*1.3)+.6*np.exp(-((t-.7)/.3)**2))*env(n,.04,1))
n=N(1.8); t=np.arange(n)/SR; y=np.zeros(n)
for k in range(9): c=.12+k*.17; y+=bp(n,500+k*90,1500+k*160,10+k)*np.exp(-((t-c)/.055)**2)
save('kaktus_accord',y*env(n,.05,.3),.55)
n=N(2.2); t=np.arange(n)/SR; f=95+60*t/2.2+12*np.sin(2*np.pi*3*t); ph=np.cumsum(f)/SR; y=(np.mod(ph,1)<.12).astype(float); Y=np.fft.rfft(y-y.mean()); fr=np.fft.rfftfreq(n,1/SR); Y*=np.exp(-((fr-620)/420)**2); save('kaktus_creak',np.fft.irfft(Y,n)*env(n,.15,.6),.5)
n=N(.38); t=np.arange(n)/SR; y=sum(bp(n,900,4200,30+i)*np.exp(-np.clip(t-d,0,9)*38)*(t>d) for i,d in enumerate([0,.07,.13])); save('kaktus_crunch',y*env(n,.004,.1),.65)
n=N(1.5); t=np.arange(n)/SR; y=np.zeros(n)
for i in range(38): k=N(.03+i*.034); m=N(.05); y[k:k+m]+=np.sin(2*np.pi*(1500+i*45)*np.arange(m)/SR)*np.exp(-np.arange(m)/260)*.5
save('kaktus_prick',y*env(n,.02,.2),.4)
n=N(3.2); t=np.arange(n)/SR; y=np.zeros(n)
for f0,r,p in[(4100,3.1,0),(4550,2.6,1.3)]: y+=np.sin(2*np.pi*f0*t)*np.clip(np.sin(2*np.pi*r*t+p),0,1)**2*(.6+.4*np.sin(2*np.pi*34*t))
save('kaktus_night',y*env(n,.3,.8)+.15*bp(n,150,500,5)*env(n,.3,.8),.28)
n=N(2.2); t=np.arange(n)/SR; f=130*2**(t/2.2*1.0); save('kaktus_grow',(np.sin(2*np.pi*np.cumsum(f)/SR)+.4*np.sin(4*np.pi*np.cumsum(f)/SR)+.25*bp(n,300,1200,6))*env(n,.4,.7),.4)
