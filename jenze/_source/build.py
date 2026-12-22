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
HORS = {'20220127_101731','20220402_094114','20220402_094140','20221221_155642'}  # photos trop justes pour être détourées
P = [(n,c,m,[f for f in ph if f not in HORS]) for n,c,m,ph in P]
P = [p for p in P if p[3]]
PENDUS = {'20221217_160355','20230613_161147','20221217_160106','20231026_172929','20211215_135137','20211215_134840','20220224_094812'}  # la chaîne sort par le haut
TAILLES = json.load(open(os.path.join(ROOT, '_source', 'tailles.json')))
N = len(P)
esc = html.escape

NAV = [('creations.html','Créations'),('atelier.html','Atelier'),('magasin.html','Magasin'),('contact.html','Contact')]


def logo(k, cls=''):
    vb = '0 0 702 441' if k == 'complet' else '0 0 702 352'
    return f'<svg class="logo {cls}" viewBox="{vb}" aria-hidden="true"><use href="img/logo.svg?v=4#{k}"/></svg>'

def idx(f): return next(i for i, p in enumerate(P) if f in p[3])
def bijou(f, alt='', cls='', sizes='', tot=False):
    """Un bijou détouré, avec son ombre."""
    w, h = TAILLES[f]
    pend = ' pend' if f in PENDUS else ''
    charge = 'fetchpriority="high"' if tot else 'loading="lazy"'
    src = f'srcset="img/bijoux/{f}-s.webp 640w, img/bijoux/{f}.webp 1400w" sizes="{sizes}" ' if sizes else ''
    return f'<span class="bijou{pend} {cls}" style="--r:{w/h:.3f}"><img {src}src="img/bijoux/{f}{"" if sizes else "-s"}.webp" alt="{esc(alt)}" width="{w}" height="{h}" {charge} decoding="async"></span>'

LD = {"@context":"https://schema.org","@type":"JewelryStore","name":"Maison Goubill","alternateName":"Bijouterie Goubill","telephone":TELH,"email":MAIL,
 "address":{"@type":"PostalAddress","streetAddress":"10 rue Nationale","postalCode":"35150","addressLocality":"Janzé","addressCountry":"FR"},
 "sameAs":[FB],"openingHoursSpecification":[
 {"@type":"OpeningHoursSpecification","dayOfWeek":["Tuesday","Wednesday","Thursday","Friday","Saturday"],"opens":"10:00","closes":"12:30"},
 {"@type":"OpeningHoursSpecification","dayOfWeek":["Tuesday","Wednesday","Friday"],"opens":"14:30","closes":"18:30"},
 {"@type":"OpeningHoursSpecification","dayOfWeek":"Saturday","opens":"14:30","closes":"18:00"}]}


def page(fn, titre, desc, corps, cls=''):
    lien = lambda u, t: f'<a href="{u}"{" aria-current=page" if u == fn else ""}>{t}</a>'
    ld = f'<script type="application/ld+json">{json.dumps(LD,ensure_ascii=False)}</script>\n' if fn in ('index.html','contact.html') else ''
    out = f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(titre)}</title>
<meta name="description" content="{esc(desc)}">
<!-- Maquette : à retirer le jour de la mise en ligne sur le vrai domaine -->
<meta name="robots" content="noindex">
<meta property="og:title" content="{esc(titre)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:image" content="https://gabyaillet.github.io/port/jenze/img/partage-4.jpg"><meta property="og:locale" content="fr_FR">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/tenor.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/albert.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/style.css?v=4">
<script>document.documentElement.classList.add("js")</script>
{ld}</head>
<body class="{cls}">
<a class="saut" href="#contenu">Aller au contenu</a>
<header class="tete" id="tete">
  <a class="tete-logo" href="index.html" aria-label="Maison Goubill, accueil">{logo('court')}</a>
  <button class="tete-menu" type="button" aria-expanded="false" aria-controls="nav"><span>Menu</span></button>
  <nav class="tete-nav" id="nav" aria-label="Navigation principale"><div>{lien('creations.html','Créations')}{lien('atelier.html','Atelier')}</div><div>{lien('magasin.html','Magasin')}{lien('contact.html','Contact')}</div></nav>
