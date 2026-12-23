#!/usr/bin/env bash
set -euo pipefail

export PATH="/opt/homebrew/opt/rustup/bin:$HOME/.cargo/bin:$PATH"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CRATE_DIR="$ROOT_DIR/crates/dittoh-pixel-wasm"
OUT_DIR="$ROOT_DIR/public/wasm/pixel"
RAW_WASM="$CRATE_DIR/target/wasm32-unknown-unknown/release/dittoh_pixel_wasm.wasm"
OUT_WASM="$OUT_DIR/dittoh_pixel.wasm"

mkdir -p "$OUT_DIR"

echo "==> Running native Rust fmt, clippy, and unit tests..."
(cd "$CRATE_DIR" && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test)

echo "==> Building release wasm32-unknown-unknown binary..."
(cd "$CRATE_DIR" && cargo build --target wasm32-unknown-unknown --release)

if command -v wasm-opt >/dev/null 2>&1; then
  echo "==> Optimizing WASM with wasm-opt -O3..."
  wasm-opt -O3 \
    --enable-bulk-memory \
    --enable-nontrapping-float-to-int \
    --enable-sign-ext \
    "$RAW_WASM" -o "$OUT_WASM"
else
  echo "==> wasm-opt not found; copying release WASM directly..."
  cp "$RAW_WASM" "$OUT_WASM"
fi

RAW_BYTES="$(wc -c < "$OUT_WASM" | tr -d ' ')"
GZIP_BYTES="$(gzip -c "$OUT_WASM" | wc -c | tr -d ' ')"
echo "==> Built $OUT_WASM (${RAW_BYTES} bytes raw, ${GZIP_BYTES} bytes gzip)"
