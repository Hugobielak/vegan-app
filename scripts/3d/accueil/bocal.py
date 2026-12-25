# Le bocal (avant, arrière) et les pièces de l'écran « En un an ». python3 bocal.py avant|arriere|piece0..5 W S
import os, sys; ici=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,ici+'/..')
from kit import *
name,W,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
s=reset(W,W,S); world('#FFF6EA',.8)
if name.startswith('piece'):
    i=int(name[5:]); rx,rz=[(1.45,0),(1.15,.5),(.85,-.7),(1.3,-1.1),(.62,.9),(1.05,1.5)][i]
    g=mat('#FFB000',.3,0,30,0,coat=.5,metal=.35); g2=mat('#E07F00',.35,0,30,0,coat=.4)
    e=empty((0,0,0),(0,0,0)); e.rotation_euler=(rx,rz*.45,rz*.3)
    lathe([(0,-.11),(.93,-.11),(1,-.06),(1,.06),(.93,.12),(.82,.12),(.79,.06),(0,.06)],g,e)
    bpy.ops.object.text_add(); t=bpy.context.object; t.data.body='€'; t.data.align_x='CENTER'; t.data.align_y='CENTER'; t.data.size=1.75; t.data.extrude=.05; t.data.bevel_depth=.02
    t.data.font=bpy.data.fonts.load(ici+'/../../../node_modules/@expo-google-fonts/nunito/900Black/Nunito_900Black.ttf'); t.parent=e; t.location=(0,0,.09); t.data.materials.append(g2)
    ct,lens=(0,0,0),150
else:
    m=bpy.data.materials.new('v'); m.use_nodes=True; n=m.node_tree; n.nodes.clear()
    o=n.nodes.new('ShaderNodeOutputMaterial'); mx=n.nodes.new('ShaderNodeMixShader'); tr=n.nodes.new('ShaderNodeBsdfTransparent'); gl=n.nodes.new('ShaderNodeBsdfPrincipled'); lw=n.nodes.new('ShaderNodeLayerWeight'); rp=n.nodes.new('ShaderNodeMapRange')
    gl.inputs['Base Color'].default_value=(.93,1,.95,1); gl.inputs['Roughness'].default_value=.06; lw.inputs[0].default_value=.35
    rp.inputs['To Min'].default_value=.05 if name=='avant' else .1; rp.inputs['To Max'].default_value=.62
    n.links.new(lw.outputs['Facing'],rp.inputs['Value']); n.links.new(rp.outputs['Result'],mx.inputs[0]); n.links.new(tr.outputs[0],mx.inputs[1]); n.links.new(gl.outputs[0],mx.inputs[2]); n.links.new(mx.outputs[0],o.inputs[0])
    # profil : ventre arrondi, épaule douce, large col avec bourrelet
    P=[(0,0),(.75,0)]+[(.8+.3*math.sin(a),.3-.3*math.cos(a)) for a in [k*math.pi/16 for k in range(1,9)]]+[(1.1,2.0)]+[(.86+.24*math.cos(a),2.0+.34*math.sin(a)) for a in [k*math.pi/16 for k in range(1,8)]]+[(.86,2.36),(.86,2.42)]+[(.89+.065*math.cos(a),2.5+.075*math.sin(a)) for a in [-2.2+k*math.pi/8 for k in range(0,15)]]
    N=128; av=name=='avant'; vs=[];fs=[]; K=N//2
    for j in range(K+1):
        a=(math.pi if av else 0)+j*math.pi/K
        for r,z in P: vs.append((r*math.cos(a),r*math.sin(a),z))
    L=len(P)
    for j in range(K):
        for i in range(L-1): fs.append((j*L+i,(j+1)*L+i,(j+1)*L+i+1,j*L+i+1))
    me=bpy.data.meshes.new('b'); me.from_pydata(vs,[],fs); me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    link(bpy.data.objects.new('b',me),m,None,False); ct,lens=(0,0,1.3),118
el,az=math.radians(46),math.radians(-48); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
o=sun((0,0,0),3.4,'#FFF0D6',9); o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
area((-5,-7,7),(0,0,1),5,380,'#FFFFFF'); area((5,-2,4),(0,0,1),3,130,'#FFE6C9'); area((2,6,5),(0,0,1.2),3,220,'#FFFFFF')
camera((0,-11,ct[2]+(0 if name.startswith('piece') else 2.6)),ct,lens); render(f'{ici}/out/{name}.png')
