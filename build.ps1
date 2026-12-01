# MXM Market Lab — build engine C++20 → WebAssembly di Windows (PowerShell).
# Kebutuhan: LLVM untuk Windows (sudah berisi clang++ dan wasm-ld):
#   winget install LLVM.LLVM      (atau unduh dari https://github.com/llvm/llvm-project/releases)
# Jalankan:  powershell -ExecutionPolicy Bypass -File .\build.ps1
$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot

$cxx = Get-Command clang++ -ErrorAction SilentlyContinue
if (-not $cxx) {
  $fallback = 'C:\Program Files\LLVM\bin\clang++.exe'
  if (Test-Path $fallback) { $cxx = Get-Item $fallback } else { throw 'clang++ tidak ditemukan. Pasang LLVM: winget install LLVM.LLVM' }
}
$ld = Get-Command wasm-ld -ErrorAction SilentlyContinue
if (-not $ld) {
  $fallback = 'C:\Program Files\LLVM\bin\wasm-ld.exe'
  if (Test-Path $fallback) { $ld = Get-Item $fallback } else { throw 'wasm-ld tidak ditemukan (bagian dari paket LLVM).' }
}
$cxxPath = if ($cxx.Source) { $cxx.Source } else { $cxx.FullName }
$ldPath = if ($ld.Source) { $ld.Source } else { $ld.FullName }

New-Item -ItemType Directory -Force -Path web\wasm | Out-Null
& $cxxPath --target=wasm32 -std=c++20 -O3 -ffreestanding -nostdlib -fno-exceptions -fno-rtti `
  -fno-threadsafe-statics -fvisibility=hidden -mbulk-memory -mnontrapping-fptoint `
  -Wall -Wextra -Wno-unused-parameter -Iengine/include `
  -Wl,--no-entry -Wl,--strip-all -Wl,--export-memory '-Wl,-z,stack-size=1048576' `
  -Wl,--initial-memory=4194304 -Wl,--max-memory=1073741824 `
  "-fuse-ld=$ldPath" engine/src/exports.cpp -o web/wasm/mxm_market.wasm
if ($LASTEXITCODE -ne 0) { throw 'Kompilasi gagal.' }

$size = (Get-Item web\wasm\mxm_market.wasm).Length
Write-Host "✓ web/wasm/mxm_market.wasm ($size byte)"
if (Get-Command node -ErrorAction SilentlyContinue) { node tests/engine.test.mjs }
Write-Host 'Jalankan:  cd web; python -m http.server 8080   ->   http://localhost:8080'
