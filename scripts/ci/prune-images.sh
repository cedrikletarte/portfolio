#!/bin/sh
# Keeps the 5 most recent <short-sha> tags of the production image (the rollback targets, see
# docs/redesign/cutover.md) and removes the older ones. `latest` and `next-final` are never touched:
# only hexadecimal tags are candidates.
#
# Usage: sh scripts/ci/prune-images.sh [repository] [keep]

set -eu

REPO="${1:-portfolio-app}"
KEEP="${2:-5}"

# Newest first, by the image's RFC 3339 creation time (`docker image ls` order is not guaranteed)
docker image ls "$REPO" --format '{{.Tag}}' |
  grep -E '^[0-9a-f]{7,40}$' |
  while read -r tag; do
    printf '%s %s\n' "$(docker image inspect -f '{{.Created}}' "$REPO:$tag")" "$tag"
  done |
  sort -r |
  tail -n +"$((KEEP + 1))" |
  while read -r _created tag; do
    echo "removing $REPO:$tag"
    docker image rm "$REPO:$tag"
  done
