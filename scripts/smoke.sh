#!/bin/sh
# Smoke checks for the served site (docs/redesign/cutover.md, "Smoke checks").
#
# Usage: sh scripts/smoke.sh <base-url>
#   sh scripts/smoke.sh http://localhost:8080        # production image started locally
#   sh scripts/smoke.sh https://cedrikletarte.com    # production, after a deploy
#
# POSIX sh + curl only, so it runs in a bare curl image. Every check runs; the script exits 1 if
# any of them failed.

set -u

BASE="${1:?usage: smoke.sh <base-url>}"
BASE="${BASE%/}"
FAILURES=0
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

pass() { printf 'ok   %s\n' "$1"; }
fail() {
  printf 'FAIL %s\n' "$1"
  FAILURES=$((FAILURES + 1))
}

# fetch <path> [curl args...]: GET without following redirects; headers in $TMP/h, body in $TMP/b
fetch() {
  path="$1"
  shift
  : >"$TMP/h"
  : >"$TMP/b"
  STATUS="$(curl -s -o "$TMP/b" -D "$TMP/h" -w '%{http_code}' "$@" "$BASE$path")" || STATUS="000"
}

# header <name>: value of a response header from the last fetch, case-insensitive, CR stripped
header() {
  tr -d '\r' <"$TMP/h" | grep -i "^$1:" | tail -n 1 | cut -d: -f2- | sed 's/^ *//'
}

# A Location may be relative (/en) or absolute (https://host/en): compare its path only
location_path() {
  header location | sed -E 's#^https?://[^/]+##'
}

expect_redirect() {
  label="$1"
  code="$2"
  target="$3"
  if [ "$STATUS" = "$code" ] && [ "$(location_path)" = "$target" ]; then
    pass "$label"
  else
    fail "$label: got $STATUS -> '$(location_path)', want $code -> '$target'"
  fi
}

expect_status() {
  label="$1"
  code="$2"
  if [ "$STATUS" = "$code" ]; then pass "$label"; else fail "$label: got $STATUS, want $code"; fi
}

# --- Language redirect on / ---------------------------------------------------------------------

fetch / -H 'Accept-Language: en'
expect_redirect '/ with Accept-Language: en -> 302 /en' 302 /en
case "$(header vary)" in
  *[Aa]ccept-[Ll]anguage*) pass '/ answers Vary: Accept-Language' ;;
  *) fail "/ answers Vary: Accept-Language: got '$(header vary)'" ;;
esac

fetch / -H 'Accept-Language: en-US,en;q=0.9,fr;q=0.8'
expect_redirect '/ with an English-first browser -> 302 /en' 302 /en

fetch / -H 'Accept-Language: fr-CA,fr;q=0.9,en;q=0.8'
expect_redirect '/ with a French-first browser -> 302 /fr' 302 /fr

fetch /
expect_redirect '/ without Accept-Language -> 302 /fr' 302 /fr

# --- Pages --------------------------------------------------------------------------------------

for path in /fr /en; do
  fetch "$path"
  expect_status "$path -> 200" 200
  case "$(header cache-control)" in
    *no-cache*) pass "$path is served no-cache" ;;
    *) fail "$path is served no-cache: got '$(header cache-control)'" ;;
  esac
done

fetch /sitemap.xml
expect_status '/sitemap.xml -> 200' 200
# Every page the sitemap lists, requested on the base under test whatever origin the sitemap names
for path in $(grep -o '<loc>[^<]*</loc>' "$TMP/b" | sed -E 's#</?loc>##g; s#^https?://[^/]+##'); do
  fetch "$path"
  expect_status "$path (sitemap) -> 200" 200
  # Its link preview card, requested on the base under test as well
  card="$(grep -o '<meta property="og:image" content="[^"]*"' "$TMP/b" | head -n 1 |
    sed -E 's#.*content="##; s#"$##; s#^https?://[^/]+##')"
  if [ -z "$card" ]; then
    fail "$path has an og:image"
    continue
  fi
  fetch "$card"
  case "$STATUS $(header content-type)" in
    "200 image/jpeg"*) pass "$path card $card -> 200 image/jpeg" ;;
    *) fail "$path card $card -> 200 image/jpeg: got $STATUS '$(header content-type)'" ;;
  esac
done

# --- Favicons -----------------------------------------------------------------------------------

for icon in /favicon.ico /favicon.svg /apple-touch-icon.png; do
  fetch "$icon"
  expect_status "$icon -> 200" 200
done

fetch /robots.txt
expect_status '/robots.txt -> 200' 200

# --- Trailing slash -----------------------------------------------------------------------------

fetch /fr/
expect_redirect '/fr/ -> 301 /fr' 301 /fr

# --- Old Projects list URLs ----------------------------------------------------------------------

fetch /fr/projets
expect_redirect '/fr/projets -> 301 /fr#projets' 301 '/fr#projets'
fetch /en/projects
expect_redirect '/en/projects -> 301 /en#projects' 301 '/en#projects'

# --- Not found ----------------------------------------------------------------------------------

fetch /this-page-does-not-exist
expect_status 'unknown URL -> 404' 404
if grep -qi 'noindex' "$TMP/b"; then pass 'unknown URL page is noindex'; else fail 'unknown URL page is noindex'; fi

# --- CVs ----------------------------------------------------------------------------------------

for lang in fr en; do
  fetch "/documents/cv_$lang.pdf"
  expect_status "/documents/cv_$lang.pdf -> 200" 200
  case "$(header content-type)" in
    application/pdf*) pass "/documents/cv_$lang.pdf is application/pdf" ;;
    *) fail "/documents/cv_$lang.pdf is application/pdf: got '$(header content-type)'" ;;
  esac
done

# --- Hashed assets ------------------------------------------------------------------------------

fetch /fr
asset="$(grep -o '/_astro/[^"'"'"' )]*' "$TMP/b" | head -n 1)"
if [ -z "$asset" ]; then
  fail 'one /_astro/* asset is immutable: /fr references no /_astro/ asset'
else
  fetch "$asset"
  case "$STATUS $(header cache-control)" in
    200*immutable*) pass "$asset is immutable" ;;
    *) fail "$asset is immutable: got $STATUS '$(header cache-control)'" ;;
  esac
fi

# ------------------------------------------------------------------------------------------------

if [ "$FAILURES" -gt 0 ]; then
  printf '\n%s check(s) failed against %s\n' "$FAILURES" "$BASE"
  exit 1
fi
printf '\nAll checks passed against %s\n' "$BASE"
