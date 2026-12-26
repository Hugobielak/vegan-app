import bpy, math, random, sys
from mathutils import Vector, noise
random.seed(4)
def srgb(h):
    h=h.lstrip('#'); f=lambda c:(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4)
    return tuple(f(int(h[i:i+2],16)/255) for i in(0,2,4))+(1,)
def reset(w,h,samples=64,transparent=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=samples
    s.cycles.use_denoising=True; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03
    s.cycles.max_bounces=6; s.render.film_transparent=transparent; s.render.resolution_x=w; s.render.resolution_y=h
    s.render.threads_mode='AUTO'; s.view_settings.view_transform='AgX'
    try: s.view_settings.look='AgX - Medium High Contrast'
    except Exception: pass
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    w_=bpy.data.worlds.new('w'); s.world=w_; w_.use_nodes=True
    return s
def world(col,strength):
    n=bpy.context.scene.world.node_tree.nodes; b=n.get('Background') or n.new('ShaderNodeBackground')
    b.inputs[0].default_value=srgb(col); b.inputs[1].default_value=strength
def mat(col,rough=.62,bump=.12,scale=60,sss=.12,coat=0,col2=None,metal=0,emit=0,mix=6):
    m=bpy.data.materials.new('m'); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; L=t.links
    b.inputs['Base Color'].default_value=srgb(col); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(.12,.09,.05); b.inputs['Subsurface Scale'].default_value=.6
    b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.12
    if emit: b.inputs['Emission Color'].default_value=srgb(col); b.inputs['Emission Strength'].default_value=emit
    tc=t.nodes.new('ShaderNodeTexCoord')
    if bump:
        n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=5
        L.new(tc.outputs['Object'],n.inputs['Vector']); bp=t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.02
        L.new(n.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    if col2:
        n=t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=mix; L.new(tc.outputs['Object'],n.inputs['Vector'])
        r=t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.38; r.color_ramp.elements[1].position=.62
        r.color_ramp.elements[0].color=srgb(col); r.color_ramp.elements[1].color=srgb(col2)
        L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],b.inputs['Base Color'])
    return m
def link(o,m=None,parent=None,smooth=True):
    if o.name not in bpy.context.scene.collection.objects: bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.append(m)
    if smooth and o.type=='MESH':
        for p in o.data.polygons: p.use_smooth=True
    if parent: o.parent=parent
    return o
def empty(loc=(0,0,0),rot=(0,0,0),s=1):
    e=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(e); e.location=loc; e.rotation_euler=rot; e.scale=(s,)*3; return e
def last(m,parent=None,smooth=True):
    o=bpy.context.object; o.data.materials.append(m)
    if smooth and o.type=='MESH':
        for p in o.data.polygons: p.use_smooth=True
    if parent: o.parent=parent
    return o
def ball(loc,r,m,parent=None,scale=(1,1,1),lump=0,freq=2.2,sub=5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=loc); o=last(m,parent); o.scale=scale
    if lump:
        off=Vector((random.random()*50,)*3)
        for v in o.data.vertices: v.co*=1+lump*noise.noise(v.co/r*freq+off)
    return o
def lathe(prof,m,parent=None,loc=(0,0,0),rot=(0,0,0),seg=72,fn=None):
    vs=[];fs=[];n=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        for j,(r,z) in enumerate(prof):
            rr=r*(fn(a,z) if fn else 1); vs.append((rr*math.cos(a),rr*math.sin(a),z))
    for i in range(seg):
        for j in range(n-1):
            k=(i+1)%seg; fs.append((i*n+j,k*n+j,k*n+j+1,i*n+j+1))
    me=bpy.data.meshes.new('l'); me.from_pydata(vs,[],fs); me.update(); o=bpy.data.objects.new('l',me); link(o,m,parent); o.location=loc; o.rotation_euler=rot
    md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=2; return o