</header>
<main id="contenu">
{corps}
</main>
<footer class="pied">
  <a class="pied-logo" href="index.html" aria-label="Maison Goubill, accueil">{logo('complet')}</a>
  <nav aria-label="Collections"><h2>Créations</h2>{''.join(f'<a href="creations.html#{k}">{t}</a>' for k,t in CATS[1:])}</nav>
  <nav aria-label="La maison"><h2>La maison</h2><a href="atelier.html">L’atelier</a><a href="magasin.html">Le magasin</a><a href="magasin.html#horlogerie">Horlogerie</a><a href="contact.html">Contact</a><a href="{FB}" target="_blank" rel="noopener">Facebook</a></nav>
  <div><h2>Nous trouver</h2><a href="{MAP}" target="_blank" rel="noopener">10 rue Nationale<br>35150 Janzé</a><a href="tel:{TELH}">{TEL}</a><a href="mailto:{MAIL}">{MAIL}</a></div>
  <p class="pied-bas"><span>Artisan orfèvre bijoutier à Janzé</span><a href="mentions-legales.html">Mentions légales et confidentialité</a></p>
</footer>
<script src="js/site.js?v=4" defer></script>
</body>
</html>
"""
    open(os.path.join(ROOT, fn), 'w', encoding='utf-8').write(out)

HORAIRES = [('Lundi',1,'Fermé'),('Mardi',2,'10h – 12h30, 14h30 – 18h30'),('Mercredi',3,'10h – 12h30, 14h30 – 18h30'),('Jeudi',4,'10h – 12h30'),('Vendredi',5,'10h – 12h30, 14h30 – 18h30'),('Samedi',6,'10h – 12h30, 14h30 – 18h'),('Dimanche',0,'Fermé')]
TABLE = '<table class="horaires"><caption class="sr">Horaires d’ouverture</caption><tbody>' + ''.join(f'<tr data-j="{j}"><th scope="row">{n}</th><td>{h}</td></tr>' for n,j,h in HORAIRES) + '</tbody></table>'


MESURE = f"""<section class="mesure">
  {bijou('20220805_160818','Bague en or à grande pierre claire, réalisée sur mesure','', '(max-width:800px) 80vw, 46vw')}
  <div class="mesure-txt"><h2>Le prochain, c’est le vôtre.</h2><p>Venez avec une idée, une pierre ou un bijou de famille. On imagine la suite ensemble.</p><a class="bouton clair" href="contact.html">Parler de votre projet</a></div>
</section>"""
VISITE = f"""<section class="visite">
  <figure class="plaque"><img src="img/helene-erwan-c.webp" alt="Hélène et Erwan Goubill dans leur bijouterie de Janzé" width="794" height="565" loading="lazy" decoding="async"></figure>
  <div class="visite-txt">
    <h2>Hélène et Erwan vous attendent.</h2>
    <p class="etat" data-etat hidden></p>
    {TABLE}
    <p class="adresse">10 rue Nationale, 35150 Janzé</p>
    <p class="liens"><a class="bouton" href="{MAP}" target="_blank" rel="noopener">Itinéraire</a><a class="lien" href="tel:{TELH}">{TEL}</a></p>
  </div>
