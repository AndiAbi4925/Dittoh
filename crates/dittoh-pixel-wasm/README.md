# dittoh-pixel-wasm

Zero-dependency Rust/WebAssembly compute kernels for Dittoh's client-side pixel studios.

## Design Constraints

- **100% client-side privacy**: Runs strictly inside browser Web Workers on user-selected RGBA buffers; zero network requests or uploads.
- **Zero external Rust crates**: Compiles with `opt-level = 3`, `lto = true`, `codegen-units = 1`, `panic = "abort"`, and `strip = true`, then post-optimizes with `wasm-opt -O3` to keep the shipped binary under ~40 KB raw (~15 KB gzipped).
- **Strict CSP compatibility**: Uses a direct `extern "C"` linear-memory ABI (`wasm_alloc`, `wasm_dealloc`, `wasm_abi_version`) with zero JS code-generation glue, requiring no `eval` or `new Function`.
- **Automatic pure-TypeScript fallback**: Every kernel retains a bit-exact pure TypeScript reference implementation in `src/lib/` used automatically if WebAssembly or Web Workers are unavailable.

## Exported Kernels

- `render_print_fx_rgba`: Halftone (0 deg & rotated), 2-Ink Risograph overprint, Bayer 4x4 ordered dither, 1-bit Atkinson error diffusion, and Stipple Ink + deterministic SplitMix32 paper grain.
- `build_diecut_sticker_rgba`: 32x32 cache-tiled 2D Felzenszwalb-Huttenlocher exact Euclidean Distance Transform with anti-aliased vinyl border feathering and optional outer hairline.
- `ascii_spatial_masks`: Alpha-weighted sub-cell luminance sampler and ordered dither encoder for Braille 2x4 and Quadrant 2x2 ASCII art.

## Rebuilding the WASM Asset

Requires Rust `stable` with the `wasm32-unknown-unknown` target (plus optional `wasm-opt` from `binaryen`):

```bash
rustup target add wasm32-unknown-unknown
./scripts/build-pixel-wasm.sh
```

The compiled artifact is written to `public/wasm/pixel/dittoh_pixel.wasm` so Next.js and Vercel builds do not require a Rust toolchain during deployment.

## Verification

```bash
# Native Rust unit tests, formatting, and Clippy
(cd crates/dittoh-pixel-wasm && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test)

# TypeScript vs compiled WASM byte-for-byte parity tests
npx vitest run tests/pixel-wasm-parity.test.ts

# Repeatable JS vs WASM benchmark
node scripts/bench-pixel-wasm.mjs
```
