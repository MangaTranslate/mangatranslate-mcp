import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { PassThrough } from "node:stream";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_MCP_URL,
  PACKAGE_VERSION,
  callMcpJsonRpc,
  getClientConfig,
  runStdioBridge,
  validateOfficialEndpoint,
} from "../src/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN = path.resolve(__dirname, "../bin/mangatranslate-mcp.mjs");

test("validateOfficialEndpoint accepts official domain and blocks lookalikes", () => {
  assert.equal(validateOfficialEndpoint(DEFAULT_MCP_URL), DEFAULT_MCP_URL);
  assert.throws(() => validateOfficialEndpoint("https://mangatranslate.app/api/v3/mcp"), /non-official host/);
  assert.throws(() => validateOfficialEndpoint("http://www.mangatranslate.com/api/v3/mcp"), /non-official host/);
  assert.equal(
    validateOfficialEndpoint("https://staging.example.test/mcp", { allowCustomUrl: true }),
    "https://staging.example.test/mcp"
  );
});

test("getClientConfig renders all supported MCP client configs", () => {
  for (const client of ["claude-code", "codex", "cursor", "vscode", "stdio"]) {
    const out = getClientConfig(client);
    assert.ok(out.length > 20);
  }
  assert.ok(getClientConfig("cursor").includes(DEFAULT_MCP_URL));
  assert.ok(getClientConfig("stdio").includes("mangatranslate-mcp"));
  assert.throws(() => getClientConfig("unknown-client"), /Unknown client/);
});

test("callMcpJsonRpc sets required MCP headers and optional bearer token", async () => {
  let captured = null;
  const mockFetch = async (url, init) => {
    captured = { url, init };
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ jsonrpc: "2.0", id: 1, result: { ok: true } }),
    };
  };
  const res = await callMcpJsonRpc(
    { jsonrpc: "2.0", id: 1, method: "ping" },
    { apiKey: "mt_pat_test_dummy", fetchImpl: mockFetch }
  );
  assert.equal(captured.url, DEFAULT_MCP_URL);
  assert.equal(captured.init.headers.Authorization, "Bearer mt_pat_test_dummy");
  assert.equal(captured.init.headers["MCP-Protocol-Version"], "2025-11-25");
  assert.deepEqual(res, { jsonrpc: "2.0", id: 1, result: { ok: true } });
});

test("runStdioBridge forwards JSON-RPC line and writes JSON-RPC response", async () => {
  const input = new PassThrough();
  const output = new PassThrough();
  const error = new PassThrough();
  const chunks = [];
  output.on("data", (c) => chunks.push(c.toString("utf8")));

  const mockFetch = async () => ({
    ok: true,
    status: 200,
    text: async () => JSON.stringify({ jsonrpc: "2.0", id: 42, result: { tools: [] } }),
  });

  const p = runStdioBridge({ input, output, error, apiKey: "", fetchImpl: mockFetch });
  input.write(JSON.stringify({ jsonrpc: "2.0", id: 42, method: "tools/list", params: {} }) + "\n");
  input.end();
  await p;

  const parsed = JSON.parse(chunks.join("").trim());
  assert.equal(parsed.id, 42);
  assert.deepEqual(parsed.result, { tools: [] });
});

test("CLI --version, --help, and --print-config work", () => {
  assert.equal(execFileSync(process.execPath, [BIN, "--version"], { encoding: "utf8" }).trim(), PACKAGE_VERSION);
  assert.match(execFileSync(process.execPath, [BIN, "--help"], { encoding: "utf8" }), /mangatranslate-mcp/);
  assert.match(
    execFileSync(process.execPath, [BIN, "--print-config", "cursor"], { encoding: "utf8" }),
    /https:\/\/www\.mangatranslate\.com\/api\/v3\/mcp/
  );
});
