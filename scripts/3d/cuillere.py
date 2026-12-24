from kit import *
import numpy as np
from PIL import Image
# La cuillère en bois du mélangeur et de la marmite, entière et de face : l'app la plonge dans le bouillon. usage : cuillere.py [samples]
S=int(sys.argv[1]) if len(sys.argv)>1 else 60
s=reset(420,1500,S); s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.look='None'; world('#FFFAF2',.55)
def wood():
    m=mat('#D7A56C',.5,.1,40,.12,coat=.22,col2='#B97F48',mix=3.2); t=m.node_tree; tc=next(n for n in t.nodes if n.type=='TEX_COORD')
    # Le fil du bois : bruit étiré dans la longueur.
    mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(3.2,3.2,.16); t.links.new(tc.outputs['Object'],mp.inputs['Vector'])
    for n in t.nodes:
        if n.type=='TEX_NOISE': t.links.new(mp.outputs['Vector'],n.inputs['Vector']); n.inputs['Detail'].default_value=6
    return m
def ss(a,b,x): k=min(1,max(0,(x-a)/(b-a))); return k*k*(3-2*k)
ZB,HB,WB=-3.05,.98,.66; v=[]; f=[]; N,K=260,72
for i in range(N+1):
    z=-4.03+7.63*i/N
    q=(z-ZB)/HB; bowl=WB*math.sqrt(max(0,1-abs(q)**2.15)) if abs(q)<1 else 0
    h=.17+.075*ss(.3,3.0,z); h*=math.sqrt(max(0,1-max(0,(z-3.35)/.25)**2)) if z>3.35 else 1
    neck=ss(-2.75,-1.9,z); w=max(bowl,h*neck) if z>ZB else bowl
    if -2.4<z<-1.7: w=max(w,h+.16*(1-ss(-2.4,-1.7,z)))
    d=(.30*math.sqrt(max(0,1-abs(q)**2.4)) if abs(q)<1 else 0)*(1-neck)+h*.8*neck
    for j in range(K):
        a=2*math.pi*j/K; x=w*math.cos(a); y=d*math.sin(a)
        if math.sin(a)<0:
            r2=(x/(WB*.8))**2+(q/.82)**2; y+=.42*max(0,1-r2)**.62*(1-ss(-2.4,-2.1,z))
        v.append((x,y,z))
for i in range(N):
    for j in range(K): k=(j+1)%K; f.append((i*K+j,i*K+k,(i+1)*K+k,(i+1)*K+j))
f+= [tuple(range(K-1,-1,-1)),tuple(N*K+j for j in range(K))]
me=bpy.data.meshes.new('c'); me.from_pydata(v,[],f); me.update(); e=empty((0,0,.2),(math.radians(8),0,math.radians(10))); link(bpy.data.objects.new('c',me),wood(),e)
sun((.8,-.55,-.4),3.2,'#FFF0DC',7); area((-5,-7,6),(0,0,0),4,300,'#FFFFFF'); area((5,-3,2),(0,0,0),3,140,'#FFE6C9'); area((2,6,4),(0,0,.2),3,300,'#FFFFFF')
camera((0,-24,4.5),(0,0,0),108); render('/tmp/b3d/out/cuillere.png')
c=Image.open('/tmp/b3d/out/cuillere.png').convert('RGBA'); c=c.crop(c.getchannel('A').getbbox()); print('RATIO',c.width,c.height); c.save('/home/user/vegan-app/assets/images/melange/cuillere.webp',quality=90,method=6)
