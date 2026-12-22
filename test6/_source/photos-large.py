import cv2,numpy as np,sys
import photos as ph
def large(i,nom,W2,H2,fx,fy,larg):
    im=cv2.imread(f'/tmp/s/o/{i}.jpg'); H,W=im.shape[:2]; z=np.load(f'/tmp/s/c/{i}.npz'); m,b=z['m'],z['b']; q=2400/max(H,W)
    F=np.zeros((round(H*q)+4,round(W*q)+4),np.uint8); F[b[1]:b[1]+m.shape[0],b[0]:b[0]+m.shape[1]]=m; F=cv2.resize(F[:round(H*q),:round(W*q)],(W,H))
    ys,xs=np.where(F>100); bw=xs.max()-xs.min(); s=W2*larg/bw; cx=(xs.min()+xs.max())/2; cy=(ys.min()+ys.max())/2
    A=np.float32([[s,0,W2*fx-cx*s],[0,s,H2*fy-cy*s]]); print(nom,s)
    src=im if s>.6 else cv2.GaussianBlur(im,(0,0),.6)
    o=cv2.warpAffine(src,A,(W2,H2),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); M=cv2.warpAffine(F,A,(W2,H2)); M=cv2.GaussianBlur(cv2.dilate(M,np.ones((9,9),np.uint8)),(0,0),7).astype(np.float32)/255
    V=cv2.warpAffine(np.full((H,W),255,np.uint8),A,(W2,H2),flags=cv2.INTER_NEAREST); V=cv2.resize(V,(W2//8,H2//8),interpolation=cv2.INTER_AREA); V=cv2.GaussianBlur(V,(0,0),22).astype(np.float32)/127.5-1; V=cv2.resize(np.clip(V,0,1),(W2,H2))
    g=cv2.cvtColor(o,cv2.COLOR_BGR2GRAY); med=float(np.median(g[(M<.05)&(V>.9)])); v=np.clip(ph.sans_poussiere(g)-med*.8,0,None)*.85
    t=np.stack([v*.9+12,v*.98+13,v*1.04+14],-1); yy,xx=np.mgrid[0:H2,0:W2].astype(np.float32); r=np.sqrt(((xx/W2-fx)/(larg*1.15))**2+((yy/H2-fy)/.55)**2); k=np.clip((r-.6)/.45,0,1); k=k*k*(3-2*k); V=V*V*(3-2*V); bord=np.clip(np.minimum(np.minimum(xx,W2-xx)/W2,np.minimum(yy,H2-yy)/H2)/.12,0,1); k=(1-(1-k)*V*bord)*(1-M); k=k[...,None]
    t=t*(1-k)+np.array([12,13,14],np.float32)*k; d=o.astype(np.float32); d+=(np.clip(d-med*.35,0,255)-d)*.4; a=M[...,None]
    cv2.imwrite(f'/tmp/c/out/{nom}.webp',np.clip(d*a+t*(1-a),0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
large('20241105_112042','une',2600,1460,.66,.5,.42)
large('20241105_112042','une-m',1400,2000,.5,.42,.56)
large('20220805_160818','mesure',1600,1800,.5,.5,.68)
