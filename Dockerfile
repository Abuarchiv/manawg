# syntax=docker/dockerfile:1
# ManaWG app image for self-hosting (compose.yaml). Built for linux/amd64 and linux/arm64.
#
# NEXT_PUBLIC_* values are inlined at build time. The instance values (app URL, Supabase URL and
# key, legal URL, support address) are built as placeholders and replaced on container start
# (apps/web/scripts/selfhost/public-env.mjs). Optional browser features are baked in only when
# their build arguments are set: build your own image to enable Web Push, Sentry or PostHog.

FROM node:24.24.0-alpine3.25@sha256:0b019592717d952c939500c73f855a8441f7b6d0b9ad4b4cdcaf086c7de477c4 AS base

FROM base AS deps
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/web/package.json apps/web/
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
	pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
ARG NEXT_PUBLIC_VAPID_PUBLIC_KEY=""
ARG NEXT_PUBLIC_SENTRY_DSN=""
ARG NEXT_PUBLIC_POSTHOG_KEY=""
ARG NEXT_PUBLIC_POSTHOG_HOST=""
# Sentry release name (for example the commit SHA). With SENTRY_ORG, SENTRY_PROJECT and the build
# secret sentry_auth_token the build also uploads source maps; the token never enters a layer.
ARG SENTRY_RELEASE=""
ARG SENTRY_ORG=""
ARG SENTRY_PROJECT=""
ENV NEXT_TELEMETRY_DISABLED=1 \
	NEXT_OUTPUT_STANDALONE=true \
	NEXT_DEPLOYMENT_ID=manawg-selfhost-config \
	NEXT_PUBLIC_APP_URL=https://app.manawg-selfhost.invalid \
	NEXT_PUBLIC_SUPABASE_URL=https://supabase.manawg-selfhost.invalid \
	NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=manawg-selfhost-publishable-key \
	NEXT_PUBLIC_LEGAL_URL=https://legal.manawg-selfhost.invalid \
	NEXT_PUBLIC_SUPPORT_EMAIL=support@manawg-selfhost.invalid \
	NEXT_PUBLIC_VAPID_PUBLIC_KEY=${NEXT_PUBLIC_VAPID_PUBLIC_KEY} \
	NEXT_PUBLIC_SENTRY_DSN=${NEXT_PUBLIC_SENTRY_DSN} \
	NEXT_PUBLIC_POSTHOG_KEY=${NEXT_PUBLIC_POSTHOG_KEY} \
	NEXT_PUBLIC_POSTHOG_HOST=${NEXT_PUBLIC_POSTHOG_HOST}
RUN --mount=type=secret,id=sentry_auth_token,env=SENTRY_AUTH_TOKEN \
	SENTRY_RELEASE="${SENTRY_RELEASE:-local}" pnpm --filter @manawg/web build
# The setup step (migrations, bucket, mail templates) ships as one file with its dependencies.
WORKDIR /repo/apps/web
RUN "$(node -p "require.resolve('esbuild/bin/esbuild', { paths: [require('node:path').dirname(require.resolve('drizzle-kit'))] })")" \
	scripts/selfhost/setup.mjs --bundle --platform=node --format=esm --target=node24 \
	--external:pg-native --outfile=/out/setup.mjs \
	--banner:js="import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);"

FROM base AS runner
LABEL org.opencontainers.image.title="ManaWG" \
	org.opencontainers.image.description="Free, open-source app for shared flats: expenses, cleaning rota, shopping list, calendar and chat" \
	org.opencontainers.image.source="https://github.com/Abuarchiv/manawg" \
	org.opencontainers.image.licenses="Apache-2.0"
ENV NODE_ENV=production \
	NEXT_TELEMETRY_DISABLED=1 \
	PORT=3000 \
	HOSTNAME=0.0.0.0
# CVE-2026-124747: the newest Node base still ships busybox 1.38.0-r9, the fix is in r12.
# On 2026-12-18 Alpine offers it for amd64 only; arm64 gets it with the first uncached build after
# Alpine publishes it there. Drop this line once the pinned base contains the fix on both.
RUN apk upgrade --no-cache busybox busybox-binsh ssl_client
WORKDIR /app
# public-env.mjs rewrites the build output on start, so the app user owns it.
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /repo/apps/web/public ./apps/web/public
COPY --from=build /repo/apps/web/drizzle ./apps/web/drizzle
COPY --from=build /repo/apps/web/vercel.json ./apps/web/vercel.json
COPY --from=build /repo/apps/web/scripts/selfhost/cron.mjs /repo/apps/web/scripts/selfhost/public-env.mjs ./apps/web/scripts/selfhost/
COPY --from=build /out/setup.mjs ./apps/web/scripts/selfhost/setup.mjs
COPY --from=build /repo/supabase/templates ./supabase/templates
# The setup service renders the mail templates into this volume mount point.
# The runtime only needs node, so the bundled package managers go.
RUN mkdir -p /app/mail-templates && chown node:node /app/mail-templates \
	&& rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
		/opt/yarn-* /usr/local/bin/yarn /usr/local/bin/yarnpkg
USER node
WORKDIR /app/apps/web
EXPOSE 3000
CMD ["sh", "-c", "node scripts/selfhost/public-env.mjs && exec node server.js"]
