FROM mcr.microsoft.com/playwright:v1.65.1-noble
COPY --from=oven/bun:1.4.5@sha256:3aa040e5445efa09d75bb428a64ba50db13e2b3ac9b6b0c7f145615f62b2ee18 /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /repo
COPY . .
RUN bun install --frozen-lockfile && MANENT_FLAVOUR=test bun run build:web
# The image holds no repository, so it carries the commit it was built from and whether that tree had changes.
ARG MANENT_BENCH_COMMIT
ARG MANENT_BENCH_DIRTY
ENV MANENT_BENCH_COMMIT=$MANENT_BENCH_COMMIT MANENT_BENCH_DIRTY=$MANENT_BENCH_DIRTY
