// How far away the camera must stand so that a box fills the free part of the window. Shared by the camera and by the still picture that is up before the camera exists.
const { abs, max, sqrt, tan, PI } = Math, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const LENS = tan(27 * PI / 360);
// the corners of a box as seen from direction d (length 1): towards the eye, sideways, up
export function corners(lo, hi, d) { const l = sqrt(d[0] * d[0] + d[2] * d[2]) || 1, r = [d[2] / l, 0, -d[0] / l], u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]], c = lo.map((v, k) => (v + hi[k]) / 2); return Array.from({ length: 8 }, (_, k) => { const p = [0, 1, 2].map(i => (k >> i & 1 ? hi : lo)[i] - c[i]); return [dot(p, d), abs(dot(p, r)), abs(dot(p, u))]; }); }
// i = what covers the edges of the window, in pixels
export function distance(list, pad, W, H, i, lens = LENS) { const v = lens * max(.3, (H - i.t - i.b) / H) / pad, h = lens * W / H * max(.3, (W - i.l - i.r) / W) / pad; return list.reduce((a, [d, r, u]) => max(a, d + max(r / h, u / v)), 0); }
// room around the whole engine: a narrow picture needs more, or the throttle body is cut at the edge. The still picture uses the same
export const homePad = (W, H) => W < H * 1.15 ? .92 : .74;