</section>"""
def tuile(f, nom, href, cls='', sizes='(max-width:800px) 46vw, 24vw'):
    return f'<a class="piece {cls}" href="{href}"><span class="fond">{bijou(f, "", "", sizes)}</span><span class="piece-nom">{nom}</span></a>'

# ---------- Accueil ----------
VIT = [('orange','20240216_162757',None),
 ('perle','20241210_155301',('Bague octogonale','Une pierre verte, deux rangs de perles de métal.')),
 ('pierre','20220622_165827',('Bague ajourée','Des fils croisés autour d’une pierre rouge.')),
 ('orange','20220409_183804',('Hérisson en orfèvrerie','Réalisé sur mesure, pointe après pointe.'))]
vit = ''
for i,(c,f,t) in enumerate(VIT):
    if t: txt = f'<h2>{t[0]}</h2><p>{t[1]}</p><a class="bouton{" clair" if c=="orange" else ""}" href="creations.html#bijou-{idx(f)}">Voir ce bijou</a>'
    else: txt = '<h1>Un bijou qui n’existe pas encore.</h1><p>Dessiné avec vous, fabriqué dans notre atelier de Janzé.</p><a class="bouton clair" href="contact.html">Parler de votre projet</a>'
    vit += f'<div class="vue {c}" data-i="{i}"><div class="vue-in"><div class="vue-txt">{txt}</div>{bijou(f, P[idx(f)][0], "", "(max-width:800px) 88vw, 50vw", i==0)}</div></div>'
mot = lambda f: f'<span class="mot-bijou">{bijou(f)}</span>'
COLL = [('bague','Bagues','20240323_110558','perle'),('collier','Colliers et pendentifs','20221217_160355','orange'),('chevaliere','Chevalières','20231223_190711','pierre'),
 ('orfevrerie','Orfèvrerie','20220409_183804','pierre'),('boucles','Boucles d’oreilles','20250708_172846','perle'),('bracelet','Bracelets','20250725_122106','orange')]
coll = ''.join(f'<a class="coll {c}" href="creations.html#{k}">{bijou(f,"","","(max-width:800px) 46vw, 30vw")}<span>{t}</span></a>' for k,t,f,c in COLL)
SEL = ['20241105_112042','20220805_160818','20240903_175900','20231219_171233','20240502_101217']
sel = ''.join(tuile(f, P[idx(f)][0], f'creations.html#bijou-{idx(f)}', 'grande' if i==0 else '', '(max-width:800px) 90vw, 46vw' if i==0 else '(max-width:800px) 46vw, 24vw') for i,f in enumerate(SEL))
SERV = [('Création','Une pièce unique, imaginée avec vous et réalisée sur mesure.','atelier.html#creation'),
 ('Réparation','Un bijou abîmé ou cassé retrouve son éclat dans notre atelier.','atelier.html#reparation'),
 ('Orfèvrerie','L’or et l’argent travaillés en objets et en art de la table.','magasin.html#orfevrerie'),
 ('Horlogerie','De la montre pour le travail à la montre pour le style.','magasin.html#horlogerie')]
serv = ''.join(f'<a href="{u}"><h3>{n}</h3><p>{d}</p></a>' for n,d,u in SERV)

page('index.html','Maison Goubill, artisan orfèvre bijoutier à Janzé','Bijouterie, création sur mesure, réparation, horlogerie et orfèvrerie à Janzé. Erwan Goubill, Meilleur Ouvrier de France 2015, et Hélène vous accueillent.',f"""
<section class="vitrine" id="vitrine"><div class="vit-fixe">{vit}<i class="vit-fil" aria-hidden="true"></i></div></section>
<section class="phrase"><p>Des bagues {mot('20231221_190141')} dessinées pour vous, des bijoux {mot('20240723_174417')} qui reprennent vie, et un Meilleur Ouvrier de&nbsp;France {mot('20240412_185614')} à&nbsp;l’établi.</p></section>
<section class="collections" aria-label="Collections">{coll}</section>
<section class="duo">
  <figure class="plaque"><img src="img/erwan-atelier-c.webp" alt="Erwan Goubill à son établi" width="794" height="565" loading="lazy" decoding="async"></figure>
  <div class="duo-txt"><h2>Fait ici, de la main d’Erwan.</h2><p>Meilleur Ouvrier de France en 2015, Erwan Goubill crée et répare vos bijoux dans l’atelier installé au cœur de la boutique.</p><a class="bouton" href="atelier.html">Entrer dans l’atelier</a><img class="signe" src="img/mof-s.webp" alt="Signature des Meilleurs Ouvriers de France" width="240" height="402" loading="lazy"></div>
