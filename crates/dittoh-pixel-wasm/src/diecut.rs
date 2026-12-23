use std::cell::RefCell;

use crate::print_fx::js_round;

const EDT_INF: f32 = 1e12;
const TRANSPOSE_TILE: usize = 32;

struct EdtScratch {
    grid: Vec<f32>,
    transposed: Vec<f32>,
    line_out: Vec<f32>,
    v: Vec<i32>,
    z: Vec<f32>,
}

impl EdtScratch {
    const fn new() -> Self {
        Self {
            grid: Vec::new(),
            transposed: Vec::new(),
            line_out: Vec::new(),
            v: Vec::new(),
            z: Vec::new(),
        }
    }
}

thread_local! {
    static EDT_SCRATCH: RefCell<EdtScratch> = const { RefCell::new(EdtScratch::new()) };
}

#[inline(always)]
fn clamp_byte_f64(v: f64) -> u8 {
    let r = js_round(v);
    if r <= 0.0 {
        0
    } else if r >= 255.0 {
        255
    } else {
        r as u8
    }
}

/// 1D squared Euclidean distance transform (Felzenszwalb & Huttenlocher, O(n))
/// reusing pre-allocated `v` and `z` parabola envelope buffers.
#[inline]
fn edt1d(f: &[f32], n: usize, out: &mut [f32], v: &mut [i32], z: &mut [f32]) {
    if n == 0 {
        return;
    }
    let mut k: usize = 0;
    v[0] = 0;
    z[0] = -EDT_INF;
    z[1] = EDT_INF;

    for (q, &fq) in f.iter().enumerate().take(n).skip(1) {
        let qf = q as f32;
        let q2 = qf * qf;
        let mut s;
        loop {
            let vk = v[k] as usize;
            let vkf = vk as f32;
            s = ((fq + q2) - (f[vk] + vkf * vkf)) / (2.0 * (qf - vkf));
            if s > z[k] || k == 0 {
                break;
            }
            k -= 1;
        }
        k += 1;
        v[k] = q as i32;
        z[k] = s;
        z[k + 1] = EDT_INF;
    }

    k = 0;
    for (q, slot) in out.iter_mut().enumerate().take(n) {
        let qf = q as f32;
        while z[k + 1] < qf {
            k += 1;
        }
        let vk = v[k] as usize;
        let dx = qf - vk as f32;
        *slot = dx * dx + f[vk];
    }
}

/// L1-cache-friendly 32x32 tiled transpose: `dst[x * height + y] = src[y * width + x]`.
fn transpose_tiled(src: &[f32], dst: &mut [f32], width: usize, height: usize) {
    let mut y0 = 0;
    while y0 < height {
        let y_end = (y0 + TRANSPOSE_TILE).min(height);
        let mut x0 = 0;
        while x0 < width {
            let x_end = (x0 + TRANSPOSE_TILE).min(width);
            for y in y0..y_end {
                let row = y * width;
                for x in x0..x_end {
                    dst[x * height + y] = src[row + x];
                }
            }
            x0 += TRANSPOSE_TILE;
        }
        y0 += TRANSPOSE_TILE;
    }
}

