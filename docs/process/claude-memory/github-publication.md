---
name: github-publication
description: medi is being published as GitHub repo mgeckil18/meditrader (portfolio); license and public-step rules
metadata:
  node_type: memory
  type: project
  originSessionId: bba75517-510c-4420-bf58-cc05ab9d5665
  modified: 2026-12-11T04:41:03.681Z
---

2026-11-17: user gave `medi-github-brief.md` (root, user-owned, excluded from repo via .gitignore). Project becomes git repo `mgeckil18/meditrader` with English showcase layer (README.md, showcase/) over Turkish docs/.

- License: all rights reserved (no LICENSE file, README note), docs same.
- Commit identity: given in the brief (noreply address).
- Push private first; **making it public requires the user's explicit approval**.
- Parity check `core/tools/parity_check.py` (Python oracle vs Rust, flags off) runs in CI.
- By 2026-12-11 the user made the repo PUBLIC themselves. Local changes since 3c5a4df (e.g. M2.md S-027 proposal) are not committed/pushed; commit only when asked.
- 2026-11-17 state: pushed PRIVATE to github.com/mgeckil18/meditrader, CI green. Waiting on user: read/approve final text, LinkedIn URL (README has placeholder `LINKEDIN_URL`), then public + pin.
- Showcase figures: `showcase/experiments/make_figures.py` (numbers must use the report tools' definitions, e.g. an_loss.py).
- CI gotcha: NumPy AVX-512 kernels change the Python oracle by 1 ulp on AVX-512 runners; parity_check.py sets NPY_DISABLE_CPU_FEATURES. Runner pinned to ubuntu-24.04 (glibc 2.39 = local).
- Commits: use repo-local git identity (already configured); commit/push only when user asks.

**Why:** portfolio for game-studio/economy/engineering hiring. **How to apply:** after this, work continues in the repo; keep showcase in sync when results change; never flip visibility without approval. Related: [[project-vision]]
