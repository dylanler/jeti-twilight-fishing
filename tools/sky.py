"""Paint an azimuth/elevation panorama in layers, from cirrus to near cumulus."""
import numpy as np
import cv2
from PIL import Image

np.random.seed(194)
W, H = 6400, 1220
x, y = np.meshgrid(np.linspace(-2, 2, W, dtype='f'), np.linspace(.7625, 0, H, dtype='f'))
px, py = np.meshgrid(np.arange(W, dtype='f'), np.arange(H, dtype='f'))
dx, dy = x+.066, y-.083
radius = np.hypot(dx, dy)


def smooth(a, b, t):
    p = np.clip((t-a)/(b-a), 0, 1)
    return p*p*(3-2*p)


def noise(sx, sy):
    n = np.random.standard_normal((max(2, int(.7625/sy)), int(4/sx))).astype('f')
    return cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC)


def fb(sx, sy, depth=7, amp=.57):
    return sum(noise(sx*.51**k, sy*.51**k)*amp**k for k in range(depth))


def color(h):
    return np.array(list(bytes.fromhex(h)), np.float32)


def mix(a, b, c):
    return a+(b-a)*c[:, :, None]


def gradient(cols, t):
    m = color(cols[0][1])
    for (low, _), (hi, col) in zip(cols, cols[1:]):
        m = mix(m, color(col), smooth(low, hi, t))
    return m


def offset(a, u, v):
    return cv2.remap(a, px+u, py+v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


# Warm air near the sea, a cool upper atmosphere and backlit ice clouds.
veils = fb(.32, .026, 6, .59)
yc = y+noise(.35, .23)*.01+noise(.15, .04)*.003 + np.abs(dx)*.059
base = gradient([(0,'ff935d'),(.076,'ffb269'),(.147,'ff9380'),(.235,'cf7996'),
                 (.351,'605c92'),(.52,'183968'),(.76,'0b2442')], yc)
base = mix(base, color('ff9276'), smooth(-1.3, 2.9, veils)*smooth(.15,.42,y)*.30)
base = mix(base, color('ffd875'), np.exp(-dx*dx*5.-dy*dy*24.)*.88)
base += np.exp(-radius*7)[:, :, None]*color('34191b')
# Thin shafts of light between cloud banks radiate from the setting sun.
angle = np.arctan2(dy, dx)
rays = sum(np.sin(angle*i+np.random.uniform(0,6.28))*.25 for i in range(17,94,3))
base += (np.exp(-radius*4.)*smooth(.01,.13,y)*rays)[:, :, None]*color('050402')


def layer(banks, n, limit, sx, sy, light, dark, opacity=1.):
    global base
    field = np.full_like(x, -.1)
    # Combine ellipsoids at multiple scales, wind shear and ragged edges.
    warp = fb(.052,.034,6,.61)
    streak = fb(.13,.008,5)
    for xc, yc, w, h in banks:
        t, g = (x-xc)/w, (y-yc)/h
        field = np.maximum(field, np.minimum(.85-t*t-g*g, (g+.28)*2.)*min(h,w))
        for _ in range(int(8*w/h)):
            o = np.random.uniform(-.98,.98)
            ww = np.random.uniform(.18,.66)*h
            hh = ww*np.random.uniform(.55,1.25)
            top = h*(1-o*o)**.5*np.random.uniform(-.11,.97)
            field = np.maximum(field, (1-((x-xc-o*w)/ww)**2-((y-yc-top)/hh)**2)*hh*.56)
    v = fb(sx,sy,7,.59)
    field = offset(field, warp*7, streak*3+warp*5)
    a = np.maximum(field+v*n*.5, (v-limit)*n)+warp*n*.23+streak*n*.19
    a = offset(a, noise(.016,.01)*2.2, noise(.01,.008)*1.68)
    alpha = smooth(-.003,.004,a)
    # Integrate the opacity along the light direction and across the cloud top.
    # Local relief gives the darker volumes a softer, scattered fill.
    relief = (a+warp*n*.32+v*n*.19)
    scatter = 0
    relief_light = 0
    for i in (2,6,14,29,56,104,188):
        u, v1 = -dx*i*1.32, dy*i*.43+i*.43
        scatter += (1-smooth(-.003,.009,offset(a,u,v1)))/7
        relief_light += np.clip((relief-offset(relief,u,v1))/(.001+.00045*i),-1,1)/7
    intensity = np.maximum(0, .23+scatter*.84+relief_light*.21 +
                           (1-smooth(-.001,.012,a))*.18 + .04*warp +
                           np.exp(-radius*4.)*.53)
    col = gradient([(0,dark),(.32,light),(.54,'ed6c63'),(.77,'ff984d'),
                    (1.,'ffcf6e'),(1.33,'fff5ad')], intensity)
    col = mix(col,color('ffb64f'),np.exp(-(radius*4.)**2)*.56)
    col = mix(col,color('423765'),smooth(.24,.6,y)*.55)
    base = mix(base,col,alpha*opacity*smooth(.04,.105,radius)*smooth(.004,.03,y))


layer([(-.29,.032,.24,.033),(.26,.016,.2,.043),(-.75,.037,.29,.09)],
      .007,2.16,.12,.008,'f37b68','dc4561',.69)
layer([(-.65,.084,.39,.18),(-.328,.091,.157,.069),(-.21,.069,.078,.023),
       (.61,.079,.37,.18),(.373,.094,.168,.082),(.251,.061,.09,.025),
       (-1.3,.062,.43,.103),(1.26,.083,.46,.15)],
      .013,2.64,.079,.017,'bb5166','613361',.95)
layer([(-.772,.295,.326,.112),(-.53,.283,.146,.052),(.84,.32,.34,.154),
       (1.5,.29,.46,.115),(-1.56,.38,.43,.15)],
      .018,2.07,.165,.025,'88446c','352f59',.94)
base += np.random.normal(0,1.18,(H,W,1))
Image.fromarray(base.clip(0,255).astype('uint8')).save('public/senja.webp',quality=96)
