# Le bocal (reflets, avant et arrière) et la pièce qui tourne. python3 bocal.py avant|arriere|piece0..7 W S
import os, sys; ici=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,ici+'/..')
from kit import *
name,W,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
s=reset(W,W,S); piece=name.startswith('piece')
def lampe(loc,to,sx,sy,e,c='#FFFFFF'):
    bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object; o.scale=(sx,sy,1); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('Z','Y').to_euler()
    m=bpy.data.materials.new('l'); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); em=n.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=srgb(c); em.inputs[1].default_value=e; ou=n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(em.outputs[0],ou.inputs[0]); o.data.materials.append(m); o.visible_camera=False
if piece:
    a=int(name[5:])*math.pi/8
    world('#FFCF70',.95); s.view_settings.view_transform='Standard'; s.view_settings.look='None'
    g=mat('#FFC53D',.3,0,30,0,metal=.8,coat=.4); h=mat('#E89A12',.3,0,30,0,metal=.7)
    e=empty((0,0,0),(0,0,0)); e.rotation_euler=(math.pi/2+a,0,0)
    lathe([(0,-.05),(.76,-.05),(.8,-.11),(.95,-.115),(1,-.07),(1,.07),(.95,.115),(.8,.11),(.76,.05),(0,.05)],g,e,seg=128)
    for k in(0,1):
        bpy.ops.object.text_add(); t=bpy.context.object; t.data.body='€'; t.data.align_x='CENTER'; t.data.align_y='CENTER'; t.data.size=1.75; t.data.extrude=.045; t.data.bevel_depth=.018; t.data.bevel_resolution=3
        t.data.font=bpy.data.fonts.load(ici+'/../../../node_modules/@expo-google-fonts/nunito/900Black/Nunito_900Black.ttf'); t.parent=e; t.location=(0,0,.06 if not k else -.06); t.rotation_euler=(math.pi*k,0,0); t.data.materials.append(h)
    lampe((-3,-5,5),(0,0,0),5,3.2,2.2,'#FFF6DC'); lampe((5,-4,1.5),(0,0,0),1.2,6,2,'#FFE9B8'); lampe((0,-6,-4),(0,0,0),6,1.6,1.5,'#FFC46B'); lampe((-5,-2,-1),(0,0,0),1,5,2.4,'#FFFFFF')
    camera((0,-11,0),(0,0,0),150)
else:
    world('#000000',0)
    m=bpy.data.materials.new('v'); m.use_nodes=True; n=m.node_tree; n.nodes.clear()
    o=n.nodes.new('ShaderNodeOutputMaterial'); mx=n.nodes.new('ShaderNodeMixShader'); tr=n.nodes.new('ShaderNodeBsdfTransparent'); gl=n.nodes.new('ShaderNodeBsdfGlossy'); fr=n.nodes.new('ShaderNodeFresnel')
    gl.inputs['Roughness'].default_value=.05; fr.inputs[0].default_value=1.75
    n.links.new(fr.outputs[0],mx.inputs[0]); n.links.new(tr.outputs[0],mx.inputs[1]); n.links.new(gl.outputs[0],mx.inputs[2]); n.links.new(mx.outputs[0],o.inputs[0])
    A=[k*math.pi/20 for k in range(21)]
    ext=[(0,0),(.72,0)]+[(.8+.3*math.sin(a),.3-.3*math.cos(a)) for a in A[1:11]]+[(1.1,1.95)]+[(.88+.22*math.cos(a),1.95+.34*math.sin(a)) for a in A[1:9]]+[(.885,2.33),(.885,2.4)]+[(.9+.075*math.cos(a),2.49+.085*math.sin(a)) for a in [-1.9+k*math.pi/10 for k in range(0,16)]]
    inn=[(0,.16),(.6,.15),(.86,.24),(.99,.45),(1.02,.8),(1.02,1.95),(.9,2.2),(.82,2.33),(.82,2.45)]
    for P in(ext,inn):
        N=192; av=name=='avant'; vs=[];fs=[]; K=N//2; L=len(P)
        for j in range(K+1):
            a=(math.pi if av else 0)+j*math.pi/K
            for r,z in P: vs.append((r*math.cos(a),r*math.sin(a),z))
        for j in range(K):
            for i in range(L-1): fs.append((j*L+i,(j+1)*L+i,(j+1)*L+i+1,j*L+i+1))
        me=bpy.data.meshes.new('b'); me.from_pydata(vs,[],fs); link(bpy.data.objects.new('b',me),m,None,True)
    lampe((-6,-6,4),(0,0,1.3),2.2,7,9); lampe((-3.2,-8,3.5),(0,0,1.3),.35,6,6); lampe((7,-3,3),(0,0,1.3),1.2,7,7); lampe((0,-3,9),(0,0,1.3),6,3,4); lampe((5,6,3),(0,0,1.3),3,6,5); lampe((-5,6,3),(0,0,1.3),3,6,5); lampe((0,-6,-3),(0,0,0),5,1.5,3)
    camera((0,-11,3.9),(0,0,1.3),118)
render(f'{ici}/out/{name}.png')
