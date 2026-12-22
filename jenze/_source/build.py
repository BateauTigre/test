#!/usr/bin/env python3
"""Génère les pages du site Maison Goubill.  Usage : python3 _source/build.py"""
import json, os, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEL, TELH, MAIL = '09 50 40 54 07', '+33950405407', 'bho-goubill@outlook.fr'
MAP = 'https://www.google.com/maps/search/?api=1&query=Bijouterie+Goubill+10+rue+Nationale+35150+Janz%C3%A9'
FB = 'https://www.facebook.com/maisongoubill'

# (nom, catégorie, sur mesure ?, photos). Les noms décrivent ce qu'on voit : à faire valider par la bijouterie.
P = [
 ('Bague octogonale, pierre verte','bague',0,['20241210_155324','20241210_155301']),
 ('Bague architecture, pierre claire','bague',1,['20220805_160818','20220805_160727']),
 ('Hérisson en orfèvrerie','orfevrerie',1,['20220409_183804']),
 ('Bague ajourée, pierre rouge','bague',0,['20220622_165827','20220622_165939']),
 ('Bracelet aux pierres multicolores','bracelet',0,['20250725_122106']),
 ('Bague carrée, pierre verte','bague',0,['20241105_112042']),
 ('Bague pétales, pierre sombre','bague',0,['20231218_171257','20231218_171350']),
 ('Pendentif goutte, pierre bleue','collier',0,['20221217_160355']),
 ('Chevalière, pierre bleue','chevaliere',0,['20231223_190711']),
 ('Bague oiseau','bague',0,['20240903_175900','20240903_175811','20240903_175750']),
 ('Bague coussin, pierre bleu pâle','bague',0,['20240216_162757','20240216_162813']),
 ('Bague aux hérissons','bague',1,['20221222_144340','20221222_144247']),
 ('Alliance tressée, pierres serties','bague',0,['20241212_180413']),
 ('Bague martelée, cabochon turquoise','bague',0,['20240323_110558']),
 ('Pendentif arbre de vie','collier',0,['20230613_161147']),
 ('Bague trio, pierre verte','bague',0,['20231221_190141','20231221_190224']),
 ('Anneau au triskell','bague',0,['20240920_101554']),
 ('Anneau au triskell, bords perlés','bague',0,['20240920_101747']),
 ('Chevalière au symbole nordique','chevaliere',0,['20220603_122732','20220603_122757']),
 ('Bague filigrane','bague',0,['20240502_101217','20240502_101248']),
 ('Bague bombée, pierre coussin','bague',0,['20250304_101342','20250304_101326']),
 ('Pendentif navette','collier',0,['20221217_160106']),
 ('Bague trois pierres','bague',0,['20241105_112111']),
 ('Bague pièce de monnaie','bague',0,['20211201_102001']),
 ('Large anneau strié','bague',0,['20231010_115334','20231010_115315']),
 ('Duo d’anneaux carrés','bague',0,['20250514_144120']),
 ('Pendentif rond, pierre verte','collier',0,['20230915_151547']),
 ('Bague solitaire ouverte','bague',0,['20220402_094032','20220402_094140','20220402_094114']),
 ('Anneau entrelacé','bague',1,['20220701_103716']),
 ('Bague pierre violette','bague',0,['20231219_171233','20231219_171300']),
 ('Chevalière gravée','chevaliere',0,['20231007_192558']),
 ('Boucles d’oreilles navette','boucles',0,['20250708_172846']),
 ('Bague double rang','bague',1,['20220429_112638']),
 ('Alliance aux entrelacs','bague',0,['20240827_170159']),
 ('Pendentif pièce ancienne','collier',0,['20231026_172929']),
 ('Bague pierre bleu lavande','bague',0,['20240723_174417','20240723_174433']),
 ('Bague disque martelé','bague',0,['20240412_185614']),
 ('Bague jonc, pierre verte','bague',0,['20231222_182646','20231222_182618']),
 ('Chevalière numéro 13','chevaliere',0,['20220622_111942']),
 ('Collier pierre ronde','collier',0,['20211215_135137','20211215_134840']),
 ('Bracelet jonc','bracelet',0,['20250308_145032']),
 ('Anneau, incrustation jaune','bague',0,['20220127_102341']),
 ('Solitaire croisé','bague',0,['20221221_155642']),
 ('Chevalière, plateau sombre','chevaliere',0,['20211028_092906']),
 ('Collier aux motifs ajourés','collier',0,['20220224_094812']),
 ('Bague pièce bombée','bague',1,['20211028_092258']),
 ('Anneau bicolore','bague',0,['20220127_101731']),
]
CATS = [('tout','Tout'),('bague','Bagues'),('chevaliere','Chevalières'),('collier','Colliers et pendentifs'),('bracelet','Bracelets'),('boucles','Boucles d’oreilles'),('orfevrerie','Orfèvrerie')]
N = len(P)
esc = html.escape

