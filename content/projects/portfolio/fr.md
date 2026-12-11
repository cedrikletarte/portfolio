---
name: Portfolio
tagline: 'Ce site : des particules WebGL, entièrement statique, servi depuis mon homelab.'
summary: >-
  Je voulais un portfolio qui montre mes projets avant de les décrire, sans le poids d'une
  application web. Seul, je l'ai reconstruit en site statique Astro, avec un moteur de particules
  WebGL qui dessine chaque projet, servi par nginx depuis mon homelab.
proofPoints:
  - title: 170 Ko de JavaScript au plus, vérifié en CI
    text: >-
      Lighthouse CI échoue si une page dépasse 170 Ko de JavaScript, 2 s de LCP, 150 ms de
      blocage ou 0,05 de décalage de mise en page ; le déploiement attend ce test.
    evidence: https://github.com/cedrikletarte/portfolio/blob/HEAD/lighthouserc.cjs
  - title: Des particules en WebGL, sans framework
    text: >-
      Le moteur, en TypeScript sur OGL, envoie les deux formes au GPU une seule fois ; le shader
      fait la transition, et chaque image ne met à jour que quelques uniformes.
    evidence: https://github.com/cedrikletarte/portfolio/blob/HEAD/src/particles/engine.ts
  - title: Images fixes et cartes OG tirées des mêmes formes
    text: >-
      Au build, un rendu logiciel des mêmes formes produit les images fixes, les cartes Open Graph
      et les favicons ; sans WebGL ou avec le mouvement réduit, la page reste complète.
    evidence: https://github.com/cedrikletarte/portfolio/blob/HEAD/src/particles/raster.ts
  - title: Chaque projet validé au build
    text: >-
      Un chargeur Zod lit chaque dossier de projet et refuse le build si une règle casse :
      français et anglais requis, longueurs, médias, vidéos de 30 s au plus.
    evidence: https://github.com/cedrikletarte/portfolio/blob/HEAD/src/content/projects.ts
  - title: Construit, scanné et déployé par GitLab CI
    text: >-
      Une image nginx non privilégiée, construite en CI, déployée sur le homelab, vérifiée par un
      test de fumée et scannée par Trivy.
    evidence: https://github.com/cedrikletarte/portfolio/blob/HEAD/.gitlab-ci.yml
---
