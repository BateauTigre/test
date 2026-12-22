#!/usr/bin/env python3
"""Génère index.html (accueil Maison Goubill, piste « vidéo de fabrication »). Usage : python3 _source/build.py"""
import html, json, os, struct
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
V = '3'  # à augmenter à chaque changement de CSS, JS ou vidéo
TEL, TELH, MAIL = '09 50 40 54 07', '+33950405407', 'bho-goubill@outlook.fr'
MAP = 'https://www.google.com/maps/search/?api=1&query=Bijouterie+Goubill+10+rue+Nationale+35150+Janz%C3%A9'
FB = 'https://www.facebook.com/maisongoubill'
e = html.escape

# (nom, catégorie, sur mesure ?, photo, 2e vue). Noms descriptifs, à faire valider par la bijouterie.
P = [
 ('Bague octogonale, pierre verte','bagues',0,'20241210_155301','20241210_155324'),
 ('Chevalière, pierre bleue','chevalieres',0,'20231223_190711',''),
 ('Bague architecture, pierre claire','bagues',1,'20220805_160727','20220805_160818'),
 ('Pendentif goutte, pierre bleue','colliers',0,'20221217_160355',''),
 ('Bague filigrane','bagues',0,'20240502_101217','20240502_101248'),
 ('Bague pétales, pierre sombre','bagues',0,'20231218_171354',''),
 ('Bague coussin, pierre bleu pâle','bagues',0,'20240216_162813',''),
 ('Large anneau strié','bagues',0,'20231010_115334','20231010_115315'),
 ('Pendentif rond, pierre verte','colliers',0,'20230915_151547',''),
 ('Bague ajourée, pierre rouge','bagues',0,'20220622_165827','20220622_165939'),
 ('Boucles d’oreilles navette','boucles',0,'20250708_172846',''),
 ('Bague martelée, cabochon turquoise','bagues',0,'20240323_110558',''),
 ('Bague carrée, pierre verte','bagues',0,'20241105_112042',''),
 ('Bracelet aux pierres multicolores','bracelets',0,'20250725_122106',''),
 ('Bague aux hérissons','bagues',1,'20221222_144340','20221222_144247'),
 ('Hérisson en orfèvrerie','orfevrerie',1,'20220409_183804',''),
 ('Bague trio, pierre verte','bagues',0,'20231221_190141','20231221_190224'),
 ('Pendentif arbre de vie','colliers',0,'20230613_161147',''),
 ('Alliance tressée, pierres serties','bagues',0,'20241212_180413',''),
 ('Chevalière au symbole nordique','chevalieres',0,'20220603_122732',''),
 ('Bague pierre violette','bagues',0,'20231219_171300','20231219_171233'),
 ('Alliance aux entrelacs','bagues',0,'20240827_170159',''),
 ('Bague oiseau','bagues',0,'20240903_175811',''),
 ('Pendentif navette','colliers',0,'20221217_160106',''),
 ('Bague trois pierres','bagues',0,'20241105_112111',''),
 ('Bague disque martelé','bagues',0,'20240412_185614',''),
 ('Anneau entrelacé','bagues',1,'20220701_103716',''),
 ('Bague solitaire ouverte','bagues',0,'20220402_094032','20220402_094140'),
 ('Anneau au triskell, bords perlés','bagues',0,'20240920_101747',''),
 ('Bague pièce de monnaie','bagues',0,'20211201_102001',''),
 ('Bague bombée, pierre coussin','bagues',0,'20250304_101342','20250304_101326'),
 ('Bague damier','bagues',0,'20250403_193814',''),
 ('Chevalière numéro 13','chevalieres',0,'20220622_111942',''),
 ('Bague jonc, pierre verte','bagues',0,'20231222_182646','20231222_182618'),
 ('Duo d’anneaux carrés','bagues',0,'20250514_144120',''),
 ('Bague double rang','bagues',1,'20220429_112638',''),
 ('Pendentif pièce ancienne','colliers',0,'20231026_172929',''),
 ('Anneau, incrustation jaune','bagues',0,'20220127_102341',''),
 ('Collier aux motifs ajourés','colliers',0,'20220224_094812',''),
]
CATS = [ # clé, nom, photo de la scène, teinte du fond (reprise de la pierre)
 ('bagues','Bagues','20241105_112042-g','#dfeae4'),('chevalieres','Chevalières','20231223_190711','#dde5ee'),('colliers','Colliers','20221217_160355','#dcecef'),
 ('bracelets','Bracelets','20250725_122106-g','#f5e6d3'),('boucles','Boucles d’oreilles','20250708_172846','#f1eadd'),('orfevrerie','Orfèvrerie','20220409_183804-g','#e9e4e8')]
L = json.load(open(os.path.join(R,'_source','lettres.json')))
# étapes de la vidéo d'ouverture : (nom, début en secondes). À tenir à jour avec le montage.
ETAPES = json.load(open(os.path.join(R,'_source','etapes.json')))

