---
name: Homelab
tagline: 30+ self-hosted services, described as code and rebuilt from scratch by Ansible.
summary: >-
  I wanted to host my own services without depending on a server I couldn't rebuild. On my own, I
  described the whole server as code: Docker Compose stacks, Ansible roles, GitLab CI and
  monitoring scripts, from the firewall to the deployment of this site.
proofPoints:
  - title: 40 containers, every image pinned
    text: >-
      40 containers across 10 Docker Compose stacks, each pinned to an exact version
      (traefik:v3.8.0, never latest), so the repo always says what runs.
    evidence: https://github.com/cedrikletarte/homelab-infra#stacks
  - title: Updates proposed, tested and deployed
    text: >-
      Renovate proposes every new version; GitLab CI validates the Compose files, runs shellcheck
      and gitleaks, and a merge to main triggers the deploy over SSH.
    evidence: https://github.com/cedrikletarte/homelab-infra/blob/main/.gitlab-ci.yml
  - title: Rebuilt from scratch by Ansible
    text: >-
      Five Ansible roles (base, Docker, security, maintenance, Samba) bring the server back from a
      fresh Ubuntu install.
    evidence: https://github.com/cedrikletarte/homelab-infra/tree/main/ansible
  - title: Defence in depth
    text: >-
      A Cloudflare tunnel, Traefik behind the CrowdSec WAF, the ufw firewall, and remote access
      through WireGuard only.
    evidence: https://github.com/cedrikletarte/homelab-infra/blob/main/infrastructure/network/docker-compose.yml
  - title: Self-healing with Discord alerts
    text: >-
      Four scripts restart failing containers, repair the VPN, watch the disks (SMART) and encrypt
      the backups; every alert goes through n8n to Discord and is logged in PostgreSQL.
    evidence: https://github.com/cedrikletarte/homelab-infra/tree/main/scripts
---

## The problem

A homelab set up by hand always ends the same way: a trail of forgotten commands, `latest` images
that change under your feet, and a disk failure that wipes months of tweaks. I wanted the
opposite: a server where every service, every firewall rule and every update is written in a Git
repository, and which can be rebuilt without remembering anything.

## What I did

I split the server into independent Docker Compose stacks (network, monitoring, GitLab, photos,
files, search…), each with its images pinned to an exact version. Traffic comes in through a
Cloudflare tunnel, then Traefik, filtered by CrowdSec; remote access goes through WireGuard only.
Ansible configures the host itself: packages, Docker, hardening, maintenance jobs.

Updates follow a GitOps loop. Renovate proposes new versions; minor updates go through on their own
once CI is green, while major ones and those of critical services wait for my review in a merge
request. After a merge to `main`, CI starts the deploy over SSH with a key that can run nothing but
the deploy script.

Finally, scripts watch over it all: they restart unhealthy containers, regenerate the VPN
configuration when it dies, check the disks and encrypt the backups. Every event goes through n8n,
which logs it in PostgreSQL and only sends Discord what needs my attention.

## The outcome

The server runs more than 30 services, this site included, and I hardly type a command on it by
hand anymore. An update is a merge request, an outage is an alert with its context, and a
reinstall is one Ansible run.
