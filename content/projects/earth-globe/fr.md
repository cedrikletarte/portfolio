---
name: Globe terrestre
tagline: Un globe 3D sur des cartes auto-hébergées et l'imagerie quotidienne de la NASA.
summary: >-
  Je voulais explorer la Terre en 3D avec de vraies données, sans dépendre d'un service de carte
  payant. Seul, j'ai construit un globe en React, Vite et CesiumJS, branché sur mes propres
  serveurs de tuiles et de recherche et sur les données ouvertes de la NASA.
proofPoints:
  - title: L'imagerie satellite de la NASA, au jour près
    text: >-
      Les couches quotidiennes de NASA GIBS suivent la date choisie, et le côté nuit affiche les
      lumières des villes VIIRS Black Marble.
    evidence: https://github.com/cedrikletarte/earth/blob/vite/src/app/components/imagery/gibs.ts
  - title: Les événements naturels en cours sur le globe
    text: >-
      Les 13 catégories d'EONET (tempêtes, feux, volcans…) sont placées sur le globe, chacune
      avec sa couleur, et s'ouvrent sur une fiche.
    evidence: https://github.com/cedrikletarte/earth/tree/vite/src/app/components/events
  - title: Cartes et recherche auto-hébergées
    text: >-
      Un docker-compose lance TileServer-GL pour les styles de carte et Nominatim pour la
      recherche : aucune clé d'API ni Cesium Ion.
    evidence: https://github.com/cedrikletarte/earth/blob/vite/docker-compose.yml
  - title: Un lieu cadré, ses frontières, sa fiche
    text: >-
      Une recherche cadre le lieu trouvé, trace ses frontières sur le globe et affiche sa fiche
      Wikipédia.
    evidence: https://github.com/cedrikletarte/earth/tree/vite/src/app/components/search
  - title: Un ciel généré depuis un panorama de l'ESO
    text: >-
      Un script Python découpe le panorama de la Voie lactée de l'ESO en six faces de cube pour
      le ciel du globe.
    evidence: https://github.com/cedrikletarte/earth/blob/vite/scripts/convert.py
---

## Le problème

Les globes 3D du web reposent presque tous sur un service de carte : une clé d'API, un quota, et
des données qu'on ne contrôle pas. Je voulais un globe qui montre la Terre telle qu'elle est
aujourd'hui, avec ce que la NASA publie chaque jour, et dont chaque pièce tourne chez moi.

## Ce que j'ai fait

J'ai construit l'application en React et Vite autour de CesiumJS, sans Cesium Ion. Les styles de
carte viennent d'un serveur TileServer-GL et la recherche d'un serveur Nominatim, tous deux lancés
par Docker Compose sur des données OpenStreetMap hébergées chez moi.

Par-dessus, j'ai branché les données ouvertes de la NASA : l'imagerie satellite quotidienne de
GIBS, qui suit la date choisie, les lumières des villes côté nuit et les événements naturels en
cours d'EONET, chacun cliquable. Une recherche cadre le lieu, trace ses frontières et affiche sa
fiche Wikipédia. Le globe passe en 3D, 2D ou vue Columbus, l'atmosphère se règle, et le ciel est
une skybox que j'ai générée en Python à partir d'un panorama de l'ESO.

## Le résultat

Un globe qui affiche les nuages d'hier, les feux et les tempêtes de la semaine et les villes la
nuit, sans compte ni clé chez un fournisseur de cartes.
