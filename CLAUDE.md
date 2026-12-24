## Project memory

Read `memory.md` first. It has the site structure, finished work, open items and rules.

## codegraph

The `.codegraph/` index maps files, functions, imports and routes.

- At the start of each session, and after code changes: `codegraph sync`. A stale index gives wrong answers.
- Before changing a symbol: `codegraph impact <symbol>` and `codegraph affected [files...]`.
- Callers and callees: `codegraph callers <symbol>`, `codegraph callees <symbol>`.
- Simple lookups (where is X, which files mention X): use plain search, not codegraph.
- `codegraph explore` and `codegraph context` can miss files. Confirm with plain search before relying on them.