def dim(n):
    b = open(f'{R}/img/pieces/{n}.webp','rb').read(40)
    return (1+int.from_bytes(b[24:27],'little'), 1+int.from_bytes(b[27:30],'little')) if b[12:16]==b'VP8X' else (760,760)
def im(n, alt='', cls='', lazy=True, g=False):
    w,h = dim(n)
    ss = f' srcset="img/pieces/{n}.webp 1000w, img/pieces/{n}-g.webp 2000w" sizes="(max-width:800px) 100vw, 70vw"' if g else ''
    return f'<img class="{cls}" src="img/pieces/{n}.webp"{ss} width="{w}" height="{h}" alt="{e(alt)}"{" loading=lazy" if lazy else ""} decoding="async">'
def logo(k):
    return f'<svg class="logo" viewBox="{"0 0 702 441" if k=="complet" else "0 0 702 352"}" aria-hidden="true"><use href="img/logo.svg#{k}"/></svg>'

def piece(i,p):
    n,c,sm,a,b = p
    return (f'<li class="piece{" pend" if c=="colliers" else ""}" data-c="{c}"{" hidden" if i>=10 else ""}><button type="button" data-a="{a}" data-b="{b}">'
      f'<span class="tuile{" deux" if b else ""}">{im(a)}{im(b,cls="vue2") if b else ""}</span>'
      f'<span class="piece-nom">{e(n)}</span>{"<span class=piece-type>Réalisé sur mesure</span>" if sm else ""}</button></li>')

HOR = [('Lundi',1,'Fermé'),('Mardi',2,'10h – 12h30, 14h30 – 18h30'),('Mercredi',3,'10h – 12h30, 14h30 – 18h30'),('Jeudi',4,'10h – 12h30'),
       ('Vendredi',5,'10h – 12h30, 14h30 – 18h30'),('Samedi',6,'10h – 12h30, 14h30 – 18h'),('Dimanche',0,'Fermé')]
LD = {"@context":"https://schema.org","@type":"JewelryStore","name":"Maison Goubill","telephone":TELH,"email":MAIL,"sameAs":[FB],
 "address":{"@type":"PostalAddress","streetAddress":"10 rue Nationale","postalCode":"35150","addressLocality":"Janzé","addressCountry":"FR"}}
NAV = [('#creations','Créations'),('#atelier','L’atelier'),('#mesure','Sur mesure'),('#boutique','La boutique')]

ctx = dict(V=V,TEL=TEL,TELH=TELH,MAIL=MAIL,MAP=MAP,FB=FB,N=len(P),
 CREDIT='Film d’ouverture : images d’illustration de Tima Miroshnichenko (Pexels) et Mixkit.', LD=json.dumps(LD,ensure_ascii=False), LOGOC=logo('court'), LOGO=logo('complet'),
 NAV=''.join(f'<a href="{u}">{t}</a>' for u,t in NAV),
 ETAPES=''.join(f'<li><button type="button" data-t="{x["t"]}"><span>{e(x["nom"])}</span><i></i></button></li>' for x in ETAPES),
 GESTES=''.join(f'<li{" class=la" if i==0 else ""}><button type="button" aria-label="{e(x["nom"])}"></button><video muted loop playsinline preload="none" poster="video/geste-{i+1}.jpg?v={V}" data-src="video/geste-{i+1}.mp4?v={V}" aria-label="{e(x["alt"])}"></video><div class="geste-txt"><h3>{e(x["nom"])}</h3><p>{e(x["texte"])}</p></div></li>' for i,x in enumerate(ETAPES)),
 FAM_IMG=''.join(f'<div class="fam-img fam-{k}{" la" if i==0 else ""}">{im(a,g=False,lazy=False)}</div>' for i,(k,t,a,c) in enumerate(CATS)),
 FAM_NOMS=''.join(f'<li><button type="button" data-cat="{k}" data-teinte="{c}"{" class=la" if i==0 else ""}>{e(t)}</button></li>' for i,(k,t,a,c) in enumerate(CATS)),
 LETTRES=''.join(f'<path style="--n:{i}" fill-rule="evenodd" d="{d}"/>' for i,d in enumerate(L['goubill'])),
 FILTRES='<button type="button" aria-pressed="true" data-f="">Tout</button>'+''.join(f'<button type="button" aria-pressed="false" data-f="{k}">{e(t)}</button>' for k,t,*_ in CATS),
 PIECES=''.join(piece(i,p) for i,p in enumerate(P)),
 M1=im('20220805_160818','Bague architecture, une pierre claire tenue entre deux cadres d’or',g=True),
 HOR=''.join(f'<tr data-j="{j}"><th scope="row">{n}</th><td>{h}</td></tr>' for n,j,h in HOR))
t = open(f'{R}/_source/gabarit.html',encoding='utf-8').read()
for k,v in ctx.items(): t = t.replace('{{'+k+'}}',str(v))
assert '{{' not in t, t[t.find('{{'):][:40]
open(f'{R}/index.html','w',encoding='utf-8').write(t); print(len(P),'pièces')
