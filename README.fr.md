# Open Profile Card

Une carte de profil à héberger soi-même, pour votre Discord, votre lien de bio ou votre domaine, avec un tableau de bord
complet pour la personnaliser. Sans framework, sans compilation, sans pistage. Elle tourne sur l’offre gratuite de Cloudflare,
ou en local avec Node.js.

*[English version](README.md)*

| | |
|---|---|
| ![Carte violette avec oreilles de lapin et statut](docs/card-1.jpg) | ![Carte rose avec cadres de sakura](docs/card-2.jpg) |
| ![Carte façon terminal](docs/card-3.jpg) | ![Tableau de bord](docs/dashboard.jpg) |

## Obtenir votre carte (sans rien coder, environ 10 minutes)

Il faut deux comptes gratuits : [GitHub](https://github.com/signup) et [Cloudflare](https://dash.cloudflare.com/sign-up). Rien à installer.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/adrien654/open-profile-card-discord)

1. Cliquez sur le bouton ci-dessus et connectez-vous à Cloudflare.
2. Reliez votre compte GitHub quand c’est demandé. Cloudflare y dépose une copie du projet.
3. Donnez un nom court à votre site : il fera partie de son adresse.
4. Dans `OWNER_PASSWORD`, choisissez un mot de passe de **10 caractères ou plus** et notez-le. Laissez le reste tel quel.
5. Lancez le déploiement, attendez la fin, puis ouvrez l’adresse qui se termine par `.workers.dev`.
6. Entrez votre mot de passe et personnalisez votre carte. Tout s’enregistre au fur et à mesure.

Votre carte se trouve à l’adresse de votre site, prête à être partagée. Pour la modifier plus tard, ajoutez `/admin` à la fin.

**En cas de problème**

| Problème | Solution |
|---|---|
| « Accès non configuré » | Le mot de passe manque ou fait moins de 10 caractères. Définissez-le comme expliqué ci-dessous. |
| Mot de passe oublié ou à changer | Dans Cloudflare, ouvrez votre Worker, puis ses réglages, trouvez le secret `OWNER_PASSWORD` dans les variables et secrets, et donnez-lui une nouvelle valeur. |
| La page est introuvable | Patientez quelques minutes : une nouvelle adresse n’est pas toujours prête tout de suite. |
| Je veux mon propre nom de domaine | Ajoutez le domaine à Cloudflare, puis ajoutez-le comme domaine personnalisé dans les réglages de votre Worker. |

Taille maximale : 5 Mo par image, 12 Mo par son, 20 Mo par vidéo, 60 Mo au total. Les grandes photos sont réduites automatiquement.

## Ce que vous pouvez modifier

- **Identité** : photo, pseudo, bio, badges, pronoms, lieu, heure locale, statut façon Discord
- **Cadres** : 23 cadres de photo animés, 11 cadres de carte, 11 formes de photo, ou votre propre image de cadre
- **Carte** : taille, coins, espacements, polices (25), couleurs, bordure, ombre, bannière, verre liquide et autres matières
- **Animations** : apparition, mouvement, pseudo, bio, écran d’accueil, onglet du navigateur
- **Effets** : contour animé, reflets, ambiance, particules (y compris l’emoji de votre choix), clic et curseur
- **Fond** : dégradés, image, vidéo, motifs
- **Musique** : vos pistes avec paroles synchronisées, ou une playlist Spotify avec pochettes
- **Page longue** : à propos, galerie, compétences, projets, FAQ, contact, sondages, quiz
- **Outils** : 24 modèles, sauvegardes automatiques, annuler/rétablir, aperçu en direct, recherche, CSS, export et import JSON

## Pour les développeurs

Il faut [Node.js](https://nodejs.org) 22.13 ou plus récent. Écrivez un mot de passe de 10 caractères ou plus dans `.dev.vars`, puis
ouvrez <http://localhost:8787/admin>.

```sh
cp .dev.vars.example .dev.vars
npm run dev
```

Pour mettre en ligne depuis un terminal : `npm run setup`, puis `npm run deploy` pour les mises à jour. Le script écrit l’identifiant
de votre base et votre domaine dans `wrangler.toml` : ne mettez pas ce fichier dans vos commits si vous publiez votre copie.

Les options (fichiers plus lourds avec R2, e-mail, Spotify) sont décrites dans le [README anglais](README.md).

## Licence

[GPL-3.0](LICENSE). Projet sans lien avec Discord, Spotify ou Cloudflare.