NAV = [('creations.html','Créations'),('atelier.html','Atelier'),('magasin.html','Magasin'),('contact.html','Contact')]

def logo(k, cls=''):
    vb = '0 0 702 441' if k == 'complet' else '0 0 702 352'
    return f'<svg class="logo {cls}" viewBox="{vb}" aria-hidden="true"><use href="img/logo.svg#{k}"/></svg>'

def cadre(src, alt, w, h, cls=''):
    return f'<figure class="cadre {cls}"><div class="cadre-vue"><img src="{src}" alt="{esc(alt)}" width="{w}" height="{h}" loading="lazy" decoding="async"></div><i class="cadre-or" aria-hidden="true"></i></figure>'

LD = {"@context":"https://schema.org","@type":"JewelryStore","name":"Maison Goubill","alternateName":"Bijouterie Goubill","telephone":TELH,"email":MAIL,
 "address":{"@type":"PostalAddress","streetAddress":"10 rue Nationale","postalCode":"35150","addressLocality":"Janzé","addressCountry":"FR"},
 "sameAs":[FB],"openingHoursSpecification":[
 {"@type":"OpeningHoursSpecification","dayOfWeek":["Tuesday","Wednesday","Thursday","Friday","Saturday"],"opens":"10:00","closes":"12:30"},
 {"@type":"OpeningHoursSpecification","dayOfWeek":["Tuesday","Wednesday","Friday"],"opens":"14:30","closes":"18:30"},
 {"@type":"OpeningHoursSpecification","dayOfWeek":"Saturday","opens":"14:30","closes":"18:00"}]}

def page(fn, titre, desc, corps, cls='', js=''):
    nav = ''.join(f'<a href="{u}"{" aria-current=page" if u==fn else ""}>{t}</a>' for u,t in NAV)
    ld = f'<script type="application/ld+json">{json.dumps(LD,ensure_ascii=False)}</script>' if fn in ('index.html','contact.html') else ''
    out = f'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(titre)}</title>
<meta name="description" content="{esc(desc)}">
<!-- Maquette : à retirer le jour de la mise en ligne sur le vrai domaine -->
<meta name="robots" content="noindex">
<meta property="og:title" content="{esc(titre)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:image" content="https://gabyaillet.github.io/port/jenze/img/partage-3.jpg"><meta property="og:locale" content="fr_FR">
<meta name="theme-color" content="#0a0a0a">
<link rel="icon" href="img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/caslon.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/albert.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/style.css?v=3">
<script>document.documentElement.classList.add("js")</script>
{ld}</head>
<body class="{cls}">
<a class="saut" href="#contenu">Aller au contenu</a>
<header class="tete" id="tete">
  <a class="tete-logo" href="index.html" aria-label="Maison Goubill, accueil">{logo('court')}</a>
  <button class="tete-menu" type="button" aria-expanded="false" aria-controls="nav"><span>Menu</span></button>
  <nav class="tete-nav" id="nav" aria-label="Navigation principale">{nav}<a class="nav-tel" href="tel:{TELH}">{TEL}</a></nav>
