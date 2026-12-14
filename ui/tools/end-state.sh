#!/usr/bin/env bash
# End-of-run world state for an M-series run, verified against the run's existing output:
#   tools/end-state.sh FC 0        → data/raw/FC_0_end.json (raw, ~0.8 GB) + data/FC_0_end.state.view.json
# 1. Builds the engine from a commit (default HEAD; REV=… to choose) in the scratch dir: `git archive` only reads
#    the repo root, so uncommitted work there is neither used nor touched.
# 2. Reruns seed S with the run's own config and snapshot (experiments/out/tmp/NAME_cS.json, NAME_snap{S%3}.json),
#    with MEDI_STATE set.
# 3. Compares the rerun's output with experiments/out/m2/NAME_S.json byte for byte. If they differ, the state is NOT
#    the state of that run (different code): the script stops and keeps nothing.
# 4. Converts the state for the app (needs ~10 GB RAM for FC: the dump is mostly exited merchants).
set -euo pipefail
name=$1; seed=$2
here="$(cd "$(dirname "$0")" && pwd)"; root="$here/.."
medi="$root/.."; tmp="$medi/experiments/out/tmp"
rev="${REV:-HEAD}"
work="${WORK_DIR:-${TMPDIR:-/tmp}/medi-end-state}/$(git -C "$medi" rev-parse --short "$rev")"
if [ ! -x "$work/core/target/release/medi" ]; then
  rm -rf "$work"; mkdir -p "$work"
  git -C "$medi" archive "$rev" core | tar -x -C "$work"
  PATH="$HOME/.cargo/bin:$PATH" cargo build --release --bin medi --manifest-path "$work/core/Cargo.toml"
fi
mkdir -p "$root/data/raw"
state="$root/data/raw/${name}_${seed}_end.json"
rerun="$work/${name}_${seed}_rerun.json"
MEDI_STATE="$state.part" "$work/core/target/release/medi" run "$tmp/${name}_c${seed}.json" "$name" "$rerun" "$tmp/${name}_snap$((seed % 3)).json"
if ! cmp -s "$rerun" "$medi/experiments/out/m2/${name}_${seed}.json"; then
  rm -f "$state.part"
  echo "end-state: rerun output differs from experiments/out/m2/${name}_${seed}.json (engine $rev is not the code that made it); nothing kept" >&2
  exit 1
fi
mv "$state.part" "$state"
echo "end-state: rerun identical to ${name}_${seed}.json (engine $rev)"
"$here/medi-view/target/release/medi-view" "$state" "$root/data/${name}_${seed}_end.state.view.json"
