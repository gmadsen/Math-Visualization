# ABOUTME: Image for the web app's front: builds the whole site as it is deployed (scripts/build-site.mjs --app: the
# ABOUTME: repository's pages plus Astro's topic pages), then serves it with server/front.mjs, which forwards /api/ to the service.
#
# Build context: the checkout's .git and nothing else (app/Dockerfile.dockerignore).
# The site is built from a clone of it, so the image holds the commit that is
# checked out, never uncommitted edits or files lying about in the working
# tree; and the build has the git history it needs (changelogs come from
# `git log`, the list of served files from `git ls-files`). A linked worktree's
# .git is a pointer file, not a repository: build from the main checkout.

# Not the slim image: the build needs git.
FROM node:26.15.0 AS build
ENV ASTRO_TELEMETRY_DISABLED=1
COPY .git /src/.git
RUN git clone --quiet /src/.git /repo
WORKDIR /repo
# Any commit changes .git and so reruns these; the npm cache keeps them short.
RUN --mount=type=cache,target=/root/.npm npm ci --prefix scripts --no-audit --no-fund
RUN --mount=type=cache,target=/root/.npm cd app && npm ci --no-audit --no-fund
RUN node scripts/build-site.mjs /site --app

FROM node:26.15.0-slim
WORKDIR /srv/app
COPY --from=build /site ./dist
COPY --from=build /repo/app/server ./server
USER node
# Inside the container it must listen on all interfaces to be reachable
# through the published port; compose publishes it on 127.0.0.1 only.
ENV MV_FRONT_HOST=0.0.0.0 MV_FRONT_PORT=48730 MV_SERVICE_URL=http://service:48731
EXPOSE 48730
CMD ["node", "server/front.mjs"]
