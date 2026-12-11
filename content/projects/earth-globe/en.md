---
name: Earth Globe
tagline: A 3D globe on self-hosted maps and NASA's daily imagery.
summary: >-
  I wanted to explore the Earth in 3D with real data, without depending on a paid map service. On
  my own, I built a globe in React, Vite and CesiumJS, wired to my own tile and search servers and
  to NASA's open data.
proofPoints:
  - title: NASA satellite imagery, day by day
    text: >-
      NASA GIBS daily layers follow the chosen date, and the night side shows the VIIRS Black
      Marble city lights.
    evidence: https://github.com/cedrikletarte/earth/blob/vite/src/app/components/imagery/gibs.ts
  - title: Ongoing natural events on the globe
    text: >-
      EONET's 13 categories (storms, fires, volcanoes…) are placed on the globe, each in its own
      colour, and open onto a detail card.
    evidence: https://github.com/cedrikletarte/earth/tree/vite/src/app/components/events
  - title: Self-hosted maps and search
    text: >-
      One docker-compose starts TileServer-GL for the map styles and Nominatim for search: no API
      key and no Cesium Ion.
    evidence: https://github.com/cedrikletarte/earth/blob/vite/docker-compose.yml
  - title: A place framed, its borders, its card
    text: >-
      A search frames the place it finds, draws its borders on the globe and shows its Wikipedia
      card.
    evidence: https://github.com/cedrikletarte/earth/tree/vite/src/app/components/search
  - title: A sky generated from an ESO panorama
    text: >-
      A Python script cuts ESO's Milky Way panorama into the six cube faces of the globe's sky.
    evidence: https://github.com/cedrikletarte/earth/blob/vite/scripts/convert.py
---

## The problem

Almost every 3D globe on the web rests on a map service: an API key, a quota, and data you don't
control. I wanted a globe that shows the Earth as it is today, with what NASA publishes every day,
and whose every piece runs on my own machines.

## What I did

I built the app in React and Vite around CesiumJS, without Cesium Ion. The map styles come from a
TileServer-GL server and search from a Nominatim server, both started by Docker Compose on
OpenStreetMap data hosted on my own server.

On top, I wired in NASA's open data: GIBS daily satellite imagery, which follows the chosen date,
city lights on the night side, and EONET's ongoing natural events, each one clickable. A search
frames the place, draws its borders and shows its Wikipedia card. The globe switches between 3D,
2D and Columbus view, the atmosphere is adjustable, and the sky is a skybox I generated in Python
from an ESO panorama.

## The outcome

A globe that shows yesterday's clouds, this week's fires and storms, and the cities at night,
with no account or key at any map provider.
