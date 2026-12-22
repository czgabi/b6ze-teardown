// The motion formulas of the page, apart from everything else so that they can be tested. All of them give the same path at 30, 60 or 144 pictures a second.
const { exp, max, min, sqrt } = Math;
// a critically damped spring, solved exactly over dt: x at speed v is pulled to g and never swings past it from rest. Moving g keeps the speed. w = stiffness (1/s); half way after 1.7/w, 98 % after 5.8/w, and it trails a steadily moving goal by 2/w seconds
export const spring = (x, v, g, w, dt) => { const d = x - g, j = v + w * d, k = exp(-w * dt); return [g + (d + j * dt) * k, (v - w * j * dt) * k]; };
export const share = (dt, tau) => 1 - exp(-dt / tau); // of the rest of the way, for simple trailing
// speed of the guide (steps a second) on its way over `dist` steps: fast over many, the last one at its own pace, and braking softly over the last third of a second
export function pace(dist, slow, fast = slow, brake = .35) { const v = slow + max(0, max(fast, slow) - slow) * min(1, max(0, (dist - 1) / .6)); return v * min(1, max(.08, sqrt(dist / (v * brake / 2)))); }
