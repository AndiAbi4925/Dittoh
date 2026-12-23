#![deny(unsafe_op_in_unsafe_fn)]

pub mod ascii_spatial;
pub mod diecut;
pub mod print_fx;

use std::alloc::{alloc, dealloc, Layout};

/// Maximum single allocation allowed across the WASM FFI boundary (128 MiB).
pub const MAX_WASM_ALLOC_BYTES: usize = 128 * 1024 * 1024;

/// ABI version incremented whenever exported function signatures change.
#[no_mangle]
pub extern "C" fn wasm_abi_version() -> u32 {
    1
}

/// Allocates a 16-byte aligned buffer in WASM linear memory.
/// Returns null if `len == 0`, exceeds `MAX_WASM_ALLOC_BYTES`, or layout fails.
#[no_mangle]
pub extern "C" fn wasm_alloc(len: usize) -> *mut u8 {
    if len == 0 || len > MAX_WASM_ALLOC_BYTES {
        return std::ptr::null_mut();
    }
    let Ok(layout) = Layout::from_size_align(len, 16) else {
        return std::ptr::null_mut();
    };
    // SAFETY: `len` is non-zero and `layout` is valid and 16-byte aligned.
    unsafe { alloc(layout) }
}

/// Frees a buffer previously returned by `wasm_alloc` with the exact same `len`.
///
/// # Safety
/// `ptr` must be null or a pointer previously allocated by `wasm_alloc(len)` and not yet freed.
#[no_mangle]
pub unsafe extern "C" fn wasm_dealloc(ptr: *mut u8, len: usize) {
    if ptr.is_null() || len == 0 || len > MAX_WASM_ALLOC_BYTES {
        return;
    }
    if let Ok(layout) = Layout::from_size_align(len, 16) {
        // SAFETY: Caller passes a pointer and length originally produced by `wasm_alloc`.
        unsafe { dealloc(ptr, layout) };
    }
}

/// FFI entry point for Halftone, Risograph, Bayer 4x4, Atkinson 1-bit, and Stipple Print FX.
///
/// # Safety
/// `src_ptr` and `out_ptr` must be valid, non-overlapping allocations of at least
/// `width * height * 4` bytes in WASM linear memory.
#[no_mangle]
#[allow(clippy::too_many_arguments)]
pub unsafe extern "C" fn render_print_fx_rgba(
    src_ptr: *const u8,
    out_ptr: *mut u8,
    width: u32,
    height: u32,
    mode: u32,
    cell_size: f64,
    contrast: f64,
    ink1_rgb: u32,
    ink2_rgb: u32,
    paper_rgb: u32,
    misalign_px: f64,
    grain_amount: f64,
    cos_a: f64,
    sin_a: f64,
    use_angle: u32,
) {
    let w = width as usize;
    let h = height as usize;
    let Some(byte_len) = w.checked_mul(h).and_then(|px| px.checked_mul(4)) else {
        return;
    };
    if src_ptr.is_null() || out_ptr.is_null() || byte_len == 0 || byte_len > MAX_WASM_ALLOC_BYTES {
        return;
    }
    // SAFETY: Caller allocated `src_ptr` and `out_ptr` for at least `byte_len` non-overlapping bytes.
    let src = unsafe { std::slice::from_raw_parts(src_ptr, byte_len) };
    // SAFETY: Caller allocated `out_ptr` exclusively for `byte_len` bytes.
    let out = unsafe { std::slice::from_raw_parts_mut(out_ptr, byte_len) };

    let ink1 = unpack_rgb(ink1_rgb);
    let ink2 = unpack_rgb(ink2_rgb);
    let paper = unpack_rgb(paper_rgb);

    print_fx::render_print_fx_core(
        src,
        out,
        w,
        h,
        mode,
        cell_size,
        contrast,
        ink1,
        ink2,
        paper,
        misalign_px,
        grain_amount,
        cos_a,
        sin_a,
        use_angle != 0,
    );
}