/// Computes exact 2D Euclidean distance dilation around an RGBA alpha silhouette
/// and composites a smooth anti-aliased vinyl border (plus optional 1px outer hairline)
/// underneath the original foreground pixels.
#[allow(clippy::too_many_arguments)]
pub fn build_diecut_sticker_core(
    src: &[u8],
    out: &mut [u8],
    width: usize,
    height: usize,
    border_width_px: f64,
    border_rgb: [u8; 3],
    edge_rgb: Option<[u8; 3]>,
    alpha_threshold: u8,
) {
    let Some(total) = width.checked_mul(height) else {
        return;
    };
    let Some(total_bytes) = total.checked_mul(4) else {
        return;
    };
    if total == 0 || src.len() < total_bytes || out.len() < total_bytes {
        return;
    }

    let src = &src[..total_bytes];
    let out = &mut out[..total_bytes];

    let radius = border_width_px.max(0.0);
    if radius <= 0.0 {
        out.copy_from_slice(src);
        return;
    }

    out.fill(0);

    EDT_SCRATCH.with(|cell_ref| {
        let mut sc = cell_ref.borrow_mut();
        let max_dim = width.max(height);
        if sc.grid.len() < total {
            sc.grid.resize(total, 0.0);
        }
        if sc.transposed.len() < total {
            sc.transposed.resize(total, 0.0);
        }
        if sc.line_out.len() < max_dim {
            sc.line_out.resize(max_dim, 0.0);
        }
        if sc.v.len() < max_dim {
            sc.v.resize(max_dim, 0);
        }
        if sc.z.len() < max_dim + 1 {
            sc.z.resize(max_dim + 1, 0.0);
        }

        let EdtScratch {
            grid,
            transposed,
            line_out,
            v,
            z,
        } = &mut *sc;

        // 1. Seed binary silhouette into grid (0 on foreground, INF on background).
        for (slot, px) in grid[..total].iter_mut().zip(src.as_chunks::<4>().0) {
            *slot = if px[3] >= alpha_threshold {
                0.0
            } else {
                EDT_INF
            };
        }

        // 2. Tiled transpose -> cache-sequential vertical 1D EDT -> tiled transpose back.
        transpose_tiled(&grid[..total], &mut transposed[..total], width, height);
        for x in 0..width {
            let col_off = x * height;
            edt1d(
                &transposed[col_off..col_off + height],
                height,
                &mut line_out[..height],
                v,
                z,
            );
            transposed[col_off..col_off + height].copy_from_slice(&line_out[..height]);
        }
        transpose_tiled(&transposed[..total], &mut grid[..total], height, width);

        // 3. Horizontal 1D EDT fused directly with anti-aliased vinyl border compositing.
        let feather = 1.35f64;
        let two_feather = feather * 2.0;
        let r_inner = radius - feather;
        let r_outer = radius + feather;
        let r_outer_sq = ((r_outer + 0.01) * (r_outer + 0.01)) as f32;
        let hairline_lo = radius - 1.4;
        let hairline_hi = radius + 0.8;

        let (hair_r, hair_g, hair_b) = match edge_rgb {
            Some(er) => (
                js_round(border_rgb[0] as f64 * 0.72 + er[0] as f64 * 0.28),
                js_round(border_rgb[1] as f64 * 0.72 + er[1] as f64 * 0.28),
                js_round(border_rgb[2] as f64 * 0.72 + er[2] as f64 * 0.28),
            ),
            None => (
                border_rgb[0] as f64,
                border_rgb[1] as f64,
                border_rgb[2] as f64,
            ),
        };
        let has_edge = edge_rgb.is_some();
        let b_r_base = border_rgb[0] as f64;
        let b_g_base = border_rgb[1] as f64;
        let b_b_base = border_rgb[2] as f64;

        for y in 0..height {
            let row_off = y * width;
            edt1d(
                &grid[row_off..row_off + width],
                width,
                &mut line_out[..width],
                v,
                z,
            );

            for (x, &d_sq) in line_out[..width].iter().enumerate() {
                let idx = (row_off + x) * 4;
                let src_a_u8 = src[idx + 3];

                // Fast skip for pixels strictly outside the feathered border with zero source alpha.
                if d_sq > r_outer_sq && src_a_u8 == 0 {
                    continue;
                }

                // Fast copy for fully opaque source pixels (border underneath is 100% occluded).
                if src_a_u8 == 255 {
                    out[idx] = src[idx];
                    out[idx + 1] = src[idx + 1];
                    out[idx + 2] = src[idx + 2];
                    out[idx + 3] = 255;
                    continue;
                }

                // Match JS Math.sqrt(Math.max(0, rowOut[x])) rounded through Float32Array grid storage.
                let d = ((d_sq.max(0.0) as f64).sqrt() as f32) as f64;
                let src_a = src_a_u8 as f64 / 255.0;

                let border_a = if d <= r_inner {
                    1.0
                } else if d < r_outer {
                    ((r_outer - d) / two_feather).clamp(0.0, 1.0)
                } else {
                    0.0
                };

                if border_a <= 0.0 && src_a <= 0.0 {
                    continue;
                }

                let (br, bg, bb) = if has_edge && d >= hairline_lo && d <= hairline_hi {
                    (hair_r, hair_g, hair_b)
                } else {
                    (b_r_base, b_g_base, b_b_base)
                };

                let out_a = src_a + border_a * (1.0 - src_a);
                if out_a <= 0.0 {
                    continue;
                }

                if src_a_u8 == 0 {
                    out[idx] = br as u8;
                    out[idx + 1] = bg as u8;
                    out[idx + 2] = bb as u8;
                    out[idx + 3] = clamp_byte_f64(out_a * 255.0);
                    continue;
                }

                let border_w = border_a * (1.0 - src_a);
                out[idx] = clamp_byte_f64((src[idx] as f64 * src_a + br * border_w) / out_a);
                out[idx + 1] =
                    clamp_byte_f64((src[idx + 1] as f64 * src_a + bg * border_w) / out_a);
                out[idx + 2] =
                    clamp_byte_f64((src[idx + 2] as f64 * src_a + bb * border_w) / out_a);
                out[idx + 3] = clamp_byte_f64(out_a * 255.0);
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dilates_exact_euclidean_border_around_single_opaque_pixel() {
        let w = 31;
        let h = 31;
        let mut src = vec![0u8; w * h * 4];
        let center = (15 * w + 15) * 4;
        src[center] = 214;
        src[center + 1] = 85;
        src[center + 2] = 48;
        src[center + 3] = 255;

        let mut out = vec![0u8; src.len()];
        build_diecut_sticker_core(&src, &mut out, w, h, 6.0, [251, 248, 243], None, 32);

        // Center pixel preserved
        assert_eq!(&out[center..center + 4], &[214, 85, 48, 255]);
        // Pixel 4px away receives solid warm-paper vinyl border
        let near = (15 * w + 19) * 4;
        assert_eq!(&out[near..near + 4], &[251, 248, 243, 255]);
        // Distant corner stays fully transparent
        assert_eq!(out[3], 0);
    }

    #[test]
    fn preserves_passthrough_when_border_is_zero() {
        let src = [10u8, 20, 30, 128, 40, 50, 60, 255];
        let mut out = [0u8; 8];
        build_diecut_sticker_core(&src, &mut out, 2, 1, 0.0, [255, 255, 255], None, 32);
        assert_eq!(out, src);
    }
}
