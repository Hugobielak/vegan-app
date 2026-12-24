# Usage : python3 scripts/3d/accueil/exporte.py <nom> <triangles>, puis python3 scripts/3d/accueil/range.py
# Exporte un aliment (sans visage) ou un objet en maillage compact : positions, normales, couleur, rugosité, vernis.
import sys,os,json,struct
nom=sys.argv[1]; cible=int(sys.argv[2]); ici=os.path.dirname(os.path.abspath(__file__)); modeles=os.path.dirname(ici); sys.path.insert(0,modeles)
sys.argv=['x',nom,'64','1','1']
import kit
_ball=kit.ball
def ball(loc,r,m,parent=None,scale=(1,1,1),lump=0,freq=2.2,sub=5): return _ball(loc,r,m,parent,scale,lump,freq,1 if r<.13 else min(sub,3))
kit.ball=ball
params={}; _mat=kit.mat
def mat(col,rough=.62,bump=.12,scale=60,sss=.12,coat=0,col2=None,metal=0,emit=0,mix=6):
    m=_mat(col,rough,bump,scale,sss,coat,col2,metal,emit,mix); params[m.name]=(col,rough,coat,col2,metal,mix); return m
kit.mat=mat
src=open(f'{modeles}/aliment.py').read(); src=src[:src.index('# cadrage automatique')]
obj=open(f'{ici}/objets.py').read()+'\n'+open(f'{ici}/plats.py').read()
exec(compile(src+('' if f"if name=='{nom}'" in src else '\n'+obj),'a','exec'))
import numpy as np,bmesh
from mathutils import noise,Vector
for o in s.objects:
    for md in o.modifiers:
        if md.type=='SUBSURF': md.levels=md.render_levels=1
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); V=[];Nn=[];C=[];I=[];M=[]
tot=0; parts=[]
for o in list(s.objects):
    if o.type not in('MESH','CURVE','FONT') or o.hide_render: continue
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); 
    if o.matrix_world.determinant()<0: me.flip_normals()
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0008); bm.to_mesh(me); bm.free(); mt=[x.name for x in o.data.materials if x][:1]; me.calc_loop_triangles(); n=len(me.loop_triangles); tot+=n; parts.append((me,params.get(mt[0] if mt else '',('#ffffff',.5,0,None,0,6)),n))
f=min(1,cible/tot)
def lin(h): return np.array(kit.srgb(h)[:3])
taille=lambda me:max(max(x.co[i] for x in me.vertices)-min(x.co[i] for x in me.vertices) for i in range(3)) if len(me.vertices) else 0
gros=max(1,sum(taille(m)>1.1 for m,_,_ in parts))
base=0
for me,p,n in parts:
    q=bpy.data.objects.new('d',me); s.collection.objects.link(q)
    if f<1 and n>60: md=q.modifiers.new('d','DECIMATE'); r_=max(max(x.co[i] for x in me.vertices)-min(x.co[i] for x in me.vertices) for i in range(3)); md.ratio=min(1,max(f,(max(150,min(1100,2600/gros)) if r_>1.1 else 24)/n))
    dg=bpy.context.evaluated_depsgraph_get(); m2=bpy.data.meshes.new_from_object(q.evaluated_get(dg)); 
    for x in m2.polygons: x.use_smooth=True
    lisse=nom not in('carton','boite','sac','sceau') 
    bm=bmesh.new(); bm.from_mesh(m2); bmesh.ops.triangulate(bm,faces=bm.faces); bmesh.ops.split_edges(bm,edges=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>1.0]); bm.to_mesh(m2); bm.free()
    v=np.array([x.co[:] for x in m2.vertices]); nn=np.array([x.normal[:] for x in m2.vertices]); tri=np.array([t.vertices[:] for t in m2.loop_triangles]).reshape(-1,3) if m2.calc_loop_triangles() is None else None
    if len(v)==0: continue
    a=lin(p[0]); c=np.tile(a,(len(v),1))
    if p[3]:
        b=lin(p[3]); k=np.array([noise.noise(Vector(x)*p[5]*.6)*.5+.5 for x in v]); k=np.clip((k-.38)/.24,0,1)[:,None]; c=a*(1-k)+b*k
    V.append(v);Nn.append(nn);C.append(c);M.append(np.tile([p[1],p[2]],(len(v),1)));I.append(tri+base);base+=len(v)
V=np.concatenate(V);Nn=np.concatenate(Nn);C=np.concatenate(C);M=np.concatenate(M);I=np.concatenate(I)
# Ombre des creux, calculée une fois pour toutes : des rayons partent de chaque point et comptent ce qui les arrête.
from mathutils.bvhtree import BVHTree
arbre=BVHTree.FromPolygons(V.tolist(),I.tolist()); g=np.random.default_rng(3); nr=40; ray_=float(np.abs(V-V.mean(0)).max())*.55; dirs=g.normal(size=(nr,3)); dirs/=np.linalg.norm(dirs,axis=1)[:,None]
cache={}; ao=np.ones(len(V))
for i in range(len(V)):
    cle=(tuple(np.round(V[i],4)),tuple(np.round(Nn[i],1)))
    if cle in cache: ao[i]=cache[cle]; continue
    nx=Nn[i]; d=dirs+nx*1.05; d/=np.linalg.norm(d,axis=1)[:,None]; o=Vector(V[i]+nx*ray_*.012); t=0
    for k_ in range(nr):
        h=arbre.ray_cast(o,Vector(d[k_]),ray_)
        if h[0] is not None: t+=1-(h[3]/ray_)**.7*.8
    ao[i]=cache[cle]=1-t/nr
force=1.0; ao=np.clip(ao,0,1)**force; ao=.46+.54*ao
# Les creux gardent leur couleur : ils foncent en se réchauffant, sans virer au gris.
C=C*np.stack([ao**.9,ao**1.02,ao**1.08],1)
# occlusion douce : assombrit les creux, vers le bas et l'intérieur
lo,hi=V.min(0),V.max(0); ce=(lo+hi)/2; V=V-(ce if nom not in OBJ_FIXES else 0) if 'OBJ_FIXES' in globals() else V-ce
V=V[:,[0,2,1]]*[1,1,-1]; Nn=Nn[:,[0,2,1]]*[1,1,-1]
if 'OBJ_FIXES' not in globals(): r=np.linalg.norm(V,axis=1).max(); V=V/r
k=np.abs(V).max(); P=np.round(V/k*32767).astype('<i2'); Q=np.round(Nn*127).astype('i1')
col=np.where(C<=.0031308,C*12.92,1.055*np.clip(C,0,1)**(1/2.4)-.055)
K=np.concatenate([np.round(np.clip(col,0,1)*255),np.round(M[:,:1]*255)],1).astype('u1'); W=np.concatenate([Q,np.round(M[:,1:]*127).astype('i1')],1)
out=ici+f'/out/{nom}.bin'; os.makedirs(os.path.dirname(out),exist_ok=True)
open(out,'wb').write(struct.pack('<IIf',len(P),len(I)*3,k)+np.concatenate([P,np.zeros((len(P),1),'<i2')],1).astype('<i2').tobytes()+W.tobytes()+K.tobytes()+I.astype('<u2').tobytes())
print('OK',nom,'triangles',tot,'->',len(I),'sommets',len(P))
