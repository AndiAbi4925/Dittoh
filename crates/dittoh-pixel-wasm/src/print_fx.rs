use std::cell::RefCell;

const BAYER_4X4: [[u8; 4]; 4] = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

thread_local! {
    static ATKINSON_BUF: RefCell<Vec<f32>> = const { RefCell::new(Vec::new()) };
}

/// JavaScript `Math.round(x)` equivalent (round half toward +infinity).
#[inline(always)]
pub(crate) fn js_round(x: f64) -> f64 {
    (x + 0.5).floor()
}

#[inline(always)]
fn clamp_byte_i32(v: i32) -> u8 {
    v.clamp(0, 255) as u8
}

/// Deterministic SplitMix32 hash mapped to `[0, 1)`, matching JS `deterministicHash01`.
#[inline(always)]
pub fn deterministic_hash01(mut x: u32) -> f64 {
    x = x.wrapping_add(0x9e3779b9);
    x = (x ^ (x >> 16)).wrapping_mul(0x85ebca6b);
    x = (x ^ (x >> 13)).wrapping_mul(0xc2b2ae35);
    x ^= x >> 16;
    (x as f64) * (1.0 / 4294967296.0)
}

#[inline(always)]
fn apply_contrast01(lum01: f64, contrast_factor: f64) -> f64 {
    ((lum01 - 0.5) * contrast_factor + 0.5).clamp(0.0, 1.0)
}

#[inline(always)]
fn luma_at(rgba: &[u8], idx: usize) -> f64 {
    let r = rgba[idx] as f64;
    let g = rgba[idx + 1] as f64;
    let b = rgba[idx + 2] as f64;
    (0.299 * r + 0.587 * g + 0.114 * b) * (1.0 / 255.0)
}

/// Pure-Rust Print FX pixel renderer:
/// - `mode == 0`: Halftone (0 deg grid or rotated screen using `cos_a`, `sin_a`)
/// - `mode == 1`: 2-Ink Risograph with offset misregistration & multiply overprint
/// - `mode == 2`: Bayer 4x4 ordered dither
/// - `mode == 3`: 1-bit Atkinson error diffusion
/// - `mode == 4` (or fallback): Ink Stipple
#[allow(clippy::too_many_arguments)]
pub fn render_print_fx_core(
    src: &[u8],
    out: &mut [u8],
    width: usize,
    height: usize,
    mode: u32,
    cell_size: f64,
    contrast: f64,
    ink1: [u8; 3],
    ink2: [u8; 3],
    paper: [u8; 3],
    misalign_px: f64,
    grain_amount: f64,
    cos_a: f64,
    sin_a: f64,
    use_angle: bool,
) {
    let Some(total_pixels) = width.checked_mul(height) else {
        return;
    };
    let Some(total_bytes) = total_pixels.checked_mul(4) else {
        return;
    };
    if total_pixels == 0 || src.len() < total_bytes || out.len() < total_bytes {
        return;
    }

    let src = &src[..total_bytes];
    let out = &mut out[..total_bytes];

    // Fill paper base
    let paper_px = [paper[0], paper[1], paper[2], 255u8];
    for chunk in out.as_chunks_mut::<4>().0 {
        *chunk = paper_px;
    }

    let cell = js_round(cell_size).clamp(2.0, 24.0) as usize;
    let contrast_factor = 1.0 + contrast / 50.0;

    match mode {
        0 => render_halftone(
            src,
            out,
            width,
            height,
            cell,
            contrast_factor,
            ink1,
            cos_a,
            sin_a,
            use_angle,
        ),
        1 => render_risograph(
            src,
            out,
            width,
            height,
            contrast_factor,
            ink1,
            ink2,
            paper,
            misalign_px,
        ),
        2 => render_bayer(src, out, width, height, cell, contrast_factor, ink1),
        3 => render_atkinson(src, out, width, height, total_pixels, contrast_factor, ink1),
        _ => render_stipple(src, out, width, height, cell, contrast_factor, ink1),
    }

    if grain_amount > 0.0 {
        let amp = (grain_amount * 0.4).min(40.0);
        let scale_noise = 2.0 * amp;
        for px in 0..total_pixels {
            let noise = js_round((deterministic_hash01(px as u32) - 0.5) * scale_noise) as i32;
            let idx = px * 4;
            out[idx] = clamp_byte_i32(out[idx] as i32 + noise);
            out[idx + 1] = clamp_byte_i32(out[idx + 1] as i32 + noise);
            out[idx + 2] = clamp_byte_i32(out[idx + 2] as i32 + noise);
        }
    }
}

