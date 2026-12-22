# Contribuer à ComebackMH

Merci de votre intérêt pour **ComebackMH** ! Pour préserver la rigueur historique, la sécurité et l'hygiène juridique du dépôt, merci de respecter les 4 règles ci-dessous avant toute Pull Request.

## 1. Hygiène DMCA stricte
- **Ne committez jamais** de fichiers dans `site/` ou `data/` (binaires Flash, images, polices, MP3, MP4 ou profils personnels).
- La CI bloque automatiquement toute PR contenant des fichiers suivis dans `site/` ou `data/`.

## 2. Authenticité historique (2010–2015)
- Ne fabriquez jamais de faux contenus historiques. Toute reconstruction doit être clairement documentée comme telle.
- Dans les coques et modules 2013 (`js/modules/*.js`, `tools/build-index.mjs`), conservez la discipline visuelle d'époque : **zéro `display: flex` / `display: grid`**, zéro framework CSS/JS externe.

## 3. Zéro dépendance & Sécurité
- Le serveur (`server.mjs`) et les outils (`tools/`) utilisent exclusivement la bibliothèque standard **Node.js `>= 20`**.
- Toute donnée utilisateur injectée dans le DOM doit passer par `escHtml()` (`js/shared/utils.js`).

## 4. Vérification avant Pull Request
```bash
npm run doctor
npm run test:ci
# Si vous disposez des assets locaux dans site/ :
npm test
npm run verify
```