</section>
<section class="selection"><div class="titre"><h2>À voir de près</h2><a class="lien" href="creations.html">Voir les {N} pièces</a></div><div class="sel">{sel}</div></section>
<section class="services"><h2>Ce que nous faisons</h2><div>{serv}</div></section>
{MESURE}
{VISITE}""",'accueil')

# ---------- Créations ----------
FORTES = {3:'orange',10:'pierre',17:'orange',24:'pierre',31:'orange',38:'pierre'}
tuiles = ''
for i,(n,c,m,ph) in enumerate(P):
    dos = f'<img class="dos" data-src="img/bijoux/{ph[1]}-s.webp" alt="" decoding="async">' if len(ph)>1 else ''
    tuiles += f'<li data-cat="{c}"><button class="piece" type="button" data-i="{i}"><span class="fond {FORTES.get(i,"")}{" retour" if dos else ""}">{bijou(ph[0], tot=i<4)}{dos}</span><span class="piece-nom">{n}</span>{"<small>Sur mesure</small>" if m else ""}</button></li>'
filtres = ''.join(f'<button type="button" data-f="{k}" aria-pressed="{"true" if k=="tout" else "false"}">{t}</button>' for k,t in CATS)
data = json.dumps([{'n':n,'m':m,'p':ph} for n,c,m,ph in P],ensure_ascii=False,separators=(',',':'))
page('creations.html','Créations, Maison Goubill à Janzé','Bagues, chevalières, pendentifs et pièces d’orfèvrerie photographiés à la bijouterie Goubill, à Janzé.',f"""
<section class="entete"><h1>Les créations</h1><p>{N} pièces passées par la maison, de la bague sur mesure au hérisson en orfèvrerie. Touchez un bijou pour le voir de près.</p></section>
<div class="filtres" role="group" aria-label="Filtrer les créations">{filtres}</div>
<ul class="grille" id="grille">{tuiles}</ul>
{MESURE}
<dialog class="loupe" id="loupe" aria-label="Bijou en détail">
  <button class="loupe-fermer" type="button">Fermer</button>
  <div class="loupe-vue"><img alt=""></div>
  <div class="loupe-bas"><h2></h2><p class="loupe-mesure">Réalisé sur mesure</p><div class="loupe-angles"></div>
  <a class="bouton" href="contact.html">Demander un bijou dans cet esprit</a>
  <div class="loupe-nav"><button type="button" data-d="-1">Précédent</button><button type="button" data-d="1">Suivant</button></div></div>
</dialog>
<script type="application/json" id="pieces">{data}</script>""",'creations')

# ---------- Atelier ----------
ang = ['20240903_175900','20240903_175811','20240903_175750']
page('atelier.html','Atelier, réparation et création de bijoux à Janzé, Maison Goubill','Réparation et création de bijoux sur mesure dans l’atelier d’Erwan Goubill, Meilleur Ouvrier de France, à Janzé.',f"""
<section class="duo haut">
  <figure class="plaque"><img src="img/erwan-atelier-c.webp" alt="Erwan Goubill à son établi, en train de travailler un bijou" width="794" height="565"></figure>
  <div class="duo-txt"><h1>L’atelier est dans la&nbsp;boutique.</h1><p>Erwan Goubill, Meilleur Ouvrier de France 2015, crée et répare vos bijoux sur place.</p><a class="bouton" href="contact.html">Parler de votre projet</a><img class="signe" src="img/mof-s.webp" alt="Signature des Meilleurs Ouvriers de France" width="240" height="402"></div>
</section>
<section class="angles" id="creation">
  <div class="angles-txt"><h2>Une pièce unique, pensée sous tous les angles.</h2><div><p>Venez nous rencontrer avec une idée, une pierre ou simplement une envie. On imagine votre bijou ensemble, puis on le fabrique ici.</p><a class="bouton clair" href="contact.html">Commencer une création</a></div></div>
  <div class="angles-vues">{''.join(bijou(a, 'Bague oiseau vue sous trois angles' if k==0 else '', '', '(max-width:800px) 70vw, 32vw') for k,a in enumerate(ang))}</div>
</section>
<section class="reparer" id="reparation">
  <div class="reparer-img">{bijou('20220701_103716','Anneau entrelacé en or','','(max-width:800px) 80vw, 42vw')}</div>
  <div class="reparer-txt"><h2>Raviver un bijou, c’est lui donner une seconde vie.</h2><ul><li>Attaches de boucles d’oreilles à retendre</li><li>Maintien des pierres à contrôler</li><li>Bijou cassé ou terni par les années</li></ul><p>Apportez-le, on le regarde avec vous.</p><a class="bouton" href="tel:{TELH}">Appeler le {TEL}</a></div>
