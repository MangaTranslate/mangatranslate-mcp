# MangaTranslate.com — MCP Server & REST API v3 Starter Kit

[![MangaTranslate MCP server](https://glama.ai/mcp/servers/MangaTranslate/mangatranslate-mcp/badges/score.svg)](https://glama.ai/mcp/servers/MangaTranslate/mangatranslate-mcp)
[![MangaTranslate MCP connector](https://glama.ai/mcp/connectors/io.github.MangaTranslate/mangatranslate-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.MangaTranslate/mangatranslate-mcp)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mangatranslate-mangatranslate-mcp-43bccedd/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mangatranslate-mangatranslate-mcp-43bccedd)


Official documentation, client configurations, and starter templates for the **MangaTranslate.com (operated by Ficory LLC)**, stateless **Streamable HTTP Model Context Protocol (MCP) Server** (`13 tools`) and **REST API v3**.

Connect **Claude Code**, **Codex**, **Cursor**, **VS Code**, or any MCP-compatible AI coding agent directly to **`https://www.mangatranslate.com/api/v3/mcp`** to discover languages/models/fonts, upload manga/manhwa/comic pages directly to presigned S3 storage, run AI OCR & typesetting, inspect translated images, edit **Document v5** text layers, and re-render PNGs at **0 extra credits**—with zero local server process or SSE session required.

> **Official Endpoint Verification**: Only send your `MANGA_API_KEY` (`Authorization: Bearer ...`) to `https://www.mangatranslate.com/api/v3/mcp` or official `https://www.mangatranslate.com/api/v3/...` endpoints operated by **Ficory LLC**. Do not trust lookalike or sibling-TLD domains (`.app`, `.online`, `.im`, `.io`, `.org`), and never send your API key to presigned S3 upload URLs.

## Remote MCP Endpoint

- **Streamable HTTP URL**: `https://www.mangatranslate.com/api/v3/mcp`
- **Official MCP Registry**: `io.github.MangaTranslate/mangatranslate-mcp` (`v3.0.0`, [verify live on `registry.modelcontextprotocol.io`](https://registry.modelcontextprotocol.io/v0/servers?search=io.github.MangaTranslate))
- **Transport**: Stateless JSON over HTTPS (`MCP-Protocol-Version: 2025-11-25`)
- **Required Headers**: `Content-Type: application/json` and `Accept: application/json, text/event-stream`
- **Authentication**: Header-only Personal API Token via `Authorization: Bearer <MANGA_API_KEY>` (create keys at [mangatranslate.com/dashboard/api-keys/](https://www.mangatranslate.com/dashboard/api-keys/)). Discovery (`initialize`, `ping`, `tools/list`) and catalog tools (`get_target_languages`, `get_translation_models`, `get_fonts`, `get_translation_options`) work publicly without an API key.
- **Official Docs**: [MCP Server Guide](https://www.mangatranslate.com/developers/mcp/) · [REST API v3 Examples](https://www.mangatranslate.com/api-examples/) · [Developers Hub](https://www.mangatranslate.com/developers/)

## Quick Start

Export your Personal API Token in your environment (never hardcode or commit API keys):

```bash
export MANGA_API_KEY="mt_pat_your_token_here"
```

### npm CLI & Stdio Bridge (`npx mangatranslate-mcp`)

For quick connectivity checks, generating client configs, or connecting stdio-only MCP clients to **`https://www.mangatranslate.com/api/v3/mcp`**:

```bash
# Verify live connectivity and list all 13 MCP tools (no API key required)
npx -y mangatranslate-mcp --check

# Print ready-to-copy config for Cursor, VS Code, Claude Code, Codex, or stdio
npx -y mangatranslate-mcp --print-config cursor

# Start a zero-dependency stdio-to-Streamable-HTTP bridge
MANGA_API_KEY="mt_pat_your_token_here" npx -y mangatranslate-mcp
```

### Docker (`mangatranslate/mangatranslate-mcp`)

Run the official non-root Alpine container (`linux/amd64` & `linux/arm64`) with zero local Node.js setup:

```bash
# Verify live connectivity and list all 13 MCP tools (no API key required)
docker run --rm mangatranslate/mangatranslate-mcp --check

# Start the stdio-to-Streamable-HTTP MCP bridge inside Docker
docker run -i --rm -e MANGA_API_KEY="$MANGA_API_KEY" mangatranslate/mangatranslate-mcp
```

### Claude Code

```bash
claude mcp add --transport http manga-translator \
  https://www.mangatranslate.com/api/v3/mcp \
  --header "Authorization: Bearer ${MANGA_API_KEY}"
```

### Codex (`~/.codex/config.toml`)

```toml
[mcp_servers.manga_translator]
url = "https://www.mangatranslate.com/api/v3/mcp"
bearer_token_env_var = "MANGA_API_KEY"
```

### Cursor (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "manga_translator": {
      "url": "https://www.mangatranslate.com/api/v3/mcp",
      "headers": {
        "Authorization": "Bearer ${env:MANGA_API_KEY}"
      }
    }
  }
}
```

### VS Code (`.vscode/mcp.json`)

```json
{
  "servers": {
    "manga_translator": {
      "type": "http",
      "url": "https://www.mangatranslate.com/api/v3/mcp",
      "headers": {
        "Authorization": "Bearer ${env:MANGA_API_KEY}"
      }
    }
  }
}
```

Ready-to-copy client templates are also included in [`.mcp.json`](./.mcp.json) and [`examples/`](./examples/).

## All 13 MCP Tools

Source language is automatically detected by all recognition models. Full JSON Schema definitions are discoverable via `tools/list`.

| # | Tool | Required Arguments | Required Scope | Purpose |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `get_target_languages` | *(none)* | Public | List 100+ supported target language codes (`data.items[].code`). |
| 2 | `get_translation_models` | *(none)* | Public *(PAT optional)* | List AI translation models and per-image credit rates; include a PAT to also return your enabled custom models. |
| 3 | `get_fonts` | `target_language` | Public *(PAT optional)* | List comic fonts for a target language (`data.items[].value`); include a PAT to also return your custom fonts. |
| 4 | `get_translation_options` | *(none)* | Public | Legacy combined catalog lookup (prefer tools 1–3 for independent queries). |
| 5 | `get_credits` | *(none)* | `billing:credits.read` | Inspect `total_credits` plus subscription, one-time, and free balances with expiration dates. |
| 6 | `prepare_uploads` | `idempotency_key`, `files` (`filename`, `content_type`, `size`, `content_sha256`) | `manga:translate` | Request presigned direct-to-S3 upload URLs for JPEG, PNG, WebP, or GIF images (`< 20 MiB`, `< 100M` pixels). |
| 7 | `submit_translation` | `upload_id`, `files` (`index`, `upload_intent`), `target_language` | `manga:translate` | Submit uploaded pages for OCR, bubble cleanup, translation, and typesetting (optional `translator`, `font`, `text_direction`, `custom_prompt`). Spends credits—confirm user intent first. |
| 8 | `get_task` | `task_id` | `manga:tasks.read` | Poll task progress until `terminal` is `true`; returns per-page `batch_id`, `image_id`, preview URLs, and credit summary. |
| 9 | `get_image_asset` | `task_id` *(page `batch_id`)*, `image_id`, `role` (`original` \| `inpainted` \| `translated`) | `manga:tasks.read` | Fetch an original, cleaned/inpainted, or translated page as a native MCP image block. |
| 10 | `append_images` | `task_id`, `upload_id`, `files`, `base_count` | `manga:translate` | Append more uploaded pages to an eligible task (`can_append: true`). Omit `quote_id` first to quote, then resend with `quote_id` after user confirmation. |
| 11 | `get_page_document` | `task_id` *(page `batch_id`)*, `image_id` | `manga:tasks.read` | Read the full editable Document v5 JSON and its current `revision` hash. |
| 12 | `save_page_document` | `task_id` *(page `batch_id`)*, `image_id`, `base_revision`, `document` | `manga:tasks.write` | Save an updated Document v5 payload using optimistic locking (`base_revision`). Wait 5 seconds between saves; reload and merge on HTTP `409`. |
| 13 | `render_page` | `task_id` *(page `batch_id`)*, `image_id`, `base_revision` | `manga:tasks.read` | Re-render the latest saved Document v5 revision to PNG at **0 extra credits** without overwriting the original translation. |

## Typical 10-Step Translation Workflow

1. **Discover options** (`get_target_languages`, `get_translation_models`, `get_fonts`).
2. **Check balance** (`get_credits`).
3. **Prepare direct uploads** (`prepare_uploads` with a reusable `idempotency_key` and file SHA-256 digests).
4. **Upload raw image bytes to S3** (`PUT` directly to each `upload.url` using **only** `upload.headers`—never attach your `MANGA_API_KEY`).
5. **Confirm spend & submit** (`submit_translation` with the upload receipt and `target_language`).
6. **Poll until terminal** (`get_task` with the original `task_id`).
7. **Append additional pages if needed** (`append_images`: quote first without `quote_id`, then confirm with `quote_id`).
8. **Inspect results** (`get_image_asset` passing the page's `batch_id` as `task_id`).
9. **Read & refine Document v5** (`get_page_document` → edit text/fonts → `save_page_document` with `base_revision`).
10. **Re-render PNG for free** (`render_page` — 0 extra credits).

## Protocol, Security & Billing Notes

- **Shared Account Credit Balance**: There is no MCP surcharge. MCP Server, REST API v3, Web/PWA, Browser Extensions, Android, and Windows apps share one credit balance with automatic refunds for failed pages. See [Pricing](https://www.mangatranslate.com/pricing/).
- **Payload Limits**: JSON-RPC requests cap at `17 MiB`; individual uploaded images support JPEG, PNG, WebP, and GIF (`< 20 MiB`, `< 100M` pixels).
- **Least-Privilege Tokens**: Leave `manga:tasks.write` disabled on your Personal API Token unless your workflow calls `save_page_document`.
- **Agent Guidance**: See [`AGENTS.md`](./AGENTS.md) for machine-readable operating rules for autonomous coding and translation agents.

## Official MangaTranslate Ecosystem

- **Website**: [https://www.mangatranslate.com/](https://www.mangatranslate.com/)
- **MCP Server Docs**: [https://www.mangatranslate.com/developers/mcp/](https://www.mangatranslate.com/developers/mcp/)
- **REST API v3 Docs**: [https://www.mangatranslate.com/api-examples/](https://www.mangatranslate.com/api-examples/)
- **Step-by-Step Tutorials**: [Remote MCP Setup](https://www.mangatranslate.com/tutorials/mangatranslate-remote-mcp-setup/) · [REST API v3 Batch](https://www.mangatranslate.com/tutorials/batch-translate-manga-chapters-api/) · [Studio Cleanup & Layered PSD](https://www.mangatranslate.com/tutorials/clean-typeset-manga-bubbles-studio-psd/) · [Glossary & BYOK](https://www.mangatranslate.com/tutorials/custom-glossary-prompt-and-byok-setup/)
- **Chrome Web Store**: [Manga Translator Extension](https://chromewebstore.google.com/detail/manga-translator/lalcidikgkhicibmghdbbpdhpelpdbdn)
- **Firefox Add-ons**: [Manga Translate Extension](https://addons.mozilla.org/en-US/firefox/addon/manga-translate/)
- **Google Play**: [MangaTranslate Android App](https://play.google.com/store/apps/details?id=com.mangatranslate.mobile)
- **Windows PC Batch App (ZIP)**: [Download Latest ZIP](https://static.mangatranslate.com/MangaBatchTranslator-win-latest.zip)
- **Open-Source Manga OCR Benchmark (MIT)**: [GitHub (`MangaTranslate/manga-ocr-bench`)](https://github.com/MangaTranslate/manga-ocr-bench) · [Hugging Face Dataset](https://huggingface.co/datasets/MangaTranslate/manga-ocr-bench)
- **Contact**: `hello@mangatranslate.com` · Operated by **Ficory LLC** (Sheridan, WY, United States)

## Academic Benchmarks & Citation

MangaTranslate Research publishes reproducible, open-licensed benchmarks and evaluation software archived with permanent Zenodo DOIs (Author: Ethan Lin, [ORCID `0009-0006-2028-2289`](https://orcid.org/0009-0006-2028-2289)):

- **Manga-OCR-Bench (CC0-1.0 Dataset / MIT CLI)**: [GitHub (`MangaTranslate/manga-ocr-bench`)](https://github.com/MangaTranslate/manga-ocr-bench) · [Hugging Face Dataset](https://huggingface.co/datasets/MangaTranslate/manga-ocr-bench) · Zenodo Concept DOI [`10.5281/zenodo.25723339`](https://doi.org/10.5281/zenodo.25723339) (v3.3.0: [`10.5281/zenodo.25723340`](https://doi.org/10.5281/zenodo.25723340))
- **ComicTrans-Open Preprint (CC-BY-4.0, v1.0.0)**: Zenodo DOI [`10.5281/zenodo.25724001`](https://doi.org/10.5281/zenodo.25724001) (Concept DOI: [`10.5281/zenodo.25724000`](https://doi.org/10.5281/zenodo.25724000))
- **`comic-loc-eval` Evaluation Toolkit (MIT, v0.1.0)**: [GitHub (`MangaTranslate/comic-loc-eval`)](https://github.com/MangaTranslate/comic-loc-eval) · Zenodo DOI [`10.5281/zenodo.25723376`](https://doi.org/10.5281/zenodo.25723376) (Concept DOI: [`10.5281/zenodo.25723375`](https://doi.org/10.5281/zenodo.25723375))

## License

This repository's documentation and starter templates are released under the [MIT License](./LICENSE).
