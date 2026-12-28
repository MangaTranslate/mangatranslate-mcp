import readline from "node:readline";

export const PACKAGE_VERSION = "1.0.0";
export const DEFAULT_MCP_URL = "https://www.mangatranslate.com/api/v3/mcp";
export const MCP_PROTOCOL_VERSION = "2025-11-25";
export const OFFICIAL_HOSTS = new Set(["www.mangatranslate.com", "mangatranslate.com"]);

/**
 * Validate that an MCP endpoint targets official MangaTranslate.com infrastructure
 * before sending a Personal API Token (`MANGA_API_KEY`).
 */
export function validateOfficialEndpoint(url, { allowCustomUrl = false } = {}) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid MCP endpoint URL: ${url}`);
  }
  if (allowCustomUrl) {
    return parsed.toString();
  }
  if (parsed.protocol !== "https:" || !OFFICIAL_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(
      `Refusing to send credentials to non-official host "${parsed.hostname}". ` +
        `Official endpoint is ${DEFAULT_MCP_URL} (operated by Ficory LLC).`
    );
  }
  return parsed.toString();
}

/**
 * Return ready-to-paste client configuration snippets for popular MCP hosts.
 */
export function getClientConfig(client) {
  const key = String(client || "").trim().toLowerCase();
  switch (key) {
    case "claude-code":
    case "claude":
      return [
        "claude mcp add --transport http manga-translator \\",
        `  ${DEFAULT_MCP_URL} \\`,
        '  --header "Authorization: Bearer ${MANGA_API_KEY}"',
      ].join("\n");
    case "codex":
      return [
        "[mcp_servers.manga_translator]",
        `url = "${DEFAULT_MCP_URL}"`,
        'bearer_token_env_var = "MANGA_API_KEY"',
      ].join("\n");
    case "cursor":
      return JSON.stringify(
        {
          mcpServers: {
            manga_translator: {
              url: DEFAULT_MCP_URL,
              headers: {
                Authorization: "Bearer ${env:MANGA_API_KEY}",
              },
            },
          },
        },
        null,
        2
      );
    case "vscode":
      return JSON.stringify(
        {
          servers: {
            manga_translator: {
              type: "http",
              url: DEFAULT_MCP_URL,
              headers: {
                Authorization: "Bearer ${env:MANGA_API_KEY}",
              },
            },
          },
        },
        null,
        2
      );
    case "mcp-json":
    case "stdio":
      return JSON.stringify(
        {
          mcpServers: {
            manga_translator: {
              command: "npx",
              args: ["-y", "mangatranslate-mcp"],
              env: {
                MANGA_API_KEY: "${MANGA_API_KEY}",
              },
            },
          },
        },
        null,
        2
      );
    default:
      throw new Error(
        `Unknown client "${client}". Supported: claude-code, codex, cursor, vscode, stdio`
      );
  }
}

/**
 * Send a single JSON-RPC 2.0 request to the stateless Streamable HTTP MCP endpoint.
 */
export async function callMcpJsonRpc(
  payload,
  {
    url = DEFAULT_MCP_URL,
    apiKey = process.env.MANGA_API_KEY || "",
    allowCustomUrl = false,
    fetchImpl = globalThis.fetch,
  } = {}
) {
  const targetUrl = validateOfficialEndpoint(url, { allowCustomUrl });
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
    "MCP-Protocol-Version": MCP_PROTOCOL_VERSION,
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  const resp = await fetchImpl(targetUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} from ${targetUrl}: ${text.slice(0, 300)}`);
  }
  if (!text.trim()) {
    return null;
  }
  const trimmed = text.trim();
  if (trimmed.startsWith("data:") || trimmed.includes("\ndata:")) {
    const dataLines = trimmed
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .filter(Boolean);
    if (dataLines.length > 0) {
      return JSON.parse(dataLines[dataLines.length - 1]);
    }
  }
  return JSON.parse(trimmed);
}

/**
 * Bridge newline-delimited JSON-RPC 2.0 messages over stdio to MangaTranslate.com
 * Streamable HTTP MCP (`https://www.mangatranslate.com/api/v3/mcp`).
 */
export async function runStdioBridge({
  input = process.stdin,
  output = process.stdout,
  error = process.stderr,
  url = DEFAULT_MCP_URL,
  apiKey = process.env.MANGA_API_KEY || "",
  allowCustomUrl = false,
  fetchImpl = globalThis.fetch,
} = {}) {
  const targetUrl = validateOfficialEndpoint(url, { allowCustomUrl });
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  for await (const rawLine of rl) {
    const line = rawLine.trim();
    if (!line) continue;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch (err) {
      error.write(`[mangatranslate-mcp] Invalid JSON input: ${err.message}\n`);
      continue;
    }
    try {
      const result = await callMcpJsonRpc(msg, {
        url: targetUrl,
        apiKey,
        allowCustomUrl,
        fetchImpl,
      });
      if (result !== null && msg.id !== undefined) {
        output.write(`${JSON.stringify(result)}\n`);
      }
    } catch (err) {
      if (msg.id !== undefined) {
        output.write(
          `${JSON.stringify({
            jsonrpc: "2.0",
            id: msg.id,
            error: { code: -32603, message: err.message },
          })}\n`
        );
      } else {
        error.write(`[mangatranslate-mcp] Upstream error: ${err.message}\n`);
      }
    }
  }
}