</section>
{VISITE}""",'atelier')

# ---------- Magasin ----------
def marques(l): return '<ul class="marques">' + ''.join(f'<li><img src="img/marque-{f}.webp" alt="{n}" width="324" height="200" loading="lazy"></li>' for f,n in l) + '</ul>'
page('magasin.html','Magasin, bijoux, montres et orfèvrerie à Janzé, Maison Goubill','Madilar, Elsa Lee, Bangle Up, Les Néréides, Lip, Pierre Lannier, Casio : les marques à découvrir à la bijouterie Goubill, à Janzé.',f"""
<section class="ouverture orange"><div><h1>Au magasin</h1><p>Des collections renouvelées toute l’année, à essayer sur place, au 10&nbsp;rue Nationale.</p></div>{bijou('20250708_172846','Boucles d’oreilles navette','','(max-width:800px) 80vw, 42vw',True)}</section>
<section class="rayon"><div class="rayon-txt"><h2>Bijouterie</h2><p>Pour elle, pour lui, en or, en argent, en cuir ou en acier. Une sélection de marques créatives, choisies par Hélène et Erwan.</p></div>
  {marques([('madilar','Madilar'),('elsa','Elsa Lee'),('bangle','Bangle Up'),('nereides','Les Néréides'),('marcel','Marcel Robbez Masson'),('isab','Isa B'),('lucas','Lucas Lucor'),('flowers','Flowersforzoé')])}</section>
<section class="rayon" id="horlogerie"><div class="rayon-txt"><h2>Horlogerie</h2><p>De la montre pour le travail à la montre pour le style.</p></div>
  {marques([('lip','Lip'),('lannier','Pierre Lannier'),('casio','Casio')])}</section>
<section class="reparer" id="orfevrerie">
  <div class="reparer-img">{bijou('20220409_183804','Hérisson en orfèvrerie réalisé sur mesure','','(max-width:800px) 80vw, 42vw')}</div>
  <div class="reparer-txt"><h2>Orfèvrerie</h2><p>L’orfèvre travaille l’or, l’argent et les métaux précieux. Un objet, un cadeau de baptême, un hérisson&nbsp;: tout part de la même matière.</p><a class="bouton" href="contact.html">Demander une pièce</a></div>
</section>
{VISITE}""",'magasin')

# ---------- Contact ----------
page('contact.html','Contact et horaires, Maison Goubill, bijouterie à Janzé',f'10 rue Nationale, 35150 Janzé. Téléphone {TEL}. Horaires, itinéraire et formulaire de contact de la bijouterie Goubill.',f"""
<section class="contact">
  <div class="contact-infos orange">
    <h1>Parlons de votre bijou.</h1>
    <p class="etat" data-etat hidden></p>
    <p class="contact-direct"><a href="tel:{TELH}">{TEL}</a><a href="mailto:{MAIL}">{MAIL}</a><a href="{MAP}" target="_blank" rel="noopener">10 rue Nationale, 35150 Janzé</a></p>
    {bijou('20240216_162757','','','(max-width:800px) 60vw, 28vw',True)}
  </div>
  <form class="formulaire" id="formulaire" data-mail="{MAIL}" novalidate>
    <label>Nom<input name="nom" autocomplete="name" required></label>
    <label>E-mail<input name="email" type="email" autocomplete="email" required></label>
    <label>Téléphone (facultatif)<input name="tel" type="tel" autocomplete="tel"></label>
    <label>Votre message<textarea name="message" rows="6" required></textarea></label>
    <p class="form-note">Le bouton ouvre votre messagerie avec le message déjà rempli. Rien n’est enregistré sur ce site.</p>
    <p class="form-erreur" role="alert" hidden></p>
    <button class="bouton" type="submit">Préparer mon e-mail</button>
    <p class="form-ok" role="status" hidden>Votre messagerie s’ouvre. Si rien ne se passe, écrivez-nous à <a href="mailto:{MAIL}">{MAIL}</a>.</p>
  </form>
</section>
{VISITE}""",'contact-page')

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