</header>
<main id="contenu">
{corps}
</main>
<footer class="pied">
  <div class="pied-cols">
    <nav aria-label="Collections"><h2>Créations</h2>{''.join(f'<a href="creations.html#{k}">{t}</a>' for k,t in CATS[1:])}</nav>
    <nav aria-label="La maison"><h2>La maison</h2><a href="atelier.html">L’atelier</a><a href="magasin.html">Le magasin</a><a href="magasin.html#horlogerie">Horlogerie</a><a href="contact.html">Contact</a><a href="{FB}" target="_blank" rel="noopener">Facebook</a></nav>
    <div><h2>Nous trouver</h2><a href="{MAP}" target="_blank" rel="noopener">10 rue Nationale, 35150 Janzé</a><a href="tel:{TELH}">{TEL}</a><a href="mailto:{MAIL}">{MAIL}</a></div>
    <a class="pied-logo" href="index.html" aria-label="Maison Goubill, accueil">{logo('complet')}</a>
  </div>
  <svg class="pied-nom" viewBox="0 0 4212 570" aria-hidden="true">{''.join(f'<path fill-rule="evenodd" d="{d}"/>' for d in L['goubill'])}</svg>
  <p class="pied-bas"><span>Artisan orfèvre bijoutier</span><a href="mentions-legales.html">Mentions légales et confidentialité</a></p>
</footer>
<script src="js/site.js?v=3" defer></script>{js}
</body>
</html>
'''
    open(os.path.join(ROOT, fn), 'w', encoding='utf-8').write(out)

HORAIRES = [('Lundi',1,'Fermé'),('Mardi',2,'10h – 12h30, 14h30 – 18h30'),('Mercredi',3,'10h – 12h30, 14h30 – 18h30'),('Jeudi',4,'10h – 12h30'),('Vendredi',5,'10h – 12h30, 14h30 – 18h30'),('Samedi',6,'10h – 12h30, 14h30 – 18h'),('Dimanche',0,'Fermé')]
TABLE = '<table class="horaires"><caption class="sr">Horaires d’ouverture</caption><tbody>' + ''.join(f'<tr data-j="{j}"><th scope="row">{n}</th><td>{h}</td></tr>' for n,j,h in HORAIRES) + '</tbody></table>'

L = json.load(open(os.path.join(ROOT, '_source', 'lettres.json')))

def plein(img, alt, titre, texte, lien, txt, cls='', ident=''):
    return f'''<section class="plein {cls}"{f' id="{ident}"' if ident else ''}>
  <div class="plein-img"><img srcset="img/{img}-m.webp 900w, img/{img}.webp 2000w" sizes="(max-width:800px) 180vw, 100vw" src="img/{img}.webp" alt="{esc(alt)}" loading="lazy" decoding="async"></div>
  <div class="plein-txt"><h2>{titre}</h2><p>{texte}</p><a class="bouton" href="{lien}">{txt}</a></div>
</section>'''
def banniere(img, titre, texte):
    return f'''<section class="plein banniere">
  <div class="plein-img"><img srcset="img/{img}-m.webp 900w, img/{img}.webp 2000w" sizes="(max-width:800px) 180vw, 100vw" src="img/{img}.webp" alt="" fetchpriority="high" decoding="async"></div>
  <div class="plein-txt"><h1>{titre}</h1><p>{texte}</p></div>
