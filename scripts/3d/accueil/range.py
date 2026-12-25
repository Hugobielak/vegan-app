# Range des images dans les ressources de l'accueil : python3 range.py objets|photos image.webp [...]
# Le nom du fichier donne la clé : un identifiant de recette pour `photos` (800 x 1000), un objet détouré pour `objets`.
import base64, json, os, sys
ici = os.path.dirname(os.path.abspath(__file__))
cible = f'{ici}/../../../src/components/accueil/ressources.json'
genre, images = sys.argv[1], sys.argv[2:]
r = json.load(open(cible))
for f in images:
    assert f.endswith('.webp'), f
    r[genre][os.path.basename(f)[:-5]] = base64.b64encode(open(f, 'rb').read()).decode()
json.dump(r, open(cible, 'w'), indent=1)
print(len(r[genre]), genre)
