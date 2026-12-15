// Rend chaque affiche de affiches.html en PNG dans rendu/
const { chromium } = require('playwright');
const path = require('path');
require('fs').mkdirSync(path.join(__dirname, 'rendu'), { recursive: true });
// lancer deux fois : les images du journal réutilisent les affiches du premier passage
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
  await p.goto('file://' + path.resolve(__dirname, 'affiches.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  for (const el of await p.$$('.p')) {
    const id = await el.getAttribute('id');
    await el.screenshot({ path: path.join(__dirname, 'rendu', id + '.png') });
  }
  await b.close();
})();