</section>'''
GESTES = [('strier','Strier','Des lignes tracées une à une pour accrocher la lumière.'),
 ('marteler','Marteler','La surface garde l’empreinte de chaque coup de marteau.'),
 ('ajourer','Ajourer','Le métal s’ouvre et devient dentelle.'),
 ('sertir','Sertir','Les griffes tiennent la pierre et laissent passer le jour.'),
 ('perler','Perler','Une suite de petites perles de métal souligne le bord.')]
def gestes(titre):
    return f'''<section class="gestes"><div class="tete-section"><h2>{titre}</h2><p>De très près, sur des pièces passées par la maison.</p></div>
  <ul class="panneaux">''' + ''.join(f'<li class="{"actif" if i==2 else ""}" tabindex="0"><img src="img/g-{k}.webp" alt="" loading="lazy" decoding="async"><div><h3>{t}</h3><p>{d}</p></div></li>' for i,(k,t,d) in enumerate(GESTES)) + '</ul></section>'
MESURE = plein('b-mesure','Bague en or à grande pierre claire, réalisée sur mesure','Le prochain, c’est le vôtre.','Venez avec une idée, une pierre ou un bijou de famille. On imagine la suite ensemble.','contact.html','Parler de votre projet','gauche')
ORFEVRE = plein('b-orfevrerie','Hérisson en orfèvrerie réalisé sur mesure','Du métal brut au hérisson.','L’orfèvre travaille l’or, l’argent et les métaux précieux. Un objet, un cadeau de baptême, un hérisson&nbsp;: tout part de la même matière.','contact.html','Demander une pièce','','orfevrerie')
VISITE = f'''<section class="visite">
  <div class="visite-img"><img src="img/helene-erwan.webp" alt="Hélène et Erwan Goubill dans leur bijouterie de Janzé" width="794" height="565" loading="lazy" decoding="async"></div>
  <div class="visite-txt">
    <h2>Hélène et Erwan vous attendent.</h2>
    <p class="etat" data-etat hidden></p>
    <p class="adresse">10 rue Nationale, 35150 Janzé</p>
    {TABLE}
    <p class="liens"><a class="bouton" href="{MAP}" target="_blank" rel="noopener">Itinéraire</a><a class="lien" href="contact.html">Nous écrire</a></p>
  </div>
