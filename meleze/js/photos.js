/* ==========================================================================
   Mélèze — photothèque
   Chaque entrée est soit un identifiant Unsplash (licence Unsplash : usage
   gratuit, commercial compris), soit un chemin local (ex. "img/lac.webp").
   ➜ Pour mettre de vraies photos de Pralognan, déposez-les dans img/ et
     remplacez simplement `src` ci-dessous : rien d'autre à modifier.
   ========================================================================== */
window.Meleze = window.Meleze || {};

Meleze.photos = {
  hero:    { src: '1506905925346-21bda4d32df4', alt: 'Sommets alpins émergeant d’une mer de nuages' },
  peak:    { src: '1454496522488-7a8e488e8606', alt: 'Sommet enneigé sous un ciel clair' },
  range:   { src: '1464822759023-fed622ff2c3b', alt: 'Chaîne de montagnes au crépuscule' },
  lake:    { src: '1501785888041-af3ef285b470', alt: 'Lac de montagne aux eaux turquoise' },
  forest:  { src: '1441974231531-c6227db76b6e', alt: 'Lumière dorée entre les arbres d’une forêt' },
  mist:    { src: '1470071459604-3b5ec3a7fe05', alt: 'Collines boisées dans la brume du matin' },
  stars:   { src: '1519681393784-d120267933ba', alt: 'Montagne enneigée sous un ciel étoilé' },
  meadow:  { src: '1472214103451-9374bd1c798e', alt: 'Prairie verdoyante et collines au soleil' },
  valley:  { src: '1426604966848-d7adac402bff', alt: 'Vallée de montagne, forêt et falaises' },
  sunbeam: { src: '1469474968028-56623f02e42e', alt: 'Rayons de soleil sur une vallée' },

  // Photos des missions et de l'accueil (Unsplash, originaux de 6000 px). `pos` : cadrage à garder
  sentiers:    { src: '1551632811-561732d1e306', pos: '74% 50%', alt: 'Deux randonneurs sac au dos sur un sentier de montagne' },
  covoiturage: { src: '1520962922320-2038eebab146', pos: '50% 62%', alt: 'Route de montagne bordée de pins, sous des sommets enneigés' },
  marche:      { src: '1533900298318-6b8da08a523e', pos: '34% 50%', alt: 'Étals et cageots d’un marché sous des auvents' },
  melezes:     { src: '1508193638397-1c4234db14d8', pos: '50% 74%', alt: 'Mélèzes dorés au milieu d’une forêt sombre' },
  chemin:      { src: '1533240332313-0db49b459ad6', pos: '50% 78%', alt: 'Randonneur sur un sentier de crête, face aux montagnes' },
};

/** Photo par défaut selon le type (missions créées par les pros). */
Meleze.photos.byType = {
  mobilite: 'covoiturage',
  village: 'marche',
  nature: 'sentiers',
};
