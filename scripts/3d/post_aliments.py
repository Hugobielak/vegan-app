import glob,os
from PIL import Image,ImageEnhance
R='/home/user/vegan-app/assets/images/aliments/'; os.makedirs(R,exist_ok=True)
f=sorted(glob.glob('/tmp/b3d/out/a-*.png')); w=190; s=Image.new('RGB',(8*w,14*w),'#FBF7F2')
for i,p in enumerate(f):
    n=os.path.basename(p)[2:-4]; im=Image.open(p).convert('RGBA'); A=im.getchannel('A')
    c=ImageEnhance.Color(im.convert('RGB')).enhance(1.06); c.putalpha(A); c.save(R+n+'.webp',quality=88,method=6)
    t=c.resize((w,w)); s.paste(t,(i%8*w,i//8*w),t)
s.save('/tmp/b3d/sheet.png')