</section>'''

# ---------- Accueil ----------
def lettres(k, vb, ech=''):
    return f'<svg class="ouv-{k}" viewBox="{vb}" aria-hidden="true">' + ''.join(f'<g style="--n:{i}"><path fill-rule="evenodd" d="{d}"/></g>' for i, d in enumerate(L[k])) + '</svg>'

VIT = [('ouv','Bague octogonale, pierre verte',''),
 ('20220805_160818','Bague architecture','Réalisée sur mesure à l’atelier.'),
 ('20220409_183804','Hérisson en orfèvrerie','Réalisé sur mesure à l’atelier.'),
 ('20250725_122106','Bracelet multicolore','Une ligne de pierres, toutes différentes.')]
imgs = f"""<div class="vit-img" data-i="0"><div class="vit-double"><img class="ouv-fond" srcset="img/ouv-fond-m.webp 1000w, img/ouv-fond.webp 1600w" sizes="(max-width:800px) 120vw, 78vw" src="img/ouv-fond.webp" alt="" width="1600" height="1600" decoding="async"><img class="ouv-bague" srcset="img/ouv-bague-m.webp 1200w, img/ouv-bague-1700.webp 1700w, img/ouv-bague.webp 2400w" sizes="(max-width:800px) 200vw, 110vw" src="img/ouv-bague.webp" alt="Bague octogonale en or, sertie d’une pierre verte" width="2400" height="2400" fetchpriority="high" decoding="async"></div></div>"""
for i,(f,t,d) in enumerate(VIT):
    if i: imgs += f'<div class="vit-img" data-i="{i}"><img src="img/bijoux/{f}.webp" alt="{esc(t)}" width="1100" height="1100" decoding="async"></div>'
txts = ''.join(f'<div class="vit-txt vit-piece" data-i="{i}"><img src="img/d-{i+1}.webp" alt="" width="900" height="600" decoding="async"><div><h2>{t}</h2><p>{d}</p><a class="lien" href="creations.html#bijou-{next(k for k,q in enumerate(P) if f in q[3])}">Voir ce bijou</a></div></div>' for i,(f,t,d) in enumerate(VIT) if i)

COLL = [('bague','Bagues','c-bagues'),('collier','Colliers et pendentifs','c-colliers'),('chevaliere','Chevalières','c-chevalieres'),('boucles','Boucles d’oreilles','c-boucles'),('bracelet','Bracelets','c-bracelets'),('orfevrerie','Orfèvrerie','c-orfevrerie')]
coll = ''.join(f'<a class="coll {k}" href="{"magasin.html#orfevrerie" if k=="orfevrerie" else "creations.html#"+k}"><img src="img/{s}.webp" alt="" loading="lazy" decoding="async"><span>{t}</span></a>' for k,t,s in COLL)
SEL = [9,10,12,15,11,19,3,21]
def carte(i, cls=''):
    n,_,m,ph = P[i]
    return f'<a class="carte" href="creations.html#bijou-{i}"><span class="carte-img"><img src="img/bijoux/{ph[0]}-s.webp" alt="" width="560" height="560" loading="lazy" decoding="async"></span><span class="carte-nom">{n}</span></a>'

METIERS = [('Bijouterie','Des bijoux modernes ou classiques, en or, en argent, en cuir ou en acier.','magasin.html'),
 ('Joaillerie','Bagues, pendentifs et boucles où la pierre tient le premier rôle.','creations.html'),
 ('Création','Une pièce unique, imaginée avec vous et réalisée sur mesure.','atelier.html#creation'),
 ('Réparation','Un bijou abîmé ou cassé retrouve son éclat dans notre atelier.','atelier.html#reparation'),
 ('Horlogerie','Des montres au design intemporel, dans un esprit chic et technique.','magasin.html#horlogerie'),
 ('Orfèvrerie','L’or et l’argent travaillés en objets et en art de la table.','magasin.html#orfevrerie')]
met = lambda l: '<ul>' + ''.join(f'<li><a href="{u}"><h3>{n}</h3><p>{d}</p></a></li>' for n,d,u in l) + '</ul>'

page('index.html','Maison Goubill, artisan orfèvre bijoutier à Janzé','Bijouterie, création sur mesure, réparation, horlogerie et orfèvrerie à Janzé. Erwan Goubill, Meilleur Ouvrier de France 2015, et Hélène vous accueillent.',f"""
<section class="vitrine" id="vitrine">
  <div class="vit-fixe">
    <div class="ouv-nom" role="img" aria-label="Maison Goubill">{lettres('maison','0 0 1620 240')}{lettres('goubill','0 0 4212 570')}</div>
    <div class="vit-scene">
      <div class="vit-images">{imgs}</div>
      <i class="vit-blanc" aria-hidden="true"></i><i class="vit-or" aria-hidden="true"></i><i class="vit-fil" aria-hidden="true"></i>
    </div>
    <div class="vit-lignes" aria-hidden="true"><i class="h"></i><i class="h"></i><i class="v"></i><i class="v"></i></div>
    <div class="ouv-bas">
      <p>Artisan orfèvre bijoutier à&nbsp;Janzé, Meilleur Ouvrier de&nbsp;France.</p>
      <a class="bouton" href="creations.html">Voir les créations</a>
    </div>
    <div class="vit-textes">
      <div class="vit-txt vit-titre" data-i="0">
        <h1>Un bijou qui n’existe pas encore.</h1>
        <p>Dessiné avec vous, fabriqué dans notre atelier de Janzé.</p>
        <p class="liens"><a class="bouton" href="contact.html">Parler de votre projet</a></p>
      </div>
      {txts}
    </div>
  </div>
</section>
<section class="collections">
  <div class="tete-section"><h2>Les créations</h2><a class="lien" href="creations.html">Voir les {N} pièces</a></div>
  <div class="mosaique">{coll}</div>
</section>
<section class="moitie">
  <div class="moitie-img"><img src="img/erwan-atelier.webp" alt="Erwan Goubill à son établi" width="794" height="565" loading="lazy" decoding="async"></div>
  <div class="moitie-txt"><img class="signe" src="img/mof.webp" alt="Signature des Meilleurs Ouvriers de France" width="240" height="402" loading="lazy">
    <h2>Fait ici, de la main d’Erwan.</h2><p>Meilleur Ouvrier de France en 2015, Erwan Goubill crée et répare vos bijoux dans l’atelier installé au cœur de la boutique.</p><a class="bouton" href="atelier.html">Entrer dans l’atelier</a></div>
</section>
{gestes('Les gestes de l’orfèvre')}
{ORFEVRE}
<section class="selection"><div class="tete-section"><h2>À voir de près</h2><a class="lien" href="creations.html">Toutes les créations</a></div><div class="cartes">{''.join(carte(i) for i in SEL)}</div></section>
<section class="metiers" data-clair>
  <h2>Six métiers,<br>une seule adresse.</h2>
  <div class="met-grille">{met(METIERS[:3])}<div class="met-bague"><img src="img/metiers-bague.webp" alt="Bague carrée en or, pierre verte" width="1500" height="859" loading="lazy" decoding="async"></div>{met(METIERS[3:])}</div>
</section>
{MESURE}
{VISITE}""",'accueil')

# ---------- Créations ----------
tuiles = ''
for i,(n,c,m,ph) in enumerate(P):
    two = f'<img class="dos" data-src="img/bijoux/{ph[1]}-s.webp" alt="" decoding="async">' if len(ph)>1 else ''
    tuiles += f'<li data-cat="{c}"{" class=grand-format" if i in (0,17,34) else ""}><button type="button" data-i="{i}"><span class="tuile"><img src="img/bijoux/{ph[0]}{"" if i in (0,17,34) else "-s"}.webp" alt="" width="560" height="560" {"loading=lazy " if i>5 else ""}decoding="async">{two}</span><span class="tuile-nom">{n}</span>{"<span class=tuile-mesure>Sur mesure</span>" if m else ""}</button></li>'
filtres = ''.join(f'<button type="button" data-f="{k}" aria-pressed="{"true" if k=="tout" else "false"}">{t}</button>' for k,t in CATS)
data = json.dumps([{'n':n,'m':m,'p':ph} for n,c,m,ph in P],ensure_ascii=False,separators=(',',':'))
page('creations.html','Créations, Maison Goubill à Janzé','Bagues, chevalières, pendentifs et pièces d’orfèvrerie photographiés à la bijouterie Goubill, à Janzé.',f'''
{banniere('b-creations','Les créations',f'{N} pièces, de la bague sur mesure au hérisson en orfèvrerie. Touchez un bijou pour le voir de près.')}
<div class="filtres" role="group" aria-label="Filtrer les créations">{filtres}</div>
<ul class="grille" id="grille">{tuiles}</ul>
{MESURE}
<dialog class="loupe" id="loupe" aria-label="Bijou en détail">
  <button class="loupe-fermer" type="button">Fermer</button>
  <div class="loupe-vue"><img alt=""></div>
  <div class="loupe-bas"><h2></h2><p class="loupe-mesure">Réalisé sur mesure</p><div class="loupe-angles"></div>
  <a class="lien" href="contact.html">Demander un bijou dans cet esprit</a>
  <div class="loupe-nav"><button type="button" data-d="-1">Précédent</button><button type="button" data-d="1">Suivant</button></div></div>