#[allow(clippy::too_many_arguments)]
fn render_halftone(
    src: &[u8],
    out: &mut [u8],
    width: usize,
    height: usize,
    cell: usize,
    contrast_factor: f64,
    ink1: [u8; 3],
    cos_a: f64,
    sin_a: f64,
    use_angle: bool,
) {
    let cell_f = cell as f64;
    let half_cell = cell_f * 0.5;

    if !use_angle {
        let radius_scale = cell_f * 0.56;
        let mut cy = 0usize;
        while cy < height {
            let max_y = (cy + cell).min(height);
            let mut cx = 0usize;
            while cx < width {
                let max_x = (cx + cell).min(width);
                let mut sum = 0.0f64;
                let count = (max_y - cy) * (max_x - cx);
                for y in cy..max_y {
                    let row_base = y * width;
                    for x in cx..max_x {
                        sum += luma_at(src, (row_base + x) * 4);
                    }
                }
                let lum = apply_contrast01(sum / (count.max(1) as f64), contrast_factor);
                let radius = radius_scale * (1.0 - lum).sqrt();
                let mid_x = cx as f64 + half_cell;
                let mid_y = cy as f64 + half_cell;
                let r2 = radius * radius;

                for y in cy..max_y {
                    let dy = y as f64 + 0.5 - mid_y;
                    let dy2 = dy * dy;
                    let row_base = y * width;
                    for x in cx..max_x {
                        let dx = x as f64 + 0.5 - mid_x;
                        if dx * dx + dy2 <= r2 {
                            let idx = (row_base + x) * 4;
                            out[idx] = ink1[0];
                            out[idx + 1] = ink1[1];
                            out[idx + 2] = ink1[2];
                        }
                    }
                }
                cx += cell;
            }
            cy += cell;
        }
    } else {
        let half_w = width as f64 * 0.5;
        let half_h = height as f64 * 0.5;
        let inv_cell = 1.0 / cell_f;
        let radius_scale = cell_f * 0.56;
        let max_x_f = (width - 1) as f64;
        let max_y_f = (height - 1) as f64;

        for y in 0..height {
            let dy0 = y as f64 - half_h;
            let dy_sin = dy0 * sin_a;
            let dy_cos = dy0 * cos_a;
            let row_base = y * width;
            for x in 0..width {
                let dx0 = x as f64 - half_w;
                let rx = dx0 * cos_a - dy_sin;
                let ry = dx0 * sin_a + dy_cos;
                let gx = (rx * inv_cell).floor() * cell_f + half_cell;
                let gy = (ry * inv_cell).floor() * cell_f + half_cell;
                let sx = js_round(gx * cos_a + gy * sin_a + half_w).clamp(0.0, max_x_f) as usize;
                let sy = js_round(-gx * sin_a + gy * cos_a + half_h).clamp(0.0, max_y_f) as usize;
                let lum = apply_contrast01(luma_at(src, (sy * width + sx) * 4), contrast_factor);
                let radius = radius_scale * (1.0 - lum).sqrt();
                let ddx = rx - gx;
                let ddy = ry - gy;
                if ddx * ddx + ddy * ddy <= radius * radius {
                    let idx = (row_base + x) * 4;
                    out[idx] = ink1[0];
                    out[idx + 1] = ink1[1];
                    out[idx + 2] = ink1[2];
                }
            }
        }
    }
}

