#!/bin/sh
# Starts a production image and runs scripts/smoke.sh against it, without publishing a port: the
# checks run in a curl container that shares the app container's network namespace, so this works
# from a CI job that only has the host's Docker socket (no shared filesystem, no shared network).
#
# Usage: sh scripts/ci/smoke-image.sh <image>

set -eu

IMAGE="${1:?usage: smoke-image.sh <image>}"
CURL_IMAGE="${CURL_IMAGE:-curlimages/curl:8.17.0}"
NAME="portfolio-smoke-$$"

cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT

docker run -d --name "$NAME" "$IMAGE" >/dev/null

# Wait for nginx to answer (at most ~10 s)
i=0
until docker run --rm --network "container:$NAME" "$CURL_IMAGE" -s -o /dev/null http://127.0.0.1:8080/fr; do
  i=$((i + 1))
  if [ "$i" -ge 20 ]; then
    echo "nginx did not answer on :8080" >&2
    docker logs "$NAME" >&2 || true
    exit 1
  fi
  sleep 0.5
done

# The script goes in on stdin: the Docker host cannot see this job's files
docker run --rm -i --network "container:$NAME" --entrypoint sh "$CURL_IMAGE" -s -- http://127.0.0.1:8080 \
  <"$(dirname "$0")/../smoke.sh"
