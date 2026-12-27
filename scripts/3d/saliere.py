from kit import *
# La salière et la burette du mode cuisine : elles se penchent au-dessus de la marmite. usage : saliere.py [samples], puis post_saliere.py
S=int(sys.argv[1]) if len(sys.argv)>1 else 48
def scene():
    s=reset(520,780,S); s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.look='None'; world('#FFFAF2',.6)
    sun((.8,-.55,-.4),2.8,'#FFF0DC',7); area((-5,-7,6),(0,0,1),4,300,'#FFFFFF'); area((5,-3,2),(0,0,1),3,140,'#FFE6C9'); area((2,6,4),(0,0,1),3,260,'#FFFFFF')
steel=lambda:mat('#D9DBE2',.22,0,sss=0,metal=1)
def out(name):
    camera((0,-22,4.2),(0,0,1.45),170); p=f'/tmp/b3d/out/{name}.png'; render(p)
scene()
cream=mat('#FFF3DF',.32,.0,20,.12,coat=.7); lav=mat('#B7A6E3',.3,0,sss=.08,coat=.8)
lathe([(0,0),(.62,0),(.74,.06),(.78,.3),(.7,1.1),(.6,1.72),(.58,1.86),(0,1.86)],cream)
lathe([(.7,.40),(.795,.42),(.80,.46),(.772,.84),(.76,.88),(.66,.9)],lav)
lathe([(.60,1.78),(.66,1.8),(.67,2.08),(.6,2.32),(.36,2.5),(0,2.55)],steel())
hole=mat('#3A3644',.8,0,sss=0)
for i in range(7):
    a=i*math.pi/3; r=0 if i==6 else .27; z=2.555 if i==6 else 2.485
    ball((r*math.cos(a),r*math.sin(a),z),.05,hole,scale=(1,1,.35),sub=3)
out('saliere')
scene()
g=mat('#A9CF93',.24,.0,20,.12,coat=.9); cream=mat('#FFF3DF',.4,0,sss=.1,coat=.4)
lathe([(0,0),(.6,0),(.72,.07),(.76,.4),(.73,1.1),(.52,1.62),(.27,1.95),(.22,2.35),(.26,2.42),(0,2.42)],g)
lathe([(.7,.42),(.785,.44),(.79,.48),(.768,.96),(.755,1.0),(.66,1.02)],cream)
lathe([(0,2.38),(.2,2.38),(.2,2.52),(.11,2.6),(.085,2.98),(.11,3.02),(0,3.02)],steel())
out('burette')