#[allow(clippy::too_many_arguments)]
fn render_risograph(
    src: &[u8],
    out: &mut [u8],
    width: usize,
    height: usize,
    contrast_factor: f64,
    ink1: [u8; 3],
    ink2: [u8; 3],
    paper: [u8; 3],
    misalign_px: f64,
) {
    let shift = js_round(misalign_px).clamp(-16.0, 16.0) as isize;
    let shift_y = js_round(shift as f64 * 0.5) as isize;
    let max_x = (width - 1) as isize;
    let max_y = (height - 1) as isize;
    let inv_255 = 1.0 / 255.0;

    let ink1_f = [ink1[0] as f64, ink1[1] as f64, ink1[2] as f64];
    let ink2_f = [ink2[0] as f64, ink2[1] as f64, ink2[2] as f64];

    // Precompute the 3 non-paper ink overprint colors once per frame.
    let c1 = [
        js_round((paper[0] as f64 * ink1_f[0]) / 255.0) as u8,
        js_round((paper[1] as f64 * ink1_f[1]) / 255.0) as u8,
        js_round((paper[2] as f64 * ink1_f[2]) / 255.0) as u8,
    ];
    let c2 = [
        js_round((paper[0] as f64 * ink2_f[0]) / 255.0) as u8,
        js_round((paper[1] as f64 * ink2_f[1]) / 255.0) as u8,
        js_round((paper[2] as f64 * ink2_f[2]) / 255.0) as u8,
    ];
    let c12 = [
        js_round((c1[0] as f64 * ink2_f[0]) / 255.0) as u8,
        js_round((c1[1] as f64 * ink2_f[1]) / 255.0) as u8,
        js_round((c1[2] as f64 * ink2_f[2]) / 255.0) as u8,
    ];

    for y in 0..height {
        let bayer_row = &BAYER_4X4[y & 3];
        let sy = (y as isize + shift_y).clamp(0, max_y) as usize;
        let row1 = y * width;
        let row2 = sy * width;

        for x in 0..width {
            let thresh = (bayer_row[x & 3] as f64 + 0.5) * (1.0 / 16.0);

            let idx1 = (row1 + x) * 4;
            let lum1_raw = 0.55 * (src[idx1] as f64 * inv_255)
                + 0.35 * (src[idx1 + 1] as f64 * inv_255)
                + 0.10 * (src[idx1 + 2] as f64 * inv_255);
            let lum1 = apply_contrast01(lum1_raw, contrast_factor);
            let hit1 = 1.0 - lum1 > thresh;

            let sx = (x as isize - shift).clamp(0, max_x) as usize;
            let idx2 = (row2 + sx) * 4;
            let lum2_raw = 0.15 * (src[idx2] as f64 * inv_255)
                + 0.45 * (src[idx2 + 1] as f64 * inv_255)
                + 0.40 * (src[idx2 + 2] as f64 * inv_255);
            let lum2 = apply_contrast01(lum2_raw, contrast_factor);
            let hit2 = 1.0 - lum2 > thresh * 0.92;

            let color = match (hit1, hit2) {
                (false, false) => continue,
                (true, false) => c1,
                (false, true) => c2,
                (true, true) => c12,
            };
            out[idx1] = color[0];
            out[idx1 + 1] = color[1];
            out[idx1 + 2] = color[2];
        }
    }
}

fn render_bayer(
    src: &[u8],
    out: &mut [u8],
    width: usize,
    height: usize,
    cell: usize,
    contrast_factor: f64,
    ink1: [u8; 3],
) {
    let scale = js_round(cell as f64 * 0.5).clamp(1.0, 8.0) as usize;
    for y in 0..height {
        let bayer_row = &BAYER_4X4[(y / scale) & 3];
        let row_base = y * width;
        for x in 0..width {
            let idx = (row_base + x) * 4;
            let lum = apply_contrast01(luma_at(src, idx), contrast_factor);
            let threshold = (bayer_row[(x / scale) & 3] as f64 + 0.5) * (1.0 / 16.0);
            if lum < threshold {
                out[idx] = ink1[0];
                out[idx + 1] = ink1[1];
                out[idx + 2] = ink1[2];
            }
        }
    }
}

fn render_atkinson(
    src: &[u8],
    out: &mut [u8],
    width: usize,
    height: usize,
    total_pixels: usize,
    contrast_factor: f64,
    ink1: [u8; 3],
) {
    ATKINSON_BUF.with(|cell_ref| {
        let mut buf_vec = cell_ref.borrow_mut();
        if buf_vec.len() < total_pixels {
            buf_vec.resize(total_pixels, 0.0);
        }
        let buf = &mut buf_vec[..total_pixels];
        for (i, slot) in buf.iter_mut().enumerate() {
            *slot = apply_contrast01(luma_at(src, i * 4), contrast_factor) as f32;
        }

        for y in 0..height {
            let row_base = y * width;
            let has_y1 = y + 1 < height;
            let has_y2 = y + 2 < height;
            let next_row = row_base + width;
            let next_row2 = row_base + width * 2;
            for x in 0..width {
                let pos = row_base + x;
                let old_val = buf[pos];
                let new_val = if old_val < 0.5 { 0.0f32 } else { 1.0f32 };
                let err = (old_val - new_val) * 0.125f32;

                if new_val == 0.0 {
                    let idx = pos * 4;
                    out[idx] = ink1[0];
                    out[idx + 1] = ink1[1];
                    out[idx + 2] = ink1[2];
                }

                if x + 1 < width {
                    buf[pos + 1] += err;
                }
                if x + 2 < width {
                    buf[pos + 2] += err;
                }
                if has_y1 {
                    if x > 0 {
                        buf[next_row + x - 1] += err;
                    }
                    buf[next_row + x] += err;
                    if x + 1 < width {
                        buf[next_row + x + 1] += err;
                    }
                }
                if has_y2 {
                    buf[next_row2 + x] += err;
                }
            }
        }
    });
}

