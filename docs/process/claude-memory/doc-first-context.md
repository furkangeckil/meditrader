---
name: doc-first-context
description: Context autocompacts at ~400k; record state in docs immediately, don't rely on conversation memory
metadata:
  type: feedback
---

The user set autocompact to 400k tokens (2026-10-26) and asked me to rely less on my own context. Every result, decision and in-progress state goes into the docs right away.

**Why:** Summaries lose detail. The docs are the durable record (CLAUDE.md rule 1).
**How to apply:** Before a long run starts, log what is pending and where its output will land in `docs/process/experiment-log.md`. Write findings into docs as I go, not at the end. When resuming, re-read INDEX and the relevant docs instead of trusting the summary. Related: [[provenance-rule]], [[experiment-approach]].
