# MXM Market Lab — build engine C++20 → WebAssembly
# Kebutuhan: clang (target wasm32) + wasm-ld (paket lld). Tanpa Emscripten.
#
#   make            → web/wasm/mxm_market.wasm
#   make test       → uji engine di Node.js
#   make verify     → uji silang numerik dengan NumPy/SciPy (opsional)
#   make serve      → server lokal di http://localhost:8080

WASM_CXX ?= clang++
WASM_LD  ?= $(shell command -v wasm-ld 2>/dev/null || command -v wasm-ld-18 2>/dev/null || command -v wasm-ld-19 2>/dev/null)
OUT      := web/wasm/mxm_market.wasm
SRC      := engine/src/exports.cpp
HDRS     := $(wildcard engine/include/mxm/*.hpp)

CXXFLAGS := --target=wasm32 -std=c++20 -O3 -ffreestanding -nostdlib -fno-exceptions -fno-rtti \
            -fno-threadsafe-statics -fvisibility=hidden -mbulk-memory -mnontrapping-fptoint \
            -Wall -Wextra -Wno-unused-parameter -Iengine/include
LDFLAGS  := -Wl,--no-entry -Wl,--strip-all -Wl,--export-memory -Wl,-z,stack-size=1048576 \
            -Wl,--initial-memory=4194304 -Wl,--max-memory=1073741824 \
            $(if $(WASM_LD),-fuse-ld=$(WASM_LD),)

# `make` (tanpa argumen) menjalankan target pertama: wasm
wasm: $(OUT)

$(OUT): $(SRC) $(HDRS)
	@mkdir -p $(dir $@)
	$(WASM_CXX) $(CXXFLAGS) $(LDFLAGS) $(SRC) -o $@
	@echo "✓ $@ ($$(wc -c < $@) byte)"

test: $(OUT)
	node tests/engine.test.mjs

verify: $(OUT)
	@mkdir -p tests/out
	node tests/dump_reference.mjs > tests/out/engine_dump.json
	python3 tools/verify_numerics.py tests/out/engine_dump.json

serve:
	cd web && python3 -m http.server 8080

clean:
	rm -f $(OUT)

.PHONY: wasm test verify serve clean
