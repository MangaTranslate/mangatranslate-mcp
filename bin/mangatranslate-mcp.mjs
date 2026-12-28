#!/usr/bin/env node
import {
  DEFAULT_MCP_URL,
  PACKAGE_VERSION,
  callMcpJsonRpc,
  getClientConfig,
  runStdioBridge,
} from "../src/index.mjs";

function printHelp() {
  process.stdout.write(`mangatranslate-mcp v${PACKAGE_VERSION} — MangaTranslate.com (Ficory LLC)
Zero-dependency CLI & stdio-to-Streamable-HTTP bridge for the 13-tool MangaTranslate MCP Server.

Usage:
  mangatranslate-mcp [--stdio]                  Start stdio MCP bridge to ${DEFAULT_MCP_URL}
  mangatranslate-mcp --check                    Verify connectivity and list public MCP tools
  mangatranslate-mcp --print-config <client>    Print config for claude-code | codex | cursor | vscode | stdio
  mangatranslate-mcp --version                  Print package version
  mangatranslate-mcp --help                     Show this help message

Environment:
  MANGA_API_KEY   Personal API Token from https://www.mangatranslate.com/dashboard/api-keys/
                  (Optional for public discovery tools; required for upload/translation tools.)

Docs: https://www.mangatranslate.com/developers/mcp/
Repo: https://github.com/MangaTranslate/mangatranslate-mcp
`);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }
  if (args.includes("--version") || args.includes("-v")) {
    process.stdout.write(`${PACKAGE_VERSION}\n`);
    return;
  }
  const printIdx = args.indexOf("--print-config");
  if (printIdx !== -1) {
    const client = args[printIdx + 1] || "cursor";
    process.stdout.write(`${getClientConfig(client)}\n`);
    return;
  }
  if (args.includes("--check")) {
    const init = await callMcpJsonRpc({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-11-25",
        capabilities: {},
        clientInfo: { name: "mangatranslate-mcp-cli", version: PACKAGE_VERSION },
      },
    });
    const list = await callMcpJsonRpc({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/list",
      params: {},
    });
    const tools = list?.result?.tools || [];
    process.stdout.write(
      `OK: Connected to ${DEFAULT_MCP_URL} (server=${init?.result?.serverInfo?.name || "manga-translator"}, tools=${tools.length})\n`
    );
    for (const t of tools) {
      process.stdout.write(`  - ${t.name}\n`);
    }
    return;
  }
  await runStdioBridge();
}

main().catch((err) => {
  process.stderr.write(`[mangatranslate-mcp] ${err.message}\n`);
  process.exit(1);
});
