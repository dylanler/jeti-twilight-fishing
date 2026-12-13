# Seamless wave slope texture and timber grain for the jetty.
import numpy as np,cv2
from PIL import Image
np.random.seed(33)
def noise(x,y):
    a=np.random.randn(y,x).astype('f')
    return cv2.remap(a,X*x,Y*y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)
def grid(w,h):
    return np.meshgrid(np.arange(w,dtype='f')/w,np.arange(h,dtype='f')/h)
X,Y=grid(512,512)
h=noise(8,14)+noise(14,28)*.6+noise(24,49)*.28+noise(48,79)*.105+noise(100,148)*.037
a=np.concatenate([((np.roll(h,1,i)-np.roll(h,-1,i))*f+128)[:,:,None] for i,f in [(0,98),(1,179)]]+[ (h*42+128)[:,:,None]],2)
Image.fromarray(a.clip(0,255).astype('uint8')).save('public/waves.png')
X,Y=grid(2048,512)
m=noise(7,72)*.062+noise(5,15)*.038
for _ in range(17):
    x,y=np.random.uniform(.03,.97,2)
    width=np.random.uniform(.5,1.3)
    r=np.sqrt(((X-x)*86)**2+((Y-y)*36)**2)/width
    m-=np.exp(-r*r)*.65+np.exp(-r*r*.42)*np.cos(19*r)*.09
    Y+=((Y-y)*np.exp(-r*r*.37))*.63
Y+=noise(5,6)*.007+noise(14,9)*.002
m+=noise(4,156)*.044+noise(14,321)*.083+noise(24,512)*.087+noise(345,366)*.045
m+=np.random.randn(*Y.shape)*.032
m-=np.maximum(0,noise(13,202)-1.34)*.52
m+=np.maximum(0,noise(53,509)-.74)*.27
g=np.clip(m+.63,0,1)
im=np.stack((.12+.86*g,.04+.85*g**1.3,.028+.76*g**1.5),axis=-1)
Image.fromarray((im*255).astype('uint8')).save('public/timber.webp',quality=92)
