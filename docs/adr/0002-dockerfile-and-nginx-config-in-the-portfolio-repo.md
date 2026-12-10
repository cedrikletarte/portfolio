# Dockerfile and nginx config live in the portfolio repo

Until the redesign, CI fetched the portfolio's Dockerfile and docker-compose file from the shared docker-configs repo (`main` branch) at build time. The redesigned site is served by nginx, and its config now carries site behaviour: the `Accept-Language` map on `/`, the trailing-slash redirects, the 404 page and the cache headers. That config has to change in step with the site, and an old commit has to rebuild with the Dockerfile it was written for: with the Dockerfile on docker-configs `main`, reverting master to the Next.js app would build it with an nginx Dockerfile and fail. We move the multi-stage Dockerfile (Node build stage, then an unprivileged nginx alpine image) and `nginx.conf` into this repo; docker-configs keeps only the docker-compose file, which describes how the container runs on the homelab.

## Considered Options

- **Keep both in docker-configs**: one place for all homelab images, but the site's routing would live away from the site, and any rollback by rebuild would use the wrong Dockerfile.
- **Move the compose file too**: rejected; ports, networks and restart policy belong to the homelab, not to the site.

## Consequences

- A change to redirects or headers is one MR in this repo, reviewed with the code it serves.
- Every image is built from the commit it is tagged with (`portfolio-app:<short-sha>`), which is what makes the retag rollback in `docs/redesign/cutover.md` safe.
- The docker-configs `dockerfiles/portfolio/Dockerfile` is deleted at cutover, once the Next.js image is kept as `portfolio-app:next-final`.
