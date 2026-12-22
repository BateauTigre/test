import subprocess,json,sys
P='/tmp/v/p/';T='/home/user/port/test6/video/';F=.6
# fichier, début, durée visible, étape, centre x (téléphone), recadrage spécial
C=[(P+'6263477.mp4',.9,2.6,'Fondre',None),('/tmp/v/mix_2861.mp4',1.0,3.4,None,.42),
   (P+'6263486.mp4',2,3.0,'Limer',.52),(P+'6263480.mp4',5.4,2.4,None,.42),
   (P+'6262756.mp4',.3,3.4,'Percer',.52),(P+'6262754.mp4',11.6,5.0,'Sertir',.55),
   (P+'6263491.mp4',4.2,5.4,'Polir',.5)]
def run(m):
    W,H=(720,1280) if m else (1920,1080);L=C+[(C[0][0],C[0][1],F,None,C[0][4])]
    a=['ffmpeg','-v','error','-y'];f=[]
    for i,(s,d,l,_,cx) in enumerate(L):
        a+=['-ss',str(d),'-t',str(l+(F if i<len(C) else .2)),'-i',s]
        if '6263477' in s: c=f'crop=1440:2560' if m else 'crop=1440:810:0:1540'
        elif m: c=f'crop=ih*9/16:ih:(iw-ih*9/16)*{cx}:0'
        else: c='null'
        g='eq=contrast=1.02:saturation=1.0' if 'mix' in s else 'eq=contrast=1.08:brightness=.03:saturation=1.12:gamma=1.12,colorbalance=rm=.03:bm=-.03'
        f.append(f'[{i}:v]{c},scale={W}:{H}:flags=lanczos,fps=25,setsar=1,format=yuv420p,{g},settb=1/25[v{i}]')
    t=0;p='v0';debut=[]
    for i in range(1,len(L)):
        t+=L[i-1][2];debut.append(t);f.append(f'[{p}][v{i}]xfade=transition=fade:duration={F}:offset={t:.2f}[x{i}]');p=f'x{i}'
    f.append(f'[{p}]trim={F}:{t+F:.2f},setpts=PTS-STARTPTS[o]')
    o=T+('film-m' if m else 'film')
    a+=['-filter_complex',';'.join(f),'-map','[o]','-an','-c:v','libx264','-preset','medium','-crf','24' if m else '24','-pix_fmt','yuv420p','-g','25','-movflags','+faststart',o+'.mp4']
    subprocess.run(a,check=True)
    subprocess.run(['ffmpeg','-v','error','-y','-ss','0','-i',o+'.mp4','-frames:v','1','-q:v','3',T+('affiche-m' if m else 'affiche')+'.jpg'],check=True)
    e=[];t=0
    for s,d,l,n,_ in C:
        if n:e.append((n,round(max(0,t-F/2),2)))
        t+=l
    print(e,t)
run(sys.argv[1]=='m')
