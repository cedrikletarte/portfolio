---
name: Homelab
tagline: 30+ services auto-hébergés, décrits en code et reconstruits de zéro par Ansible.
summary: >-
  Je voulais héberger mes propres services sans dépendre d'un serveur que je serais incapable de
  reconstruire. Seul, j'ai décrit tout le serveur en code : stacks Docker Compose, rôles Ansible,
  CI GitLab et scripts de supervision, du pare-feu jusqu'au déploiement de ce site.
proofPoints:
  - title: 40 conteneurs, chaque image épinglée
    text: >-
      40 conteneurs répartis en 10 stacks Docker Compose, chacun épinglé à une version exacte
      (traefik:v3.8.0, jamais latest) : le dépôt dit toujours ce qui tourne.
    evidence: https://github.com/cedrikletarte/homelab-infra#stacks
  - title: Mises à jour proposées, testées, déployées
    text: >-
      Renovate propose chaque nouvelle version ; la CI GitLab valide les fichiers Compose, passe
      shellcheck et gitleaks, puis un merge sur main déclenche le déploiement par SSH.
    evidence: https://github.com/cedrikletarte/homelab-infra/blob/main/.gitlab-ci.yml
  - title: Reconstruit de zéro par Ansible
    text: >-
      Cinq rôles Ansible (base, Docker, sécurité, maintenance, Samba) remettent le serveur en état
      à partir d'une installation vierge d'Ubuntu.
    evidence: https://github.com/cedrikletarte/homelab-infra/tree/main/ansible
  - title: Sécurité en profondeur
    text: >-
      Tunnel Cloudflare, Traefik derrière le WAF CrowdSec, pare-feu ufw et accès distant par
      WireGuard uniquement.
    evidence: https://github.com/cedrikletarte/homelab-infra/blob/main/infrastructure/network/docker-compose.yml
  - title: Auto-réparation avec alertes Discord
    text: >-
      Quatre scripts relancent les conteneurs défaillants, réparent le VPN, surveillent les disques
      (SMART) et chiffrent les sauvegardes ; chaque alerte passe par n8n vers Discord et reste
      journalisée dans PostgreSQL.
    evidence: https://github.com/cedrikletarte/homelab-infra/tree/main/scripts
---

## Le problème

Un homelab monté à la main finit toujours de la même façon : une suite de commandes oubliées, des
images `latest` qui changent sous vos pieds, et une panne de disque qui efface des mois de
réglages. Je voulais l'inverse : un serveur dont chaque service, chaque règle de pare-feu et chaque
mise à jour est écrit dans un dépôt Git, et qu'on peut reconstruire sans se souvenir de rien.

## Ce que j'ai fait

J'ai découpé le serveur en stacks Docker Compose indépendantes (réseau, supervision, GitLab,
photos, fichiers, recherche…), chacune avec ses images épinglées à une version exacte. Le réseau
passe par un tunnel Cloudflare, puis Traefik, filtré par CrowdSec ; l'accès distant passe
uniquement par WireGuard. Ansible configure l'hôte lui-même : paquets, Docker, durcissement,
tâches de maintenance.

Les mises à jour suivent une boucle GitOps. Renovate propose les nouvelles versions ; les mises à
jour mineures passent seules une fois la CI verte, les majeures et celles des services critiques
attendent ma revue dans une merge request. Après un merge sur `main`, la CI lance le déploiement
par SSH avec une clé qui ne peut exécuter que le script de déploiement.

Enfin, des scripts surveillent le tout : ils relancent les conteneurs en mauvaise santé, régénèrent
la configuration VPN quand elle meurt, vérifient les disques et chiffrent les sauvegardes. Chaque
événement passe par n8n, qui le journalise dans PostgreSQL et n'envoie sur Discord que ce qui
demande mon attention.

## Le résultat

Le serveur fait tourner plus de 30 services, dont ce site, et je n'y tape presque plus de commande
à la main. Une mise à jour est une merge request, une panne est une alerte avec son contexte, et
une réinstallation est une commande Ansible.
