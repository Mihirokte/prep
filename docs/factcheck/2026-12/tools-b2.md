# tools-b2

| lesson | checked | changed | removed |
|---|---|---|---|
| scratch-13-26-skill-permissions-sandboxes-and-trust | 7 | 2 | 0 |
| scratch-13-27-skill-evals-packaging-and-portability | 15 | 2 | 0 |
| scratch-13-28-mcp-tool-contracts-and-content | 22 | 6 | 0 |
| scratch-13-29-mcp-reliability-cancellation-and-flow-control | 16 | 1 | 0 |
| scratch-13-30-mcp-registry-supply-chain-and-drift | 15 | 1 | 0 |
| scratch-13-31-mcp-conformance-versioning-and-operations | 20 | 3 | 0 |
TOTALS checked=95 changed=15 removed=0

## Corrections
- scratch-13-26: Further Reading said "OpenAI: Build skills" covers "the distinction between skill policy and current Codex sandbox controls" -> it covers skill invocation policy (`allow_implicit_invocation`) and declared tool dependencies; the page does not discuss sandbox controls. Source: https://learn.chatgpt.com/docs/build-skills
- scratch-13-26: "`allowed-tools` usually affects capability or permission prompting" -> added that the Agent Skills spec marks it experimental with host-dependent support (as of December 2026), and that Claude Code pre-approves the listed tools while the skill is active. Source: https://agentskills.io/specification , https://code.claude.com/docs/en/skills
- scratch-13-27: Codex explicit invocation "`skill-release-gate`, or choose it from `/skills`" -> "`$skill-release-gate`, or choose it from `/skills`" (as of December 2026). Source: https://learn.chatgpt.com/docs/build-skills
- scratch-13-27: Claude Code "`/skill-release-gate`" confirmed and marked as of December 2026. Source: https://code.claude.com/docs/en/skills
- scratch-13-28: "In MCP `2026-07-28`..." -> marked as the current revision as of December 2026. Source: https://modelcontextprotocol.io/specification/versioning
- scratch-13-28: "every complete tool result commits to conforming structuredContent, including isError: true" (stated as spec) -> the spec says servers MUST provide conforming structured results and has no `isError` exception; the lesson now presents applying that to error results as its own policy. Source: https://modelcontextprotocol.io/specification/2026-07-28/server/tools
- scratch-13-28: "`x-mcp-header` appears only on a direct member of `inputSchema.properties`; reject an annotation under a nested object's `properties`" -> the annotation must be on a property statically reachable through a chain of `properties` keys. Nested object properties are allowed. Composition keywords, conditionals, `items`/array keywords and `$ref` are rejected. Source: https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http#custom-headers-from-tool-parameters
- scratch-13-28: Verify It list "Annotations under ... nested objects ... are rejected" -> nested properties reached only through `properties` keys are admitted. Source: same as above
- scratch-13-28: Failure table "allow only direct top-level properties" -> "allow only properties reached through `properties` keys". Source: same as above
- scratch-13-28: Value encoding presented as the spec rule "plain only for visible ASCII `!`..`~`; encode empty strings, spaces, tabs" -> the spec requires encoding for non-ASCII, control characters, leading/trailing whitespace and sentinel-pattern values (it allows interior space/tab). The lesson's stricter encoder is now labelled as the lesson's choice. Source: https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http#value-encoding
- scratch-13-29: "The 2026 Streamable HTTP specification recommends `X-Accel-Buffering: no`" -> the `2026-07-28` spec says servers SHOULD send it (current revision as of December 2026, linked). Source: https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http
- scratch-13-30: "published `2025-12-11` server schema" -> marked as the latest published server.json schema as of December 2026. Source: https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/CHANGELOG.md
- scratch-13-31: "MCP `2026-07-28` uses self-contained per-request metadata" -> marked as the current revision as of December 2026. Source: https://modelcontextprotocol.io/specification/versioning
- scratch-13-31: The fallback section implied a timeout or empty reply never justifies falling back -> added that the spec lets a dual-era client fall back to `initialize` on an empty or unrecognized HTTP 4xx body, or on a stdio probe timeout, and that the lesson's allowlist policy is stricter. Source: https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning
- scratch-13-31: "A complete `tools/list` result needs ... useful descriptions" (stated as conformance) -> the spec makes `description` optional; the description requirement is now labelled a harness rule. Source: https://modelcontextprotocol.io/specification/2026-07-28/server/tools

## Removed
- (none)

## Left unverified or notes
- scratch-13-26: I did not fetch the Docker CLI reference to check the `docker run` flags in the isolation drill (`--network none`, `--read-only`, `--cap-drop ALL`, `--security-opt no-new-privileges`, `--pids-limit`, `--tmpfs ...`). They are left unchanged.
- scratch-13-28: The text now follows the spec: an `x-mcp-header` on a nested property reachable only through `properties` keys is valid. The upstream lesson code (`code/main.py` and its tests in rohitg00/ai-engineering-from-scratch) may still reject nested annotations. That code is not in this repo and was not changed.
- scratch-13-27: GitSkills (arXiv 2608.10906, MSR '27) numbers checked against the abstract and the HTML body: July 2026, 3,797,117 files, 282,200 repos, 1,877,981 distinct contents, 50.5% byte-for-byte copies. They were left unchanged. `npx skills add ... --skill ... --full-depth`, `npx skills update` and `npx skills remove` all exist in vercel-labs/skills.
- scratch-13-29: The lesson says "On stdio, server-sent cancellation is reserved for terminating a `subscriptions/listen` request." The cancellation page applies that rule on every transport, and the subscriptions page says a server SHOULD end a subscription with a successful listen response. The statement is not wrong, so it was left as is.
- scratch-13-30: The Registry docs still say published metadata cannot be changed apart from `status`. The OpenAPI also has a version edit endpoint (PUT) that needs "edit" permission, which looks like an admin operation. The lesson's immutability claim was kept. The Registry docs also label the Registry "preview"; the lesson makes no claim about that.
- All six "Source" links to rohitg00/ai-engineering-from-scratch at commit 3f9715c returned HTTP 200. The Further Reading links on agentskills.io, NIST SP 800-190, SLSA v1.2, the MCP 2026-07-28 pages, the Tasks extension draft and modelcontextprotocol/conformance all resolved.
