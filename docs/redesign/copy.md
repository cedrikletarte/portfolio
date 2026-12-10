# Redesign copy

Final FR/EN wording for every fixed text of the redesigned site, and the rules for writing Project content.
Decided in the wayfinder ticket "What tone of voice and FR/EN copy should every section carry?"
(`portfolio-d0i.13`), on 2026-12-10.

"Final" means the implementation copies these strings into the FR/EN dictionaries as they are. Project
summaries, Proof Points and Case Studies are not written here: they follow the rules below and are written
in each Project folder during implementation.

## Tone of voice

- First person, plain and precise; facts and numbers over adjectives. French uses « vous ».
- "Developer" / « développeur », never "engineer" / « ingénieur » (OIQ-reserved title).
- French and English are each written natively, not translated word for word. French is the reference for
  meaning; English may rephrase to read naturally.
- French typography: « et », never « & », inside a sentence or a title; French guillemets and a
  non-breaking space before `: ; ! ?`.
- Dry humour only in three places: the footer's homelab line, the 404, the ring caption. The hero,
  Experience, Contact and every Project stay sober.
- No internal project names from an employer (Paragon Faction's tools are described, never named).

## Meta (home)

|             | FR                                                                                                                                              | EN                                                                                                                           |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Title       | Cédrik Letarte · Développeur full-stack et DevOps                                                                                               | Cédrik Letarte · Full-stack & DevOps developer                                                                               |
| Description | Développeur full-stack et DevOps à Montréal, diplômé de l'ÉTS en mai 2027. Je construis le produit, et l'infrastructure sur laquelle il tourne. | Full-stack & DevOps developer in Montréal, ÉTS graduate in May 2027. I build the product, and the infrastructure it runs on. |

Project pages: `<Project name> · Cédrik Letarte`, description = the Project's Tagline. 404:
`Page introuvable · Page not found`.

## The sequence

### Hero

No greeting: the name is the welcome.

|              | FR                                                                                       | EN                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Name         | Cédrik Letarte                                                                           | Cédrik Letarte                                                                              |
| Title        | Développeur full-stack et DevOps                                                         | Full-stack & DevOps developer                                                               |
| Education    | Génie logiciel à l'ÉTS, diplômé en mai 2027                                              | Software engineering at ÉTS, graduating May 2027                                            |
| Availability | Disponible à temps plein dès mai 2027                                                    | Available full-time from May 2027                                                           |
| Location     | Montréal · hybride ou à distance                                                         | Montréal · hybrid or remote                                                                 |
| Internships  | Stages : Paragon Faction · OODA Technologies (Défense nationale) · CH régional du Suroît | Internships: Paragon Faction · OODA Technologies (National Defence) · CH régional du Suroît |
| Buttons      | **Me contacter** · **CV (PDF)**                                                          | **Contact me** · **CV (PDF)**                                                               |

The internships line is derived from the Experience collection. "Me contacter" links to `#contact`.

### Positioning stage

|                  | FR                                                                   | EN                                                      |
| ---------------- | -------------------------------------------------------------------- | ------------------------------------------------------- |
| One-line message | Je construis le produit, et l'infrastructure sur laquelle il tourne. | I build the product, and the infrastructure it runs on. |

Keyword list, grouped by area, in the stack-category hues. Rule: a keyword appears only if a kept Project or
an Experience uses it, so every keyword is verifiable.

| FR group | EN group  | Keywords                                                               |
| -------- | --------- | ---------------------------------------------------------------------- |
| Langages | Languages | TypeScript · Java · C# · Python · Rust · SQL · Bash                    |
| Web      | Web       | React · Next.js · Astro · Spring Boot · Django                         |
| DevOps   | DevOps    | Docker · GitLab CI/CD · Ansible · Traefik · Prometheus/Grafana · Linux |
| Données  | Data      | PostgreSQL · Redis · MariaDB                                           |

### Featured Project stages

Each caption shows the Tagline, the **titles** of the first 3 Proof Points (one line each), the stack tags,
then « Voir le projet → » / "View project →". All of it comes from content.

### Ring

| FR                           | EN                          |
| ---------------------------- | --------------------------- |
| {n} projets, et ça continue. | {n} Projects, and counting. |

`{n}` is the number of published Projects, computed at build.

## Sections

Headings are bare and match the navigation labels and anchors. Only Contact has an intro line.

|                                 | FR                                                                | EN                                                            |
| ------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------- |
| Projects heading                | Projets                                                           | Projects                                                      |
| Experience heading              | Expérience                                                        | Experience                                                    |
| Contact heading                 | Contact                                                           | Contact                                                       |
| Contact intro                   | Un poste, une question, un projet : écrivez-moi, je réponds vite. | A role, a question, a project: write to me, I answer quickly. |
| Copy button                     | Copier                                                            | Copy                                                          |
| Copy announcement (`aria-live`) | Adresse copiée                                                    | Address copied                                                |
| CVs in Contact                  | CV (PDF) · English version                                        | CV (PDF) · Version française                                  |

### Experience entries

Reverse chronological. Keywords are shown as tags.

**Paragon Faction**, Développeur logiciel (stage) / Software developer (internship), Sept.–Dec. 2026.
Keywords: Rust, Django, PostgreSQL, Lima.

- FR: Principal contributeur d'un outil CLI interne qui isole chaque projet client dans sa propre VM :
  329 commits et 5 versions en 3 mois, dont un durcissement de la sécurité. J'ai aussi conçu et livré
  seul, en 3 semaines, un service Django qui synchronise les données de facturation et de planification.
- EN: Main contributor to an internal CLI tool that isolates each client project in its own VM: 329
  commits and 5 releases in 3 months, including security hardening. I also designed and shipped, alone
  and in 3 weeks, a Django service that syncs billing and planning data.

**OODA Technologies**, Développeur web (stage) / Web developer (internship), May–Aug. 2025.
Keywords: Python, Dash, Redis, Docker. Link: the public DRDC report on CRACCEN.

- FR: Interface Dash d'un outil qui optimise la trajectoire de navires à travers des champs de mines
  maritimes, pour la Défense nationale du Canada (projet CRACCEN), et son déploiement continu via
  GitLab CI.
- EN: The Dash interface of a tool that optimises ship routes through maritime minefields, for Canada's
  National Defence (the CRACCEN project), and its continuous deployment through GitLab CI.

**CH régional du Suroît**, Technicien spécialisé en informatique (stages ATE et stage 1) / IT
specialist technician (co-op terms and internship 1), 2022–2024. Keywords: Active Directory, SCCM.

- FR: Remplacement de près de 500 équipements lors d'un renouvellement du parc, gestion des accès Active
  Directory et soutien au personnel de l'hôpital.
- EN: Replaced nearly 500 devices during a fleet-wide hardware renewal, managed Active Directory access
  and supported hospital staff.

**Education**

- Baccalauréat en génie logiciel, ÉTS, 2023 – mai 2027 / Bachelor of software engineering, ÉTS, 2023 –
  May 2027
- DEC en techniques de l'informatique, Cégep de Valleyfield, 2023 / DEC in computer science technology,
  Cégep de Valleyfield, 2023

## Interface labels

| Element                                     | FR                                                       | EN                                                 |
| ------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------- |
| Navigation                                  | Projets · Expérience · Contact                           | Projects · Experience · Contact                    |
| Header CV button                            | CV                                                       | CV                                                 |
| Skip link                                   | Aller au contenu                                         | Skip to content                                    |
| Phone menu button                           | Menu / Fermer le menu                                    | Menu / Close menu                                  |
| Language switch (shows the target language) | EN, `aria-label` « Read in English »                     | FR, `aria-label` « Lire en français »              |
| Project page end                            | ← Projet précédent · Projet suivant → · Tous les projets | ← Previous project · Next project → · All projects |
| Typed links                                 | Code · Démo · Vidéo · Rapport                            | Code · Demo · Video · Report                       |

## Footer

- FR: © {année} Cédrik Letarte · contact@cedrikletarte.com · LinkedIn · GitHub · Code source · Servi depuis
  mon homelab
- EN: © {year} Cédrik Letarte · contact@cedrikletarte.com · LinkedIn · GitHub · Source code · Served from
  my homelab

The year is computed at build. "Servi depuis mon homelab" links to the Homelab's Project page.

## 404

One bilingual page.

|         | FR                                                                   | EN                                                                          |
| ------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Heading | Page introuvable                                                     | Page not found                                                              |
| Body    | Cette page n'existe pas, ou plus. Mon homelab, lui, tourne toujours. | This page doesn't exist, or no longer does. My homelab is still up, though. |
| Links   | Accueil · Projets                                                    | Home · Projects                                                             |

## Writing a Project

- **Tagline** (≤ 90 characters): what the thing does, never how it was made. No "Création de…" /
  "Building a…" opener. It doubles as the page's meta description.
- **Summary**: the problem, then what Cédrik did, in the first person, with the context (course, team or
  solo).
- **Proof Points**: each opens with a verifiable fact, a number when one exists, and points at its evidence
  (repo, dashboard, k6 result). No adjectives like "robust" or "powerful". The **title** must stand alone in
  ≤ 50 characters: the sequence captions show titles without their description.
- **Team Projects**: « nous » / "we" for the whole, « j'ai » / "I" for Cédrik's own part.

### Taglines of the kept Projects

| Project          | FR                                                                                 | EN                                                                               |
| ---------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Homelab          | 30+ services auto-hébergés, décrits en code et reconstruits de zéro par Ansible.   | 30+ self-hosted services, described as code and rebuilt from scratch by Ansible. |
| BrokerX          | Une plateforme de courtage découpée en microservices, mesurée sous charge avec k6. | A trading platform split into microservices, measured under load with k6.        |
| Earth Globe      | Un globe 3D sur des cartes auto-hébergées et l'imagerie quotidienne de la NASA.    | A 3D globe on self-hosted maps and NASA's daily imagery.                         |
| Video game       | Bâtir une ville en 3D, puis la parcourir en se balançant entre les immeubles.      | Build a 3D city, then swing through it between the buildings.                    |
| VR city swinging | Le balancement de notre jeu de ville, porté seul en réalité virtuelle.             | Our city game's swinging, ported to VR on my own.                                |
| VR rhythm drums  | Un jeu de rythme en réalité virtuelle qui se joue à la batterie.                   | A VR rhythm game played on drums.                                                |
| Portfolio        | Ce site : des particules WebGL, entièrement statique, servi depuis mon homelab.    | This site: WebGL particles, fully static, served from my homelab.                |

### Review of the existing Project text

Facts to fix when each Project folder is written.

- **Homelab**: the current text names Plex; recount the services and recheck the list against
  `homelab-infra` so "30+" stays true. Proof Points carry over well (GitOps, defence in depth,
  self-healing) but need their evidence links.
- **BrokerX**: no English text exists and the READMEs are French; the code is one repo per service, so the
  page needs one entry link (gateway or an umbrella README). Proof Points: signed identity propagation,
  Grafana dashboards, k6 results with numbers.
- **Earth Globe**: the inventory and the CV say Next.js, but the repo runs on React + Vite; use React +
  Vite. The current text is otherwise sound.
- **Video game**: the tagline "Réalisation d'un jeu vidéo" breaks the tagline rule; Cédrik's own part in
  the team is not stated anywhere and must be.
- **VR city swinging**: no text exists yet (solo, May 2026).
- **VR rhythm drums**: no text exists yet (team, July 2026); state Cédrik's part.
- **Portfolio**: rewrite entirely for the new stack (Astro, OGL particles, static, nginx on the homelab).
  Mention IndexNow only if Cloudflare Crawler Hints is on (checked during Cutover); drop the contact form.
- **Not in this effort**: the CV still names Paragon's internal tools and calls Cédrik « Stagiaire en génie
  logiciel ».