fn render_stipple(
    src: &[u8],
    out: &mut [u8],
    width: usize,
    height: usize,
    cell: usize,
    contrast_factor: f64,
    ink1: [u8; 3],
) {
    let scale = js_round(cell as f64 / 3.0).clamp(1.0, 6.0) as usize;
    let mut y = 0usize;
    while y < height {
        let max_y = (y + scale).min(height);
        let mut x = 0usize;
        while x < width {
            let lum = apply_contrast01(luma_at(src, (y * width + x) * 4), contrast_factor);
            let seed1 = (x as u32)
                .wrapping_mul(374761393)
                .wrapping_add((y as u32).wrapping_mul(668265263));
            let seed2 = seed1 ^ 0x27d4eb2d;
            let hash = (deterministic_hash01(seed1) + deterministic_hash01(seed2)) * 0.5;
            if 1.0 - lum > hash {
                let max_x = (x + scale).min(width);
                for py in y..max_y {
                    let row_base = py * width;
                    for px in x..max_x {
                        let idx = (row_base + px) * 4;
                        out[idx] = ink1[0];
                        out[idx + 1] = ink1[1];
                        out[idx + 2] = ink1[2];
                    }
                }
            }
            x += scale;
        }
        y += scale;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make_gradient(w: usize, h: usize) -> Vec<u8> {
        let mut buf = vec![0u8; w * h * 4];
        for y in 0..h {
            for x in 0..w {
                let idx = (y * w + x) * 4;
                let v = ((x * 255) / w.max(1)) as u8;
                buf[idx] = v;
                buf[idx + 1] = v;
                buf[idx + 2] = v;
                buf[idx + 3] = 255;
            }
        }
        buf
    }

    #[test]
    fn splitmix32_stays_bounded_and_deterministic() {
        assert_eq!(deterministic_hash01(0), deterministic_hash01(0));
        for i in 0..1024u32 {
            let h = deterministic_hash01(i);
            assert!((0.0..1.0).contains(&h));
        }
    }

    #[test]
    fn renders_ink_and_paper_across_all_five_modes() {
        let w = 24;
        let h = 24;
        let src = make_gradient(w, h);
        let paper = [245, 244, 240];
        let ink1 = [24, 25, 27];
        let ink2 = [255, 87, 34];

        for mode in 0..=4 {
            let mut out = vec![0u8; src.len()];
            let angle = std::f64::consts::FRAC_PI_4;
            render_print_fx_core(
                &src,
                &mut out,
                w,
                h,
                mode,
                6.0,
                10.0,
                ink1,
                ink2,
                paper,
                2.0,
                0.0,
                angle.cos(),
                angle.sin(),
                mode == 0,
            );
            let mut has_paper = false;
            let mut has_ink = false;
            for px in out.as_chunks::<4>().0 {
                assert_eq!(px[3], 255);
                if px[0] == paper[0] && px[1] == paper[1] && px[2] == paper[2] {
                    has_paper = true;
                } else {
                    has_ink = true;
                }
            }
            assert!(has_paper, "mode {mode} should preserve paper pixels");
            assert!(has_ink, "mode {mode} should draw ink pixels");
        }
    }

    #[test]
    fn handles_one_by_one_and_empty_slices_safely() {
        let src = [0u8, 0, 0, 255];
        let mut out = [0u8; 4];
        for mode in 0..=4 {
            render_print_fx_core(
                &src,
                &mut out,
                1,
                1,
                mode,
                6.0,
                0.0,
                [10, 10, 10],
                [255, 87, 34],
                [250, 250, 250],
                0.0,
                12.0,
                1.0,
                0.0,
                false,
            );
            assert_eq!(out[3], 255);
        }
        let mut empty = [];
        render_print_fx_core(
            &[],
            &mut empty,
            0,
            0,
            0,
            6.0,
            0.0,
            [0, 0, 0],
            [0, 0, 0],
            [255, 255, 255],
            0.0,
            0.0,
            1.0,
            0.0,
            false,
        );
    }
}
