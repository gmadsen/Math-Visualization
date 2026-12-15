# ABOUTME: Image for the web app's front: builds the static site with Astro from the repo's content files, then
# ABOUTME: serves it with server/front.mjs (which forwards /api/ to the service). Build context: the repo root.

FROM node:26.15.0-slim AS build
ENV ASTRO_TELEMETRY_DISABLED=1 MV_REPO_ROOT=/repo
WORKDIR /repo/app
COPY app/package.json app/package-lock.json ./
RUN npm ci --no-audit --no-fund
# What the build reads from the repo: the content files and their schema, the existing
# renderer and widget registry it reuses, the legacy runtime it copies, and
# build outputs of the existing pipeline made on the host by
# `node scripts/rebuild.mjs --build-outputs` (the concept bundle, every
# topic's quiz bank in quizzes/<topic>.js, and every topic's changelog, which
# needs git history).
COPY content /repo/content
COPY concepts /repo/concepts
COPY quizzes /repo/quizzes
COPY schemas/topic-content.schema.json /repo/schemas/
COPY css /repo/css
COPY js /repo/js
COPY fonts /repo/fonts
COPY widgets /repo/widgets
COPY scripts/lib /repo/scripts/lib
COPY scripts/build-tours-data.mjs /repo/scripts/
COPY tours.html /repo/
COPY changelogs /repo/changelogs
COPY app /repo/app
RUN npm run build

FROM node:26.15.0-slim
WORKDIR /srv/app
COPY --from=build /repo/app/dist ./dist
COPY app/server ./server
USER node
# Inside the container it must listen on all interfaces to be reachable
# through the published port; compose publishes it on 127.0.0.1 only.
ENV MV_FRONT_HOST=0.0.0.0 MV_FRONT_PORT=48730 MV_SERVICE_URL=http://service:48731
EXPOSE 48730
CMD ["node", "server/front.mjs"]
