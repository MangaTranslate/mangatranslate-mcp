# AGENTS.md — MangaTranslate MCP Server Operating Rules

This file provides concise, deterministic operating rules for AI coding and workflow agents connecting to the official **MangaTranslate (mangatranslate.com), operated by Ficory LLC**, Streamable HTTP MCP Server.

## 1. Official Endpoint & Authentication

- **Endpoint**: `https://www.mangatranslate.com/api/v3/mcp`
- **Transport**: Stateless Streamable HTTP JSON (`MCP-Protocol-Version: 2025-11-25`)
- **Required HTTP Headers**:
  - `Content-Type: application/json`
  - `Accept: application/json, text/event-stream`
  - `Authorization: Bearer ${MANGA_API_KEY}` (required for credit, upload, translation, task, and Document v5 tools; optional for `get_translation_models` and `get_fonts`)
- **Secret Hygiene**:
  - Read `MANGA_API_KEY` exclusively from an environment variable or secret store. Never embed tokens in prompts, tool arguments, query strings, cookies, or committed files.
  - **NEVER** send `Authorization: Bearer ...` to presigned S3 upload URLs returned by `prepare_uploads`. Send **only** the `upload.headers` returned by the server.
  - Verify the host is strictly `www.mangatranslate.com`. Do not send credentials to lookalike domains.

## 2. Credit & Spend Guardrails

- Always call `get_credits` before initiating large batch jobs if the user has not confirmed available balance.
- **Explicit Confirmation Before Spend**:
  - `submit_translation` deducts account credits (optional `custom_prompt` adds 1 credit/image before discount on standard models). Always confirm user intent and target language before calling `submit_translation`.
  - `append_images` uses a two-phase quote-and-confirm flow: first omit `quote_id` using the latest `total` from `get_task` as `base_count`, present the quote to the user, and only call again with `quote_id` after explicit confirmation.
- `render_page` costs **0 extra credits** and does not overwrite the original translated image.

## 3. ID & Revision Semantics

- **Task vs. Page `batch_id`**:
  - Use the original `task_id` for `get_task` and `append_images`.
  - Because a task can contain multiple appended batches, pass each page's `batch_id` (from `get_task`) as `task_id` when calling `get_image_asset`, `get_page_document`, `save_page_document`, and `render_page`.
- **Idempotent Uploads**:
  - Reuse the same `idempotency_key` when retrying `prepare_uploads` for the same file batch.
- **Document v5 Optimistic Concurrency**:
  - Always fetch the latest `revision` with `get_page_document` before calling `save_page_document`.
  - Pass the full Document v5 object with `base_revision`.
  - Respect the minimum **5-second interval** between saves. On HTTP `409`, re-read with `get_page_document`, merge changes, and retry.
- **Least Privilege**:
  - Only request `manga:tasks.write` when `save_page_document` is needed.

## 4. Error Handling

- **Protocol-level errors**: Check top-level JSON-RPC `error` (`error.code`, `error.message`).
- **Tool/business errors**: Check `result.isError === true` and parse `status`, `message`, `data.code`, and `request_id` from `result.content[0].text`.

## 5. References

- Official MCP Server Documentation: https://www.mangatranslate.com/developers/mcp/
- Official REST API v3 Documentation: https://www.mangatranslate.com/api-examples/
- Contact: `hello@mangatranslate.com`
