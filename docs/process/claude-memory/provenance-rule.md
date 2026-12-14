---
name: provenance-rule
description: "Mechanisms Claude adds must be recorded as \"Claude ekledi\", never as settled, even if experiments support them and the user doesn't object"
metadata:
  node_type: memory
  type: feedback
  originSessionId: bba75517-510c-4420-bf58-cc05ab9d5665
  modified: 2026-10-23T12:11:26.871Z
---

Silence from the user means approval, but mechanisms I (Claude) invent must still be logged with their origin (kullanıcı / Claude / literatür uyarlaması) and the experiment that introduced them, marked "Claude ekledi, deneyle desteklendi" rather than final. Recorded as CLAUDE.md rule 7d.

**Why:** The user plans to repeatedly revisit and re-examine every mechanism later; they need to know where each one came from.
**How to apply:** Whenever adding a mechanism (rule, formula, cap, fix), tag its origin in the experiment report and the mechanism registry. Related: [[attribution-rule]], [[experiment-approach]].
