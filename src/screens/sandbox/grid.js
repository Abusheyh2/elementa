// Single source of truth for the sandbox grid dimensions and render scale. Pure (no DOM / three).
export const W = 96;                       // cells along x
export const H = 96;                       // cells along y (up)
export const D = 96;                       // cells along z
export const CHUNK = 8;                    // activity / remesh chunk edge (must divide W, H, D)
export const WORLD = 48;                   // world units across the box (on-screen size stays fixed)
export const VOX = WORLD / Math.max(W, D); // world size of one voxel (0.5 at 96)
export const SCALE = W / 48;               // detail factor relative to the original 48-cell design
export const BRUSH_RADII = [1, 2, 4];      // brush sizes 1/2/3 -> sphere radius in cells