</dialog>
<script type="application/json" id="pieces">{data}</script>''','creations')

# ---------- Atelier ----------
ang = ['20240903_175900','20240903_175811','20240903_175750']
page('atelier.html','Atelier, réparation et création de bijoux à Janzé, Maison Goubill','Réparation et création de bijoux sur mesure dans l’atelier d’Erwan Goubill, Meilleur Ouvrier de France, à Janzé.',f'''
<section class="moitie haute">
  <div class="moitie-img"><img src="img/erwan-atelier.webp" alt="Erwan Goubill à son établi, en train de travailler un bijou" width="794" height="565"></div>
  <div class="moitie-txt"><img class="signe" src="img/mof.webp" alt="Signature des Meilleurs Ouvriers de France" width="240" height="402"><h1>L’atelier est dans la boutique.</h1><p>Erwan Goubill, Meilleur Ouvrier de France 2015, crée et répare vos bijoux sur place.</p><a class="bouton" href="contact.html">Parler de votre projet</a></div>
</section>
{gestes('Cinq gestes, vus de près')}
<section class="moitie inverse" id="reparation">
  <div class="moitie-img"><img src="img/b-reparation.webp" alt="Bague ouverte en or, pierre claire" loading="lazy" decoding="async"></div>
  <div class="moitie-txt"><h2>Réparation</h2><p class="grand">Raviver l’éclat d’un bijou, c’est lui donner une seconde vie.</p><p>Attaches de boucles d’oreilles à retendre, pierres dont il faut contrôler le maintien, bijou cassé ou terni par les années&nbsp;: apportez-le, on le regarde avec vous.</p><a class="bouton" href="tel:{TELH}">Appeler le {TEL}</a></div>
