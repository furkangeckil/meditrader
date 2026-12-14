#!/usr/bin/env bash
# Converts engine files into views for the app (data/):
#   tools/view.sh FC_0 MK_0          run outputs   ../experiments/out/m2/NAME.json  → data/NAME.view.json        (kind run)
#   tools/view.sh FC_snap0           snapshots     ../experiments/out/tmp/NAME.json → data/NAME.state.view.json  (kind state)
#   tools/view.sh /path/to/X.json    any file; a state (snapshot, MEDI_STATE dump) is detected from its content
# OUT_DIR / TMP_DIR override the two folders. Builds the converter on first use.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$here/.."
out_dir="${OUT_DIR:-$root/../experiments/out/m2}"
tmp_dir="${TMP_DIR:-$root/../experiments/out/tmp}"
bin="$here/medi-view/target/release/medi-view"
if [ ! -x "$bin" ]; then
  PATH="$HOME/.cargo/bin:$PATH" cargo build --release --manifest-path "$here/medi-view/Cargo.toml"
fi
mkdir -p "$root/data"
for arg in "$@"; do
  if [ -f "$arg" ]; then
    src="$arg"; name="$(basename "$arg" .json)"
  elif [[ "$arg" == *_snap* ]]; then
    src="$tmp_dir/$arg.json"; name="$arg"
  else
    src="$out_dir/$arg.json"; name="$arg"
  fi
  # a state (snapshot, MEDI_STATE dump) starts with the config: {"cfg": …; a run output starts with {"name": …
  if [ "$(head -c 7 "$src")" = '{"cfg":' ]; then
    out="$root/data/$name.state.view.json"
  else
    out="$root/data/$name.view.json"
  fi
  "$bin" "$src" "$out"
done
