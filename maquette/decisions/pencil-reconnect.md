---
name: reference-pencil-reconnect
description: "How to diagnose and fix \"transport not connected to app: antigravity_ide\" from the pencil MCP"
metadata:
  node_type: memory
  type: reference
  originSessionId: d0a6f9f1-5763-40af-a083-40493850a710
  modified: 2026-10-06T16:03:29.521Z
---

The pencil MCP (`~/.pencil/mcp/antigravity_ide/out/mcp-server-darwin-arm64 --app antigravity_ide`) talks to the Pencil extension in **Antigravity IDE** through `~/.pencil/socket/pencil-antigravity_ide.sock`. If that dir is empty, nothing is listening.

On 2026-10-06 the socket file got deleted (seemingly when the MCP binary self-updated). The extension only creates the socket on activation, so reopening the .pen file did not help. **Fix:** in Antigravity, run "Developer: Restart Extension Host" (or "Reload Window"), keep the .pen open in the canvas, then retry.

Extension logs: `~/Library/Application Support/Antigravity IDE/logs/<session>/window*/exthost/output_logging_*/1-pen.dev.log`. Look for "Transport server listening" and "MCP client connected/disconnected".
