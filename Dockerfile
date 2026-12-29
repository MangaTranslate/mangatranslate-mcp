# syntax=docker/dockerfile:1

FROM node:20-alpine

ARG VERSION=1.0.1
ARG REVISION=""
ARG CREATED=""

LABEL org.opencontainers.image.title="MangaTranslate MCP Server CLI & Stdio Bridge" \
      org.opencontainers.image.description="Zero-dependency CLI and stdio-to-Streamable-HTTP bridge for the 13-tool MangaTranslate.com AI Manga, Manhwa & Comic Translator MCP Server (Ficory LLC)." \
      org.opencontainers.image.url="https://www.mangatranslate.com/" \
      org.opencontainers.image.documentation="https://www.mangatranslate.com/developers/mcp/" \
      org.opencontainers.image.source="https://github.com/MangaTranslate/mangatranslate-mcp" \
      org.opencontainers.image.vendor="Ficory LLC (MangaTranslate.com)" \
      org.opencontainers.image.authors="MangaTranslate.com Engineering <hello@mangatranslate.com>" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${REVISION}" \
      org.opencontainers.image.created="${CREATED}" \
      io.modelcontextprotocol.server.name="io.github.MangaTranslate/mangatranslate-mcp" \
      org.zenodo.doi="10.5281/zenodo.25723339"

ENV NODE_ENV=production

WORKDIR /app

COPY --chown=node:node package.json LICENSE README.md AGENTS.md server.json .mcp.json ./
COPY --chown=node:node bin/ ./bin/
COPY --chown=node:node src/ ./src/
COPY --chown=node:node examples/ ./examples/

RUN chmod 755 /app/bin/mangatranslate-mcp.mjs \
    && ln -s /app/bin/mangatranslate-mcp.mjs /usr/local/bin/mangatranslate-mcp

USER node

ENTRYPOINT ["node", "/app/bin/mangatranslate-mcp.mjs"]
CMD ["--stdio"]
