# Один мигнувший кадр в готовом видео: python3 scripts/oneframe.py v.mp4 → номер кадра, его отличие от ОБОИХ соседей, норма рядом. Строки на склейках (±1 кадр) — не брак.
import subprocess,numpy as np,sys
w,h=180,320
r=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-vf',f'scale={w}:{h}','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
a=np.frombuffer(r,np.uint8).reshape(-1,h,w,3).astype(np.int16)
res=np.zeros(len(a))
for n in range(1,len(a)-1): res[n]=np.minimum(abs(a[n]-a[n-1]),abs(a[n]-a[n+1])).max(-1).mean()
for n in range(3,len(a)-3):
    m=np.median(np.r_[res[n-3:n],res[n+1:n+4]])
    if res[n]>max(1.35*m,m+0.5): print(n,round(res[n],2),round(m,2))
