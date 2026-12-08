# Always-on rule (ported from Antigravity)

> **Provenance.** Body copied verbatim from the Antigravity workspace rule `C:\AD\.agents\rules\graphify.md`
> (frontmatter: `trigger: always_on`; description: "Consult the graphify knowledge graph at graphify-out/
> for codebase and architecture questions."). `graphify antigravity install` writes this text.
>
> **Claude Code.** There is no always-on rule slot per skill. This text applies while the graphify skill
> is active, and only when `graphify-out/graph.json` exists in the working directory. In this repository:
> run `graphify ...` as `python -m graphify ...` with the saved interpreter (see [../SKILL.md](../SKILL.md),
> "Claude Code adaptation"), and the MCP tools named below (`query_graph`, `shortest_path`, `get_node`)
> are not available because the installed graphify lacks the `mcp` extra. Always-on behaviour needs a
> project `CLAUDE.md` section (`graphify claude install` writes one plus a PreToolUse hook); the migration
> does not do this.

## graphify

This project has a graphify knowledge graph at graphify-out/.

Rules:
- For codebase or architecture questions, when `graphify-out/graph.json` exists, first run `graphify query "<question>"` (CLI) or `query_graph` (MCP). Use `graphify path "<A>" "<B>"` / `shortest_path` for relationships and `graphify explain "<concept>"` / `get_node` for focused concepts. These return a scoped subgraph, usually much smaller than `GRAPH_REPORT.md` or raw grep output.
- If graphify-out/wiki/index.md exists, navigate it instead of reading raw files
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context
- After modifying code files in this session, run `graphify update .` to keep the graph current (AST-only, no API cost)