def box(loc,size,m,parent=None,bevel=.06,rot=(0,0,0),taper=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=last(m,parent)
    for v in o.data.vertices:
        t=taper if taper and v.co.z<0 else 1
        v.co=Vector((v.co.x*size[0]*t,v.co.y*size[1]*t,v.co.z*size[2]))
    md=o.modifiers.new('b','BEVEL'); md.width=bevel; md.segments=6; return o
def tube(pts,r,m,parent=None,radii=None,res=8):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=res; c.use_fill_caps=True
    s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.order_u=3; s.resolution_u=16
    for i,p in enumerate(pts): s.points[i].co=(*p,1); s.points[i].radius=radii[i] if radii else 1
    o=bpy.data.objects.new('c',c); link(o,None,parent); c.materials.append(m); return o
def text(t,size,m,parent=None,loc=(0,0,0),rot=(0,0,0),depth=.12,bevel=.05,font='/home/user/vegan-app/node_modules/@expo-google-fonts/nunito/900Black/Nunito_900Black.ttf'):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=size; c.extrude=depth; c.bevel_depth=bevel; c.bevel_resolution=6; c.align_x='CENTER'; c.align_y='CENTER'; c.font=bpy.data.fonts.load(font)
    o=bpy.data.objects.new('t',c); link(o,None,parent); c.materials.append(m); o.location=loc; o.rotation_euler=rot; return o
def leaf(m,parent,loc,rot,l=1,w=.4,curl=.35):
    vs=[];fs=[];N=14;K=8
    for i in range(N+1):
        t=i/N; ww=w*math.sin(math.pi*min(1,t*.96+.04))**.75
        for j in range(K+1):
            u=j/K*2-1; vs.append((u*ww,t*l,curl*l*(t*t)*-1+abs(u)*ww*.45+.02*math.sin(t*18)*abs(u)))
    for i in range(N):
        for j in range(K): a=i*(K+1)+j; fs.append((a,a+1,a+K+2,a+K+1))
    me=bpy.data.meshes.new('f'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('f',me); link(o,m,parent); o.location=loc; o.rotation_euler=rot
    md=o.modifiers.new('t','SOLIDIFY'); md.thickness=.035; md=o.modifiers.new('s','SUBSURF'); md.levels=md.render_levels=2; return o
def area(loc,target,size,power,col='#ffffff'):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=power; l.color=srgb(col)[:3]; o=bpy.data.objects.new('a',l); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def sun(rot,power,col,angle=12):
    l=bpy.data.lights.new('s','SUN'); l.energy=power; l.angle=math.radians(angle); l.color=srgb(col)[:3]; o=bpy.data.objects.new('s',l); bpy.context.scene.collection.objects.link(o); o.rotation_euler=rot; return o
def camera(loc,target,lens=60,dof=None,f=2.8):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=o
    if dof: c.dof.use_dof=True; c.dof.focus_distance=dof; c.dof.aperture_fstop=f
    return o
def render(p): bpy.context.scene.render.filepath=p; bpy.ops.render.render(write_still=True)
# --- légumes -------------------------------------------------------------
def carrot(loc,rot=(0,0,0),s=1,buried=False):
    e=empty(loc,rot,s); o=mat('#F08A3C',.5,.1,40,.2,col2='#E9772B')
    lathe([(0,-1.5),(.07,-1.42),(.17,-1.0),(.27,-.45),(.36,.05),(.36,.26),(.24,.37),(0,.39)],o,e,fn=lambda a,z:1+.03*math.sin(z*23))
    g=mat('#6FAE4B',.55,.1,60,.2,col2='#4E8F3A')
    for i in range(7):
        a=i*2*math.pi/7; r=.1+.32*(i%2); tube([(0,0,.32),(math.cos(a)*r*.5,math.sin(a)*r*.5,.75),(math.cos(a)*r,math.sin(a)*r,1.15+.2*(i%3))],.055,g,e,[1,.9,.5])
        for k in range(3): ball((math.cos(a)*r*(.6+.2*k),math.sin(a)*r*(.6+.2*k),.8+.2*k+.06*(i%3)),.12,g,e,lump=.25,sub=3)
    return e
def tomato(loc,s=1,rot=(0,0,0)):
    e=empty(loc,rot,s); r=mat('#E4483A',.28,.03,20,.15,coat=.5)
    lathe([(0,-.38),(.25,-.37),(.46,-.2),(.52,.02),(.44,.24),(.24,.34),(.08,.29),(0,.27)],r,e,fn=lambda a,z:1+.035*math.cos(a*5))
    g=mat('#4E8F3A',.6,.1)
    for i in range(5): leaf(g,e,(0,0,.3),(.1,0,i*2*math.pi/5),.34,.07,.35)
    tube([(0,0,.28),(.02,0,.42),(.07,.02,.5)],.035,g,e); return e
def mushroom(loc,s=1,cap='#F3B95F',rot=(0,0,0)):
    e=empty(loc,rot,s); c=mat('#FFF3DD',.6,.1,40,.3)
    lathe([(0,0),(.2,.0),(.22,.12),(.16,.4),(.17,.62),(0,.64)],c,e)
    lathe([(0,.56),(.3,.55),(.52,.5),(.56,.58),(.46,.84),(.26,1.0),(0,1.05)],mat(cap,.45,.06,30,.2,coat=.15),e)
    for a,b,r in((.3,.92,.075),(1.7,.86,.1),(3.2,.93,.08),(4.6,.84,.09),(5.5,.97,.06)):
        q=.3 if b>.9 else .4; ball((q*math.cos(a),q*math.sin(a),b),r,c,e,scale=(1,1,.45),sub=3)
    return e
def bush(loc,s=1,c1='#8CC765',c2='#74B250'):
    e=empty(loc,(0,0,random.random()*6),s); m=mat(c1,.75,.5,26,.2,col2=c2)
    for i in range(9):
        a=i*2.4; r=.55*math.sqrt(i/9)*1.25; ball((r*math.cos(a),r*math.sin(a),.35+.28*(1-r)),.38-.12*r,m,e,lump=.14,freq=3.4)
    return e
