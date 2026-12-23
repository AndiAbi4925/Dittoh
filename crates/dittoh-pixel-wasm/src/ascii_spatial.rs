const BAYER_4X4: [[u8; 4]; 4] = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

const BAYER_8X8: [u8; 64] = [
    0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60,
    28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15,
    47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
];

const BRAILLE_BITS: [[u8; 2]; 4] = [[0x01, 0x08], [0x02, 0x10], [0x04, 0x20], [0x40, 0x80]];

#[inline(always)]
fn apply_tonal_fast(
    lum01: f64,
    brightness: f64,
    contrast_factor: f64,
    has_contrast: bool,
    inv_gamma: f64,
    has_gamma: bool,
) -> f64 {
    let mut v = lum01.clamp(0.0, 1.0);
    if brightness != 0.0 {
        v = (v + brightness * 0.01).clamp(0.0, 1.0);
    }
    if has_contrast {
        v = (contrast_factor * (v - 0.5) + 0.5).clamp(0.0, 1.0);
    }
    if has_gamma {
        v = v.powf(inv_gamma).clamp(0.0, 1.0);
    }
    v
}

/// Computes compact per-cell Braille (2x4) or Quadrant (2x2) bitmasks into `out_masks`.
///
/// - `is_braille == true`: writes 8-bit Unicode Braille pattern masks (`0..=255`).
/// - `is_braille == false`: writes 4-bit Quadrant block masks (`0..=15`).
/// - `dither_mode`: `0` = none, `1` = bayer-4x4, `2` = bayer-8x8, `3` = error-diffusion bayer fallback.
#[allow(clippy::too_many_arguments)]
pub fn compute_ascii_spatial_masks_core(
    src: &[u8],
    opaque: &[u8],
    out_masks: &mut [u8],
    src_width: usize,
    src_height: usize,
    columns: usize,
    rows: usize,
    is_braille: bool,
    alpha_threshold: u8,
    brightness: f64,
    contrast: f64,
    gamma: f64,
    dark_bg: bool,
    invert: bool,
    alpha_silhouette_fallback: bool,
    dither_mode: u32,
) {
    let Some(total_cells) = columns.checked_mul(rows) else {
        return;
    };
    let Some(total_bytes) = src_width
        .checked_mul(src_height)
        .and_then(|p| p.checked_mul(4))
    else {
        return;
    };
    if total_cells == 0
        || total_bytes == 0
        || src.len() < total_bytes
        || opaque.len() < total_cells
        || out_masks.len() < total_cells
    {
        return;
    }

    let sub_rows: usize = if is_braille { 4 } else { 2 };
    let sub_cols: usize = 2;
    let cell_w = src_width as f64 / columns as f64;
    let cell_h = src_height as f64 / rows as f64;
    let sub_w = cell_w / sub_cols as f64;
    let sub_h = cell_h / sub_rows as f64;

    let safe_brightness = brightness.clamp(-100.0, 100.0);
    let safe_contrast = contrast.clamp(-100.0, 100.0);
    let has_contrast = safe_contrast != 0.0;
    let contrast_factor = if has_contrast {
        let c = safe_contrast * 2.55;
        (259.0 * (c + 255.0)) / (255.0 * (259.0 - c))
    } else {
        1.0
    };
    let safe_gamma = gamma.clamp(0.25, 3.0);
    let has_gamma = (safe_gamma - 1.0).abs() > 1e-4;
    let inv_gamma = 1.0 / safe_gamma;

    let alpha_thr = alpha_threshold as f64;
    let flip = invert ^ alpha_silhouette_fallback;
    let max_x_i = (src_width - 1) as isize;
    let max_y_i = (src_height - 1) as isize;
    let sw_i = src_width as isize;
    let sh_i = src_height as isize;

    for row in 0..rows {
        let base_y = row as f64 * cell_h;
        for col in 0..columns {
            let flat = row * columns + col;
            if opaque[flat] == 0 {
                out_masks[flat] = 0;
                continue;
            }
            let base_x = col as f64 * cell_w;
            let mut mask = 0u8;

            for (sy, braille_row) in BRAILLE_BITS.iter().enumerate().take(sub_rows) {
                let y0 = base_y + sy as f64 * sub_h;
                let y1 = y0 + sub_h;
                let sy0 = (y0.floor() as isize).clamp(0, max_y_i) as usize;
                let sy1 = (y1.ceil() as isize).clamp(sy0 as isize + 1, sh_i) as usize;

                for (sx, &braille_bit) in braille_row.iter().enumerate().take(sub_cols) {
                    let x0 = base_x + sx as f64 * sub_w;
                    let x1 = x0 + sub_w;
                    let sx0 = (x0.floor() as isize).clamp(0, max_x_i) as usize;
                    let sx1 = (x1.ceil() as isize).clamp(sx0 as isize + 1, sw_i) as usize;

                    let mut sum_a = 0u64;
                    let mut sum_r = 0u64;
                    let mut sum_g = 0u64;
                    let mut sum_b = 0u64;
                    let count = (sy1 - sy0) * (sx1 - sx0);

                    for py in sy0..sy1 {
                        let base = py * src_width;
                        for px in sx0..sx1 {
                            let idx = (base + px) * 4;
                            let a = src[idx + 3] as u64;
                            sum_a += a;
                            if a > 0 {
                                sum_r += (src[idx] as u64) * a;
                                sum_g += (src[idx + 1] as u64) * a;
                                sum_b += (src[idx + 2] as u64) * a;
                            }
                        }
                    }

                    if count == 0 || (sum_a as f64 / count as f64) < alpha_thr || sum_a == 0 {
                        continue;
                    }

                    let inv_a = 1.0 / (sum_a as f64);
                    let r = sum_r as f64 * inv_a;
                    let g = sum_g as f64 * inv_a;
                    let b = sum_b as f64 * inv_a;
                    let raw_lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255.0;
                    let lum = apply_tonal_fast(
                        raw_lum,
                        safe_brightness,
                        contrast_factor,
                        has_contrast,
                        inv_gamma,
                        has_gamma,
                    );

                    let mut density = if dark_bg { lum } else { 1.0 - lum };
                    if flip {
                        density = 1.0 - density;
                    }

                    let dr = row * sub_rows + sy;
                    let dc = col * sub_cols + sx;
                    let bias = match dither_mode {
                        1 => ((BAYER_4X4[dr & 3][dc & 3] as f64 / 16.0) - 0.5) * 0.75,
                        2 => ((BAYER_8X8[((dr & 7) << 3) | (dc & 7)] as f64 / 64.0) - 0.5) * 0.75,
                        3 => ((BAYER_4X4[dr & 3][dc & 3] as f64 / 16.0) - 0.5) * 0.65,
                        _ => 0.0,
                    };

                    if density + bias >= 0.5 {
                        if is_braille {
                            mask |= braille_bit;
                        } else {
                            mask |= 1u8 << (sy * 2 + sx);
                        }
                    }
                }
            }

            out_masks[flat] = mask;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn encodes_full_black_and_full_white_braille_masks_accurately() {
        // 4x8 black block -> all 8 dots lit (0xff) on light background
        let black = [[0u8, 0, 0, 255]; 4 * 8]
            .into_iter()
            .flatten()
            .collect::<Vec<_>>();
        let opaque = [1u8];
        let mut out = [0u8];
        compute_ascii_spatial_masks_core(
            &black, &opaque, &mut out, 4, 8, 1, 1, true, 24, 0.0, 0.0, 1.0, false, false, false, 0,
        );
        assert_eq!(out[0], 0xff);

        // Inverted -> 0x00
        compute_ascii_spatial_masks_core(
            &black, &opaque, &mut out, 4, 8, 1, 1, true, 24, 0.0, 0.0, 1.0, false, true, false, 0,
        );
        assert_eq!(out[0], 0x00);
    }

    #[test]
    fn skips_transparent_cells_in_quadrant_mode() {
        let src = vec![0u8; 4 * 4 * 4];
        let opaque = [0u8; 4];
        let mut out = [99u8; 4];
        compute_ascii_spatial_masks_core(
            &src, &opaque, &mut out, 4, 4, 2, 2, false, 24, 0.0, 0.0, 1.0, false, false, false, 1,
        );
        assert_eq!(out, [0, 0, 0, 0]);
    }
}