</section>
<section class="angles" id="creation">
  <div class="angles-fixe">
    <div class="angles-vue">{''.join(f'<img src="img/bijoux/{a}.webp" alt="{"Bague oiseau vue sous plusieurs angles" if k==0 else ""}" width="1100" height="1100" decoding="async">' for k,a in enumerate(ang))}</div>
    <div class="angles-texte"><h2>Création</h2><p class="grand">Une pièce unique, pensée sous tous les angles.</p><p>Venez nous rencontrer avec une idée, une pierre ou simplement une envie. On imagine votre bijou ensemble, puis on le fabrique ici.</p><p class="liens"><a class="bouton" href="contact.html">Parler de votre projet</a><a class="lien" href="creations.html">Voir les créations</a></p></div>
  </div>
</section>
{MESURE}
{VISITE}''','atelier')

# ---------- Magasin ----------
def marques(l): return '<ul class="marques">' + ''.join(f'<li><img src="img/marque-{f}.webp" alt="{n}" width="324" height="200" loading="lazy"></li>' for f,n in l) + '</ul>'
page('magasin.html','Magasin, bijoux, montres et orfèvrerie à Janzé, Maison Goubill','Madilar, Elsa Lee, Bangle Up, Les Néréides, Lip, Pierre Lannier, Casio : les marques à découvrir à la bijouterie Goubill, à Janzé.',f'''
{banniere('b-magasin','Au magasin','Des collections renouvelées toute l’année, à essayer sur place, au 10 rue Nationale.')}
<div data-clair><section class="rayon">
  <div class="rayon-txt"><h2>Bijouterie</h2><p>Pour elle, pour lui, en or, en argent, en cuir ou en acier. Une sélection de marques créatives, choisies par Hélène et Erwan.</p></div>
  {marques([('madilar','Madilar'),('elsa','Elsa Lee'),('bangle','Bangle Up'),('nereides','Les Néréides'),('marcel','Marcel Robbez Masson'),('isab','Isa B'),('lucas','Lucas Lucor'),('flowers','Flowersforzoé')])}
</section>
<section class="rayon" id="horlogerie">
  <div class="rayon-txt"><h2>Horlogerie</h2><p>De la montre pour le travail à la montre pour le style.</p></div>
  {marques([('lip','Lip'),('lannier','Pierre Lannier'),('casio','Casio')])}
