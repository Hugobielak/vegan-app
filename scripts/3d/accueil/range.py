# Range les maillages de out/ dans les ressources de l'accueil 3D.
import base64, glob, json, os
ici = os.path.dirname(os.path.abspath(__file__))
cible = f'{ici}/../../../src/components/accueil/ressources.json'
r = json.load(open(cible))
for f in sorted(glob.glob(f'{ici}/out/*.bin')):
    r['maillages'][os.path.basename(f)[:-4]] = base64.b64encode(open(f, 'rb').read()).decode()
json.dump(r, open(cible, 'w'), indent=0)
print(len(r['maillages']), 'maillages')
