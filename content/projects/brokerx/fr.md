---
name: BrokerX
tagline: Une plateforme de courtage découpée en microservices, mesurée sous charge avec k6.
summary: >-
  Dans le cours LOG430, il fallait faire évoluer une plateforme de courtage vers une architecture
  distribuée, puis prouver qu'elle tient la charge. Seul, j'ai écrit cinq services Spring Boot,
  leur passerelle, l'interface React et la pile d'observabilité, dans huit dépôts.
proofPoints:
  - title: 2,6 millions de requêtes k6, aucune en échec
    text: >-
      Trois essais k6 de 27 à 31 minutes, jusqu'à 1 360 utilisateurs virtuels : environ 490
      requêtes par seconde soutenues, 0 % d'échec et toutes les vérifications réussies.
  - title: Identité propagée par en-têtes signés
    text: >-
      La passerelle valide le JWT une seule fois, puis transmet l'utilisateur aux services dans
      des en-têtes signés en HMAC ; Auth, Market, Order et Wallet refusent une requête dont
      la signature ne correspond pas.
    evidence: https://github.com/cedrikletarte/log430_gateway_service
  - title: Un ordre suit une saga sur 7 topics Kafka
    text: >-
      Order, Matching et Wallet s'échangent l'ordre par 7 topics Kafka ; un échec d'appariement
      ou de règlement déclenche une compensation, et Matching publie par une table outbox.
    evidence: https://github.com/cedrikletarte/log430_order_service/blob/HEAD/src/main/java/com/brokerx/order_service/application/service/OrderCompensationService.java
  - title: Un ordre soumis deux fois n'est passé qu'une fois
    text: >-
      Chaque ordre porte une clé d'idempotence gardée dans Redis ; un test d'intégration sur un
      vrai Redis vérifie qu'une clé déjà reçue est reconnue comme un doublon.
    evidence: https://github.com/cedrikletarte/log430_order_service/blob/HEAD/src/test/java/com/brokerx/order_service/integration/RedisIdempotencyIntegrationTest.java
  - title: Les quatre signaux d'or dans Grafana
    text: >-
      Prometheus collecte les métriques de chaque service ; deux tableaux Grafana provisionnés
      suivent latence, trafic, erreurs et saturation, et les résultats k6.
---

## Le problème

BrokerX est une plateforme de courtage fictive : on s'y inscrit, on alimente un portefeuille, on
consulte le marché et on passe des ordres d'achat ou de vente. Le cours demandait de la faire
évoluer vers une architecture distribuée, puis de montrer avec des mesures, et non des promesses,
qu'elle tient la charge.

## Ce que j'ai fait

J'ai découpé la plateforme en six applications Spring Boot, chacune dans son dépôt : cinq services
(authentification, marché, ordres, portefeuille, appariement) et une passerelle Spring Cloud
Gateway derrière Traefik. La passerelle est le seul point d'entrée : elle valide le JWT, puis
transmet l'identité de l'utilisateur aux services dans des en-têtes signés, que chaque service
derrière la passerelle vérifie avant de répondre.

Un ordre traverse plusieurs services sans transaction commune. Il suit donc une saga sur Kafka :
Order publie l'ordre accepté, Matching l'apparie, Wallet règle le paiement, et un échec à une étape
déclenche la compensation des précédentes. Redis garde les clés d'idempotence, pour qu'un ordre
envoyé deux fois ne soit passé qu'une fois.

Pour la mesure, j'ai monté Prometheus et Grafana, avec un tableau des quatre signaux d'or, et un
script k6 qui enchaîne un test de fumée, une montée en charge, un test de capacité jusqu'à 1 000
arrivées par seconde et un test de débit à 800 requêtes par seconde.

## Le résultat

Sur trois essais de 27 à 31 minutes, l'architecture a servi 2,6 millions de requêtes sans un seul
échec, autour de 490 requêtes par seconde soutenues, avec un 95ᵉ centile de latence entre 1,0 et
1,6 seconde, au-dessus de l'objectif d'une seconde que fixait le script. Ces mesures datent de fin
octobre 2025, avant l'ajout du service d'appariement.
