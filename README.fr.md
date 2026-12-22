# Carte de profil Discord : page de lien en bio gratuite et open source

**Open Profile Card** est une carte de profil gratuite à héberger soi-même, pour votre profil Discord, votre lien en bio ou
votre propre domaine, avec un tableau de bord complet sans code pour la personnaliser : cadres 3D animés, effets, musique avec
paroles synchronisées et 24 modèles. Une alternative open source aux pages de liens hébergées, sans publicité, sans pistage et
sans abonnement. Sans framework, sans compilation. Elle tourne sur l’offre gratuite de Cloudflare, ou en local avec Node.js.

[![Licence : GPL-3.0](https://img.shields.io/github/license/adrien654/profile-card-discord)](LICENSE)
[![Dernière version](https://img.shields.io/github/v/release/adrien654/profile-card-discord)](https://github.com/adrien654/profile-card-discord/releases/latest)
[![Étoiles](https://img.shields.io/github/stars/adrien654/profile-card-discord?style=social)](https://github.com/adrien654/profile-card-discord/stargazers)

*[English version](README.md)*

![Tableau de bord avec aperçu en direct](docs/dashboard.jpg)

| | | |
|---|---|---|
| ![Carte violette avec cadre étoilé](docs/card-1.jpg) | ![Carte rose avec cadres de sakura](docs/card-2.jpg) | ![Carte façon terminal](docs/card-3.jpg) |

## Créer votre carte de profil Discord (sans rien coder, environ 10 minutes)

Il faut deux comptes gratuits : [GitHub](https://github.com/signup) et [Cloudflare](https://dash.cloudflare.com/sign-up). Rien à installer.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/adrien654/profile-card-discord)

1. Cliquez sur le bouton ci-dessus et connectez-vous à Cloudflare.

   <img src="docs/install-1.jpg" width="560" alt="Le bouton Deploy to Cloudflare dans cette page">

2. Reliez votre compte GitHub quand c’est demandé. Cloudflare y dépose une copie du projet.
3. Donnez un nom court à votre site : il fera partie de son adresse.
4. Dans `OWNER_PASSWORD`, choisissez un mot de passe de **10 caractères ou plus** et notez-le. Laissez le reste tel quel.
5. Lancez le déploiement, attendez la fin, puis ouvrez l’adresse qui se termine par `.workers.dev`.
6. Entrez le mot de passe que vous avez choisi. Il n’y en a pas par défaut.

   <img src="docs/install-2.jpg" width="560" alt="Page de connexion qui demande le mot de passe">

7. Personnalisez votre carte : les choix à gauche, l’aperçu en direct à droite. La langue se change en bas du menu. Tout s’enregistre au fur et à mesure.

   <img src="docs/install-3.jpg" width="560" alt="Tableau de bord, page Identité, avec l’aperçu">

8. Cliquez sur **Ouvrir la carte** : elle est en ligne.

   <img src="docs/install-4.jpg" width="560" alt="La carte terminée">

Votre carte se trouve à l’adresse de votre site, prête à être partagée. Pour la modifier plus tard, ajoutez `/admin` à la fin.

**En cas de problème**

| Problème | Solution |
|---|---|
| « Accès non configuré » | Le mot de passe manque ou fait moins de 10 caractères. Définissez-le comme expliqué ci-dessous. |
| Mot de passe oublié ou à changer | Dans Cloudflare, ouvrez votre Worker, puis ses réglages, trouvez le secret `OWNER_PASSWORD` dans les variables et secrets, et donnez-lui une nouvelle valeur. |
| La page est introuvable | Patientez quelques minutes : une nouvelle adresse n’est pas toujours prête tout de suite. |
| Je veux mon propre nom de domaine | Ajoutez le domaine à Cloudflare, puis ajoutez-le comme domaine personnalisé dans les réglages de votre Worker. |

Taille maximale : 5 Mo par image, 12 Mo par son, 20 Mo par vidéo, 60 Mo au total. Les grandes photos sont réduites automatiquement.

## Essayer d’abord sur votre ordinateur

1. Installez [Node.js](https://nodejs.org) (22.13 ou plus récent).
2. Téléchargez le zip de la [dernière version](https://github.com/adrien654/profile-card-discord/releases/latest) et extrayez-le.
3. Windows : double-cliquez sur `start-windows.cmd`. Mac ou Linux : lancez `sh start-mac-linux.sh`.
4. Choisissez un mot de passe. Votre navigateur ouvre le tableau de bord.

Une carte lancée ainsi n’est visible que sur votre ordinateur. Pour la partager, mettez-la en ligne avec le bouton ci-dessus.

## Les cadres

46 cadres de photo et 22 cadres de carte, modélisés en 3D et animés, chacun avec sa lumière et ses particules. Ils s’arrêtent sur les appareils lents et pour les visiteurs qui demandent moins d’animations.

![Les 46 cadres de photo](docs/frames.jpg)

![Les 22 cadres de carte](docs/card-frames.jpg)

## Le tableau de bord

| Modèles | Style de la carte |
|---|---|
| ![Page Modèles](docs/crm-templates.jpg) | ![Page Style de la carte](docs/crm-style.jpg) |
| **Effets** | **Fond et particules** |
| ![Page Effets](docs/crm-effects.jpg) | ![Page Fond et particules](docs/crm-background.jpg) |

## Ce que vous pouvez modifier

- **Identité** : photo, pseudo, bio, badges, pronoms, lieu, heure locale, statut façon Discord
- **Cadres** : 46 cadres de photo animés en 3D, 22 cadres de carte, 11 formes de photo, ou votre propre image de cadre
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
