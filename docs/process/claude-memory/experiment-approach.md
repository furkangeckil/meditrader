---
name: experiment-approach
description: "Simulation experiments aim at structure (mechanisms), not parameter tuning; compare academic models per slot; ML calibration at the end"
metadata:
  node_type: memory
  type: feedback
  originSessionId: bba75517-510c-4420-bf58-cc05ab9d5665
  modified: 2026-10-23T05:01:09.303Z
---

In the D-series simulation experiments, do not fine-tune parameters. Goal is finding the right structure (agent roles, decision signals, feedback loops). Compare candidate academic models per "slot" (price formation, trader decision, expectations, info propagation...) with literature/default parameters, judged qualitatively (stability, historical patterns, gameplay metrics). Stop when qualitatively good enough. Parameters will be calibrated at the end with ML on simulated data.

**Why:** User (2026-10-23) questioned the purpose after D1g drifted into parameter sweeps; they said academic models should be plugged in and evaluated, tuning later via ML.
**How to apply:** Strategy is in docs/experiments/README.md. Keep each experiment focused on one slot; avoid sweeps beyond a stability check. Related: [[project-vision]], [[user-collaboration-style]].
