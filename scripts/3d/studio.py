from kit import *
# usage: studio.py nom largeur hauteur samples (l'accueil, jour et soir, vient maintenant de jardin.py)
name,W,H,S=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4])
s=reset(W,H,S,transparent=False)
C={'jour':dict(wall='#F3DDB4',arch='#FBEFD6',p1='#A9CC85',p2='#F6E7CB',p3='#EFA98C',sun=4.4,sc='#FFEBC9',el=38,az=-52,w=.62,wc='#FFF3E0'),
 'soir':dict(wall='#EFC4A9',arch='#F9DFCB',p1='#93B577',p2='#F8DFC6',p3='#C98BA0',sun=4.6,sc='#FFB479',el=20,az=-60,w=.42,wc='#F6D2C8'),
 'vegan':dict(wall='#B9D99B',arch='#D3E9BC',p1='#F7F0DC',p2='#8FBE6E',p3='#6FA552',sun=4.2,sc='#FFF0CF',el=42,az=-50,w=.62,wc='#F6FFE8'),
 'non':dict(wall='#EDB5A6',arch='#F7D3C8',p1='#FBEDE4',p2='#DD8E7D',p3='#C97464',sun=4.0,sc='#FFE6D2',el=42,az=-50,w=.6,wc='#FFF0EA'),
 'vegetarien':dict(wall='#F2CD84',arch='#FAE3B4',p1='#FFF5DF',p2='#E5AF55',p3='#D79A3C',sun=4.1,sc='#FFF0CF',el=42,az=-50,w=.6,wc='#FFF8E6'),
 'melange':dict(wall='#F2C76B',arch='#FBE3AC',p1='#FFF4DC',p2='#F0997C',p3='#A9CC85',sun=4.4,sc='#FFEBC9',el=42,az=-50,w=.62,wc='#FFF6E0'),
 'inconnu':dict(wall='#C6B9E6',arch='#DDD4F2',p1='#F6F1FB',p2='#A494D3',p3='#8C7BC4',sun=4.0,sc='#FFEFE0',el=42,az=-50,w=.62,wc='#F5F0FF')}[name]
verdict=name not in('jour','soir'); world(C['wc'],C['w'])
pl=lambda c:mat(c,.72,.16,70,.08)
wall=pl(C['wall'])
# fond de studio : sol et mur reliés par une courbe
pr=[(-14,0),(3.6,0)]+[(3.6+2.2*math.sin(t),2.2-2.2*math.cos(t)) for t in[i*math.pi/2/12 for i in range(1,13)]]+[(5.8,14)]
vs=[];fs=[]
for x in(-16,16): vs+=[(x,y,z) for y,z in pr]
n=len(pr); fs=[(j,j+1,n+j+1,n+j) for j in range(n-1)]
me=bpy.data.meshes.new('cyc'); me.from_pydata(vs,[],fs); link(bpy.data.objects.new('cyc',me),wall)
def plinth(x,y,r,h,c,b=.07):
    lathe([(0,0),(r,0),(r,h-b),(r-b*.3,h-b*.3),(r-b,h),(0,h)],pl(c),loc=(x,y,0),seg=96).modifiers.clear()
    o=bpy.context.scene.collection.objects[-1]; md=o.modifiers.new('b','BEVEL'); md.width=.03; md.segments=4; md.limit_method='ANGLE'
def arch(x,y,w,h,d,c):
    pts=[(-w/2,0)]+[(-w/2*math.cos(t),h-w/2+w/2*math.sin(t)) for t in[i*math.pi/40 for i in range(41)]]+[(w/2,0)]
    N=len(pts); v=[(px,yy,pz) for yy in(0,d) for px,pz in pts]; f=[tuple(range(N)),tuple(range(2*N-1,N-1,-1))]+[(i,i+N,(i+1)%N+N,(i+1)%N) for i in range(N)]
    m=bpy.data.meshes.new('a'); m.from_pydata(v,[],f); o=link(bpy.data.objects.new('a',m),pl(c),smooth=False); o.location=(x,y,0); md=o.modifiers.new('b','BEVEL'); md.width=.06; md.segments=5; md.limit_method='ANGLE'
if verdict:
    arch(0,3.3,6.2,6.9,.5,C['arch']); plinth(0,.2,2.95,.34,C['p1']); plinth(0,.2,2.45,.62,C['p1'])
    plinth(-3.35,1.5,.75,1.5,C['p2']); plinth(3.4,1.7,.85,.95,C['p3'])
    if name=='vegan':
        g=mat('#6FA84B',.5,.1,40,.25,col2='#4F8E3A')
        for bx,by,bz in((-3.35,1.5,1.5),(3.4,1.7,.95)):
            for i in range(9): leaf(g,None,(bx,by,bz),(1.15-.35*(i%3),0,i*2.4),1.25+.2*(i%2),.3,.35)
    else: ball((-3.35,1.5,1.98),.48,pl(C['p1'])); ball((3.4,1.7,1.35),.4,pl(C['wall']))
    camera((0,-15.5,3.5),(0,1,2.62),66)
else:
    arch(1.15,3.4,4.7,6.3,.5,C['arch'])
    plinth(1.0,.2,1.75,.62,C['p1']); plinth(-2.15,1.0,.86,1.55,C['p2']); plinth(-1.25,-.75,.72,.34,C['p3']); plinth(3.35,1.5,.75,2.0,C['p3'])
    tomato((-2.4,.9,1.93),.95); tomato((-1.78,.78,1.83),.68,(.1,.2,1.3))
    carrot((-1.2,-.85,.62),(math.pi/2-.05,.1,2.15),.72)
    mushroom((3.35,1.45,2.0),1.0,'#F0B45A'); mushroom((2.98,1.2,1.98),.55,'#E98B77',(0,-.12,0))
    ball((3.15,-.75,.36),.36,pl(C['p2'])); 
    camera((0,-16,3.6),(0.05,1,2.95),66)
# soleil à travers une fenêtre : la lumière dessine sur le mur
el,az=math.radians(C['el']),math.radians(C['az']); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
sun_o=sun((0,0,0),C['sun'],C['sc'],1.6); sun_o.rotation_euler=d.to_track_quat('Z','Y').to_euler()
black=mat('#554433',1,0,sss=0); e=empty(Vector((0,2.5,3.2))+d*13); e.rotation_euler=d.to_track_quat('Z','Y').to_euler()
def bar(x,y,w,h): 
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,0)); o=last(black,e,False); o.scale=(w,h,.05); o.visible_camera=False
if not verdict:
    for x in(-2.6,0,2.6): bar(x,0,.26,12)
    for y in(-3.2,0,3.2): bar(0,y,12,.24)
    bar(-9.2,0,8,14); bar(9.2,0,8,14)
else:
    bar(-10.5,0,8,16); 
area((-6,-9,8),(0,1,2),7,330,'#FFF6EA'); area((7,-3,5),(0,1,2),5,120,C['sc'])
render(f'/tmp/b3d/out/st-{name}.png')
