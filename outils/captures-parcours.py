# Captures de parcours envoyées par le propriétaire, prêtes pour le site : parcours/{IDrace}-{étape}.webp, sans perte.
# python3 outils/captures-parcours.py <IDrace> <capture étape 1> <capture étape 2>… (Pillow nécessaire). Puis ajouter les étapes dans js/parcours.js.
import sys
from pathlib import Path
from PIL import Image
def rogner(i):
    # Bord violet du jeu, quand la capture déborde un peu.
    violet=lambda L:sum(b-g>20 and r>=g for r,g,b in L)>len(L)*.03
    a,h,b,c=0,0,*i.size;col=lambda x:[i.getpixel((x,y)) for y in range(i.height)];lig=lambda y:[i.getpixel((x,y)) for x in range(i.width)]
    while violet(col(a)):a+=1
    while violet(col(b-1)):b-=1
    while violet(lig(h)):h+=1
    while violet(lig(c-1)):c-=1
    return i.crop((a,h,b,c))
course,*captures=sys.argv[1:]
for j,f in enumerate(captures,1):
    x=Path(__file__).parent.parent/'parcours'/f'{course}-{j}.webp'
    if x.exists():sys.exit(f'{x} existe déjà : une capture publiée ne change pas de contenu, lui donner un autre nom.')
    rogner(Image.open(f).convert('RGB')).save(x,lossless=True,method=6)
