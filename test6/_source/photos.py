import cv2,numpy as np,re,sys,os
from multiprocessing import Pool
cv2.setNumThreads(1)
src=open('/home/user/port/test6/_source/build.py').read()
ids=sorted(set(re.findall(r"20\d{6}_\d{6}",src))-{'20250403_193814','20220224_094812'})
col=set(m for c,a,b in re.findall(r"'(colliers|boucles)',\d,'([^']*)','([^']*)'",src) for m in (a,b) if m)
def sans_poussiere(g):
    # efface les grains de poussière clairs du fond
    f=cv2.medianBlur(g,21).astype(np.float32); x=g.astype(np.float32); return np.where(x-f>7,f,x)
def neutre(im,M,V):
    # fond : gris chaud presque noir, identique d'une photo à l'autre ; le bijou n'est pas touché
    g=sans_poussiere(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY))
    med=float(np.median(g[M<.05])) if (M<.05).any() else 20
    v=np.clip(g-med*.8,0,None)*.85
    t=np.stack([v*.9+12,v*.98+13,v*1.04+14],-1)
    d=im.astype(np.float32); d=d+ (np.clip(d-med*.35,0,255)-d)*0.4
    h,w=g.shape; yy,xx=np.mgrid[0:h,0:w].astype(np.float32); r=np.sqrt(((xx/w-.5)/.5)**2+((yy/h-.52)/.5)**2)
    k=np.clip((r-.5)/.48,0,1); k=k*k*(3-2*k); V=V*V*(3-2*V); k=1-(1-k)*V; k=(k*(1-M))[...,None]
    base=np.array([12,13,14],np.float32); t=t*(1-k)+base*k
    a=M[...,None]; return np.clip(d*a+t*(1-a),0,255).astype(np.uint8)
def go(i):
    p='/tmp/s/o/'+[f for f in os.listdir('/tmp/s/o') if i in f][0]
    im=cv2.imread(p); z=np.load(f'/tmp/s/c/{i}.npz'); m=z['m']; b=z['b']; H,W=im.shape[:2]
    q=2400/max(H,W); F=np.zeros((round(H*q)+4,round(W*q)+4),np.uint8); y0,x0=int(b[1]),int(b[0]); 
    F[y0:y0+m.shape[0],x0:x0+m.shape[1]]=m; F=cv2.resize(F[:round(H*q),:round(W*q)],(W,H))
    ys,xs=np.where(F>100); bx=(xs.min(),ys.min(),xs.max(),ys.max()); bw,bh=bx[2]-bx[0],bx[3]-bx[1]
    cx=(bx[0]+bx[2])/2; cy=(bx[1]+bx[3])/2
    w=max(bw/(.74 if i in('20220409_183804','20250725_122106') else .6),bh/.52*.8)
    if i in col: w=min(max(bw/.75,bh/.8*.8),W,H*.8)
    h=w*1.25; x=cx-w/2; y=cy-h*.5
    if i in col: x=min(max(x,0),W-w); y=min(max(y,0),H-h)
    s=1200/w; A=np.float32([[s,0,-x*s],[0,s,-y*s]])
    fl=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC
    if s<.6: # réduction propre
        q=s/.8; im=cv2.resize(im,None,fx=q,fy=q,interpolation=cv2.INTER_AREA);F=cv2.resize(F,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_AREA);A[0,0]=A[1,1]=s/q
    o=cv2.warpAffine(im,A,(1200,1500),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    M=cv2.warpAffine(F,A,(1200,1500)); 
    M=cv2.GaussianBlur(cv2.dilate(M,np.ones((7,7),np.uint8)),(0,0),5).astype(np.float32)/255
    V=cv2.warpAffine(np.full(im.shape[:2],255,np.uint8),A,(1200,1500),flags=cv2.INTER_NEAREST); V=cv2.copyMakeBorder(V,1,1,1,1,cv2.BORDER_REPLICATE)[1:-1,1:-1]
    V=cv2.resize(V,(300,375),interpolation=cv2.INTER_AREA); V=np.clip(cv2.GaussianBlur(V,(0,0),34).astype(np.float32)/127.5-1,0,1); V=cv2.resize(V,(1200,1500))
    o=neutre(o,M,V); cv2.imwrite(f'/tmp/c/out/{i}.png',o); 
    cv2.imwrite(f'/tmp/c/out/{i}.webp',cv2.resize(o,(960,1200),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84]); return i,round(s,2)
if __name__=='__main__':
    with Pool(3) as P: print(P.map(go,ids,chunksize=2))
    T=[cv2.resize(cv2.imread(f'/tmp/c/out/{i}.webp'),(200,250),interpolation=cv2.INTER_AREA) for i in ids]
    for k,i in enumerate(ids): cv2.putText(T[k],i,(3,12),0,.4,(0,0,255))
    while len(T)%10:T.append(T[0]*0)
    cv2.imwrite('/tmp/c/ph.png',np.vstack([np.hstack(T[r:r+10]) for r in range(0,len(T),10)]))
