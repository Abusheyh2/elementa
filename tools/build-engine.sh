#!/bin/sh
# Builds src/screens/sandbox/engine.wasm from engine.cpp. Needs clang and lld 15 or newer (apt install clang lld).
# Only needed after changing engine.cpp; the result is committed, so running the game needs no build.
set -e
cd "$(dirname "$0")/../src/screens/sandbox"
clang++ --target=wasm32 -O3 -std=c++17 -mbulk-memory -ffreestanding -nostdlib -fno-exceptions -fno-rtti -fvisibility=hidden -Wall -Wextra -Wno-misleading-indentation \
  -Wl,--no-entry -Wl,--export-dynamic -Wl,--strip-all -o engine.wasm engine.cpp
stamp=$(sha256sum engine.cpp | cut -c1-12)
sed -i.old "s/^const BUILT = '[^']*'/const BUILT = '$stamp'/" engine.js && rm engine.js.old
ls -l engine.wasm | awk '{print $5 " bytes"}'
