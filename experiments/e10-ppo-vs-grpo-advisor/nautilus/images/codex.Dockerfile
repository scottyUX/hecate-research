# Codex CLI 0.164.0 for E10 session pods: the release package, same layout as
# the Spark's ~/e10-cx/codex-pkg (bin/codex, codex-path/rg, codex-resources/),
# at /opt/codex. Session pods copy it in with an initContainer
# (container_backend.py), as `docker run -v codex-pkg:/opt/codex:ro` did.
FROM alpine:3.20 AS fetch
ARG CODEX_TGZ=codex-package-x86_64-unknown-linux-musl.tar.gz
ARG CODEX_SHA256=3ec55053109608d5038f7e50750f7d25f768dfd740fef071aa710e2559b63aac
RUN apk add --no-cache curl && \
    curl -fsSL -o /tmp/codex.tgz https://github.com/openai/codex/releases/download/rust-v0.164.0/${CODEX_TGZ} && \
    echo "${CODEX_SHA256}  /tmp/codex.tgz" | sha256sum -c - && \
    mkdir -p /opt/codex && tar -xzf /tmp/codex.tgz -C /opt/codex && \
    /opt/codex/bin/codex --version | grep -q 0.164.0
FROM busybox:1.36
COPY --from=fetch /opt/codex /opt/codex
