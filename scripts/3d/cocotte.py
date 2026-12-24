"""Cocotte ouverte en trois couches : vide, avec soupe, et bord avant (masque) pour que les aliments tombent dedans.
Usage : python cocotte.py <taille> <échantillons> <dossier>"""
from kit import *
from PIL import Image, ImageChops, ImageEnhance
W,S,OUT=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
def scene(front=False,soup=False):
    s=reset(W,int(W*.72),S); world('#FFF6EA',.75)
    c=mat('#B7A6E3',.28,.0,20,.08,coat=.8); inner=mat('#F6ECDD',.35,0,sss=.1,coat=.5)
    o=lathe([(0,0),(1.12,0),(1.28,.12),(1.34,1.02),(1.4,1.12),(1.36,1.19),(1.27,1.17)],c)
    i=lathe([(1.27,1.17),(1.22,1.05),(1.17,.2),(1.0,.1),(0,.1)],inner)
    if front:
        for q in (o,i):
            q.modifiers.clear(); me=q.data
            import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.delete(b,geom=[f for f in b.faces if f.calc_center_median().y>0],context='FACES'); b.to_mesh(me); b.free()
            md=q.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=2
    else:
        for sx in(-1,1): tube([(sx*1.24,-.4,.86),(sx*1.62,-.38,.9),(sx*1.76,0,.92),(sx*1.62,.38,.9),(sx*1.24,.4,.86)],.11,c)
    if soup:
        lathe([(0,.82),(.6,.83),(1.2,.82)],mat('#EFA765',.22,.25,3,.3,coat=.6,col2='#E98F4E',mix=2.4))
        g=mat('#6FAE4B',.5,.1,40,.25)
        for a,r in((.5,.7),(2.2,.85),(3.9,.6),(5.2,.9)): leaf(g,None,(r*math.cos(a),r*math.sin(a),.87),(.05,0,a),.2,.06,.1)
    if not front:
        bpy.ops.mesh.primitive_plane_add(size=40); bpy.context.object.is_shadow_catcher=True
    el,az=math.radians(46),math.radians(-48); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
    sun((0,0,0),3.4,'#FFF0D6',9).rotation_euler=d.to_track_quat('Z','Y').to_euler()
    area((-5,-7,7),(0,0,1),5,380); area((5,-2,4),(0,0,1),3,130,'#FFE6C9'); area((2,6,5),(0,0,1.2),3,220)
    camera((0,-11,4.9),(.06,0,.62),94)
def save(im,n):
    a=im.getchannel('A'); im=ImageEnhance.Color(im.convert('RGB')).enhance(1.4); im.putalpha(a); im.save(f'{OUT}/{n}.webp',quality=88,method=6)
ims={}
for n,k in(('vide',{}),('soupe',dict(soup=True)),('avant',dict(front=True))):
    scene(**k); render(f'{OUT}/{n}.png'); ims[n]=Image.open(f'{OUT}/{n}.png').convert('RGBA')
f=ims['vide'].copy(); f.putalpha(ImageChops.darker(f.getchannel('A'),ims['avant'].getchannel('A')))
# L'ombre s'éteint avant le bord de l'image, puis on recadre : la cocotte est centrée.
import numpy as np
for n in ('vide','soupe'):
    a=np.asarray(ims[n]).astype(float); H,L=a.shape[:2]; y,x=np.mgrid[0:H,0:L]
    e=lambda d,k: np.clip(d/(k*L),0,1)
    fade=e(x,.14)*e(L*.983-1-x,.12)*e(L*.633-1-y,.09); fade=fade*fade*(3-2*fade)
    dark=a[...,3]<235; a[...,3]=np.where(dark,a[...,3]*fade,a[...,3]); ims[n]=Image.fromarray(a.astype('uint8'))
crop=lambda im: im.crop((0,int(L*.122),int(L*.983),int(L*.633)))
for n in ('vide','soupe'): save(crop(ims[n]),'cocotte-'+n)
save(crop(f),'cocotte-avant')
