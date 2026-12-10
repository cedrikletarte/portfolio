# Issue tracker: beads (`br`)

Issues and specs for this repo live in beads, a local SQLite + JSONL tracker under `.beads/`, driven by the `br` CLI. Issue ids look like `portfolio-xxx`. `.beads/issues.jsonl` is the versioned source; the SQLite database is local state.

## Conventions

- **Create an issue**: `br create "<title>" --description-file <file> --type <task|feature|bug|epic> -l <label,...>`. Use `--description-file` (or `-` for stdin with a heredoc) for any multi-line markdown body. Add `--parent <id>` for a child issue and `--silent` to print only the new id.
- **Read an issue**: `br show <id>` (add `--json` for machine-readable output); comments: `br comments list <id>`.
- **List issues**: `br list` with `-l <label>` filters, `-s <status>`, `-a` to include closed; `--json` for machine-readable output.
- **Comment on an issue**: `br comments add <id> -m "..."`, or `-f <file>` for long markdown.
- **Apply / remove labels**: `br update <id> --add-label <l>` / `--remove-label <l>`.
- **Close**: `br close <id> -r "<short reason>"`. Post any long explanation first with `br comments add`.
- **Blocking**: `br dep add <issue> <blocker>` (the issue depends on the blocker). `br ready` lists open, unblocked issues; `br blocked` lists the rest; `br dep tree <id>` shows the graph.

Merge requests stay on GitLab; beads holds only issues.

## When a skill says "publish to the issue tracker"

Create a beads issue with `br create`.

## When a skill says "fetch the relevant ticket"

Run `br show <id>` and `br comments list <id>`.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: an issue of type `epic` labelled `wayfinder:map`, holding the Destination / Notes / Decisions-so-far / Not-yet-specified / Out-of-scope body. `br create "<title>" --type epic -l wayfinder:map --description-file <file>`.
- **Child ticket**: `br create "<question title>" --parent <map-id> -l wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`), question in the body. Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: native: `br dep add <ticket> <blocker>`. A ticket is unblocked when every blocker is closed.
- **Frontier query**: `br ready --parent <map-id> --unassigned` (open, unblocked, unclaimed descendants); first in map order wins.
- **Claim**: `br update <id> --claim` (assignee = actor, status = in_progress), the session's first write.
- **Resolve**: `br comments add <id> -f <answer-file>`, then `br close <id> -r "<gist>"`, then append a context pointer (gist + id) to the map's Decisions-so-far with `br update <map-id> --description-file <file>`.
