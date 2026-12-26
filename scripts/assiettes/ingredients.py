"""Détoure les ingrédients de la table de l'accueil, photographiés sur fond clair (images.unsplash.com/photo-<id>, largeur 1400).
python3 scripts/assiettes/ingredients.py MODELE PHOTOS SORTIE
MODELE : isnet-general-use.onnx (projet rembg). PHOTOS : dossier de <id>.jpg. Le poivre est ensuite nettoyé à la main des grains isolés."""
import sys,numpy as np,cv2,onnxruntime as ort
from PIL import Image
s=ort.InferenceSession(sys.argv[1],providers=['CPUExecutionProvider']);n=s.get_inputs()[0].name
def alpha(im):
    a=np.asarray(im.convert('RGB').resize((1024,1024),Image.LANCZOS),np.float32);a=a/a.max()-.5
    o=s.run(None,{n:a.transpose(2,0,1)[None]})[0][0,0];o=(o-o.min())/(o.max()-o.min());return cv2.resize(o,im.size,interpolation=cv2.INTER_CUBIC).clip(0,1)
A=B=sys.argv[2]+'/'
J={'epinard':(A+'1591495746097-8a92864d5c1f',None,'w'),'coriandre':(B+'1562157244-c348955acf8f',None,'w'),'persil':(B+'1583116935690-eb4893c5de84',None,'w'),
'tomate':(A+'1615486171815-2611a6e3cd02',None,'w'),'grappe':(A+'1587334274535-5f82e7e55dc0',None,'w'),'citron':(A+'1587302164675-820fe61bbd55',None,'w'),
'aubergine':(A+'1615484477545-04af2a4d851c',None,'w'),'pois':(A+'1587334207407-deb137a955ba',None,'w'),'piment':(B+'1583116935705-d45814ac4c09',None,'w'),
'ail':(B+'1755377563651-cb2b2f51d2ad',(.2,.3,.85,.85),''),'champignon':(B+'1713573997375-3fb3f77797eb',(.12,.32,.45,.92),''),'champignon2':(B+'1713573997375-3fb3f77797eb',(.52,.2,.86,.68),''),'poivre':(A+'1708106906868-cd7bfc234e2c',(.5,.3,1,.72),'k')}
for k,(p,c,m) in J.items():
    im=Image.open(p+'.jpg').convert('RGB')
    if c:im=im.crop((int(c[0]*im.width),int(c[1]*im.height),int(c[2]*im.width),int(c[3]*im.height)))
    if m!='k':al=alpha(im)
    x=np.asarray(im,np.float32)/255
    if m in('w','k'):   # fond blanc : l'ombre portée est grise, l'aliment est coloré ou sombre
        sat=x.max(2)-x.min(2);key=np.clip((sat-.10)/.16,0,1);key=np.maximum(key,np.clip((.45-x.max(2))/.2,0,1))
        al=np.maximum(al*np.clip((sat+ (1-x.max(2)))*4,0,1),key*(cv2.dilate(al,np.ones((9,9)))>.3)) if m=='w' else key
        if k in('citron','tomate','aubergine'):al=alpha(im)
    al=np.clip((al-.12)/.76,0,1); al=cv2.GaussianBlur(al.astype(np.float32),(0,0),.8)
    e=(al>.985).astype(np.uint8);ez=cv2.erode(e,np.ones((5,5)));w=ez.astype(np.float32);bl=cv2.GaussianBlur(x*w[...,None],(0,0),5);bw=cv2.GaussianBlur(w,(0,0),5)[...,None]
    f=np.where((ez[...,None]>0),x,np.where(bw>.02,bl/np.maximum(bw,1e-3),x))
    o=np.dstack([f,al]);ys,xs=np.where(al>.1);o=o[max(0,ys.min()-6):ys.max()+6,max(0,xs.min()-6):xs.max()+6]
    i=Image.fromarray((o*255).clip(0,255).astype(np.uint8));i.thumbnail((620,620),Image.LANCZOS);i.save(f'{sys.argv[3]}/{k}.png');print(k,i.size)