/// FFI entry point for exact 2D Euclidean Distance Transform die-cut sticker borders.
///
/// # Safety
/// `src_ptr` and `out_ptr` must be valid, non-overlapping allocations of at least
/// `width * height * 4` bytes in WASM linear memory.
#[no_mangle]
#[allow(clippy::too_many_arguments)]
pub unsafe extern "C" fn build_diecut_sticker_rgba(
    src_ptr: *const u8,
    out_ptr: *mut u8,
    width: u32,
    height: u32,
    border_width_px: f64,
    border_rgb: u32,
    edge_rgb: u32,
    has_edge: u32,
    alpha_threshold: u32,
) {
    let w = width as usize;
    let h = height as usize;
    let Some(byte_len) = w.checked_mul(h).and_then(|px| px.checked_mul(4)) else {
        return;
    };
    if src_ptr.is_null() || out_ptr.is_null() || byte_len == 0 || byte_len > MAX_WASM_ALLOC_BYTES {
        return;
    }
    // SAFETY: Caller allocated `src_ptr` and `out_ptr` for at least `byte_len` non-overlapping bytes.
    let src = unsafe { std::slice::from_raw_parts(src_ptr, byte_len) };
    // SAFETY: Caller allocated `out_ptr` exclusively for `byte_len` bytes.
    let out = unsafe { std::slice::from_raw_parts_mut(out_ptr, byte_len) };

    let border = unpack_rgb(border_rgb);
    let edge = if has_edge != 0 {
        Some(unpack_rgb(edge_rgb))
    } else {
        None
    };

    diecut::build_diecut_sticker_core(
        src,
        out,
        w,
        h,
        border_width_px,
        border,
        edge,
        alpha_threshold.min(255) as u8,
    );
}

/// FFI entry point for Braille 2x4 and Quadrant 2x2 spatial ASCII sub-cell masks.
///
/// # Safety
/// `src_ptr` must cover `src_width * src_height * 4` bytes, and `opaque_ptr` / `out_masks_ptr`
/// must each cover `columns * rows` bytes in WASM linear memory without overlapping `out_masks_ptr`.
#[no_mangle]
#[allow(clippy::too_many_arguments)]
pub unsafe extern "C" fn ascii_spatial_masks(
    src_ptr: *const u8,
    opaque_ptr: *const u8,
    out_masks_ptr: *mut u8,
    src_width: u32,
    src_height: u32,
    columns: u32,
    rows: u32,
    is_braille: u32,
    alpha_threshold: u32,
    brightness: f64,
    contrast: f64,
    gamma: f64,
    dark_bg: u32,
    invert: u32,
    alpha_silhouette_fallback: u32,
    dither_mode: u32,
) {
    let sw = src_width as usize;
    let sh = src_height as usize;
    let cols = columns as usize;
    let rws = rows as usize;
    let Some(byte_len) = sw.checked_mul(sh).and_then(|px| px.checked_mul(4)) else {
        return;
    };
    let Some(total_cells) = cols.checked_mul(rws) else {
        return;
    };
    if src_ptr.is_null()
        || opaque_ptr.is_null()
        || out_masks_ptr.is_null()
        || byte_len == 0
        || total_cells == 0
        || byte_len > MAX_WASM_ALLOC_BYTES
        || total_cells > MAX_WASM_ALLOC_BYTES
    {
        return;
    }

    // SAFETY: Caller allocated valid, disjoint slices matching `byte_len` and `total_cells`.
    let src = unsafe { std::slice::from_raw_parts(src_ptr, byte_len) };
    // SAFETY: Caller allocated `opaque_ptr` for `total_cells` bytes.
    let opaque = unsafe { std::slice::from_raw_parts(opaque_ptr, total_cells) };
    // SAFETY: Caller allocated `out_masks_ptr` exclusively for `total_cells` bytes.
    let out_masks = unsafe { std::slice::from_raw_parts_mut(out_masks_ptr, total_cells) };

    ascii_spatial::compute_ascii_spatial_masks_core(
        src,
        opaque,
        out_masks,
        sw,
        sh,
        cols,
        rws,
        is_braille != 0,
        alpha_threshold.min(255) as u8,
        brightness,
        contrast,
        gamma,
        dark_bg != 0,
        invert != 0,
        alpha_silhouette_fallback != 0,
        dither_mode,
    );
}

#[inline(always)]
pub(crate) fn unpack_rgb(packed: u32) -> [u8; 3] {
    [
        ((packed >> 16) & 0xff) as u8,
        ((packed >> 8) & 0xff) as u8,
        (packed & 0xff) as u8,
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allocator_rejects_zero_and_oversized_requests() {
        assert!(wasm_alloc(0).is_null());
        assert!(wasm_alloc(MAX_WASM_ALLOC_BYTES + 1).is_null());
        let ptr = wasm_alloc(64);
        assert!(!ptr.is_null());
        unsafe { wasm_dealloc(ptr, 64) };
    }

    #[test]
    fn exposes_expected_abi_version() {
        assert_eq!(wasm_abi_version(), 1);
    }
}
