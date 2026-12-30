# Opération YEO — portfolio de Yomoyaha Yeo

Portfolio de Yomoyaha Yeo, développeur logiciel en Master 1 Cybersécurité et Intelligence Artificielle à l'ESATIC (Abidjan), présenté comme un CTF jouable dans le navigateur.

Le visiteur se connecte au serveur fictif `yeo-srv` depuis un terminal. Cinq drapeaux y sont cachés, et chacun déverrouille une partie du dossier : profil, parcours, projets, compétences et contact. Un mode recruteur donne accès à tout le contenu sans jouer.

**En ligne :** https://yeo-portfolio-theta.vercel.app

## Les cinq missions

| Mission | Notion de sécurité | Section déverrouillée |
| --- | --- | --- |
| 01 · Reconnaissance | Fichiers cachés | Profil |
| 02 · Décodage | Base64 n'est pas un chiffrement | Parcours |
| 03 · Secret oublié | Mot de passe resté dans l'historique Git | Projets |
| 04 · Chiffrement | ROT13, un chiffrement par décalage | Compétences |
| 05 · Accès root | Scan de ports | Contact |

Aucune connaissance technique n'est nécessaire : la commande `hint` donne trois indices par mission, le dernier donnant la solution. Chaque indice coûte 50 points sur 200. La progression est enregistrée dans le navigateur.

## Pages

| Adresse | Contenu |
| --- | --- |
| `/` | Le jeu : écran titre (globe, photo pixelisée qui se révèle), terminal, missions, dossier, sons synthétisés désactivables |
| `/dossier` | Mode recruteur : profil, chiffres clés, sommaire et rappel du jeu |
| `/dossier/projets` et `/dossier/projets/<id>` | Les projets, une fiche par projet, et les dépôts GitHub lus en direct |
| `/dossier/parcours` | Le parcours, classé par année |
| `/dossier/competences` | Les compétences, reliées aux projets où elles ont servi |
| `/dossier/contact` | Le contact |
| `/cv` | CV imprimable, enregistrable en PDF |

Le site est en français et en anglais.

## Technologies

Next.js 15 · React 19 · TypeScript · Vercel. Aucune bibliothèque de terminal : l'interpréteur de commandes et le système de fichiers virtuel sont écrits à la main dans `src/lib/ctf/`.

## Lancer le projet

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000.

## Modifier le contenu

- Le contenu du dossier (présentation, projets, compétences, parcours) se trouve dans un seul fichier bilingue : `src/lib/data.ts`. Les fichiers du serveur fictif sont générés à partir de lui.
- Les missions, les indices et les drapeaux sont dans `src/lib/ctf/missions.ts`.
- Les commandes du terminal sont dans `src/lib/ctf/engine.ts`, l'arborescence dans `src/lib/ctf/fs.ts`.

## Déploiement

Le dépôt est relié à Vercel : chaque `git push` sur la branche `main` met le site en ligne ; les autres branches produisent une prévisualisation.

## Versions précédentes

- `yeoos-v1` : première version, en forme de système d'exploitation.
- `console` : version en forme de console d'analyste, jamais mise en ligne.
- Commit `8c5c4db` : version éditoriale sur fond clair.
