#!/usr/bin/env sh
# MXM Market Lab — build engine C++20 → WebAssembly tanpa `make` (Linux, macOS, Termux).
# Kebutuhan: clang dengan target wasm32 + wasm-ld (paket lld).
#   Debian/Ubuntu : sudo apt install clang lld
#   Termux        : pkg install clang lld
#   macOS         : brew install llvm lld   (lalu: export PATH="$(brew --prefix llvm)/bin:$(brew --prefix lld)/bin:$PATH")
set -eu
cd "$(dirname "$0")"

CXX="${WASM_CXX:-clang++}"
command -v "$CXX" >/dev/null 2>&1 || { echo "✗ $CXX tidak ditemukan. Pasang clang terlebih dahulu." >&2; exit 1; }

LD=""
for c in wasm-ld wasm-ld-20 wasm-ld-19 wasm-ld-18 wasm-ld-17; do
  if command -v "$c" >/dev/null 2>&1; then LD="$(command -v "$c")"; break; fi
done
[ -n "$LD" ] || { echo "✗ wasm-ld tidak ditemukan. Pasang paket lld." >&2; exit 1; }

mkdir -p web/wasm
"$CXX" --target=wasm32 -std=c++20 -O3 -ffreestanding -nostdlib -fno-exceptions -fno-rtti \
  -fno-threadsafe-statics -fvisibility=hidden -mbulk-memory -mnontrapping-fptoint \
  -Wall -Wextra -Wno-unused-parameter -Iengine/include \
  -Wl,--no-entry -Wl,--strip-all -Wl,--export-memory -Wl,-z,stack-size=1048576 \
  -Wl,--initial-memory=4194304 -Wl,--max-memory=1073741824 \
  -fuse-ld="$LD" engine/src/exports.cpp -o web/wasm/mxm_market.wasm

echo "✓ web/wasm/mxm_market.wasm ($(wc -c < web/wasm/mxm_market.wasm) byte)"
if command -v node >/dev/null 2>&1; then node tests/engine.test.mjs; fi
echo "Jalankan:  cd web && python3 -m http.server 8080   →   http://localhost:8080"