</section></div>
{ORFEVRE}
{VISITE}''','magasin')

# ---------- Contact ----------
page('contact.html','Contact et horaires, Maison Goubill, bijouterie à Janzé',f'10 rue Nationale, 35150 Janzé. Téléphone {TEL}. Horaires, itinéraire et formulaire de contact de la bijouterie Goubill.',f'''
<section class="contact">
  <div class="contact-img"><img src="img/b-reparation.webp" alt="" decoding="async"></div>
  <div class="contact-infos">
    <h1>Parlons de votre bijou.</h1>
    <p class="etat" data-etat hidden></p>
    <p class="contact-direct"><a href="tel:{TELH}">{TEL}</a><a href="mailto:{MAIL}">{MAIL}</a><a href="{MAP}" target="_blank" rel="noopener">10 rue Nationale, 35150 Janzé</a></p>
  </div>
  <form class="formulaire" id="formulaire" data-mail="{MAIL}" novalidate>
    <label>Nom<input name="nom" autocomplete="name" required></label>
    <label>E-mail<input name="email" type="email" autocomplete="email" required></label>
    <label>Téléphone <small>(facultatif)</small><input name="tel" type="tel" autocomplete="tel"></label>
    <label>Votre message<textarea name="message" rows="6" required></textarea></label>
    <p class="form-note">Le bouton ouvre votre messagerie avec le message déjà rempli. Rien n’est enregistré sur ce site.</p>
    <p class="form-erreur" role="alert" hidden></p>
    <button class="bouton" type="submit">Préparer mon e-mail</button>
    <p class="form-ok" role="status" hidden>Votre messagerie s’ouvre. Si rien ne se passe, écrivez-nous à <a href="mailto:{MAIL}">{MAIL}</a>.</p>
  </form>
</section>
{VISITE}''','contact-page')

# ---------- Mentions ----------
page('mentions-legales.html','Mentions légales et confidentialité, Maison Goubill','Mentions légales et politique de confidentialité du site de la bijouterie Goubill, à Janzé.',f'''
<section class="legal"><h1>Mentions légales et confidentialité</h1>
<h2>Éditeur</h2><p>Bijouterie Goubill, 10 rue Nationale, 35150 Janzé. Téléphone&nbsp;: {TEL}. E-mail&nbsp;: {MAIL}.<br>Directeur de la publication&nbsp;: Bijouterie Goubill.</p>
<h2>Conception</h2><p>Obtura Studio.</p>
<h2>Hébergement</h2><p>Version de présentation hébergée par GitHub Pages (GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis).</p>
<h2>Propriété intellectuelle</h2><p>Les textes, photographies, marques et logos présents sur ce site appartiennent à la Bijouterie Goubill ou à leurs propriétaires respectifs. Toute reproduction sans autorisation écrite est interdite.</p>
<h2>Données personnelles</h2><p>Ce site n’enregistre aucune donnée. Le formulaire de contact prépare un message dans votre propre messagerie&nbsp;: les informations que vous envoyez (nom, e-mail, téléphone, message) sont reçues par la Bijouterie Goubill et servent uniquement à vous répondre. Vous pouvez demander à les consulter, les corriger ou les supprimer en écrivant à {MAIL}. En cas de désaccord, vous pouvez saisir la CNIL (cnil.fr).</p>
<h2>Cookies</h2><p>Ce site ne dépose aucun cookie et n’utilise aucun outil de mesure d’audience.</p>
<h2>Démarchage et litiges</h2><p>Vous pouvez vous inscrire gratuitement sur la liste d’opposition au démarchage téléphonique (bloctel.gouv.fr). En cas de litige non résolu à l’amiable, vous pouvez demander à la Bijouterie Goubill les coordonnées du médiateur de la consommation compétent. Le droit français s’applique.</p>
</section>''','legal-page')
print('ok', N, 'pièces')
