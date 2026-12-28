/**
 * The outline of a mesh: every edge where two faces meet at more than
 * `angle` degrees, plus open edges. Same result as Three's EdgesGeometry, on
 * plain arrays, so it can run in a worker (edge-lines.worker.ts).
 */
export type EdgeJob = { positions: Float32Array; index: Uint32Array | null; angle: number };

export function edgeLines({ positions: p, index, angle }: EdgeJob): Float32Array {
  const limit = Math.cos((Math.PI / 180) * angle);
  const count = index ? index.length : p.length / 3;
  const out: number[] = [];
  type Edge = { from: number; to: number; nx: number; ny: number; nz: number };
  const open = new Map<string, Edge | null>();
  const v = [0, 0, 0];
  const key = ["", "", ""];
  for (let i = 0; i < count; i += 3) {
    for (let j = 0; j < 3; j++) {
      const n = index ? index[i + j] : i + j;
      v[j] = n;
      key[j] = `${Math.round(p[n * 3] * 1e4)},${Math.round(p[n * 3 + 1] * 1e4)},${Math.round(p[n * 3 + 2] * 1e4)}`;
    }
    if (key[0] === key[1] || key[1] === key[2] || key[2] === key[0]) continue;
    const [a, b, c] = [v[0] * 3, v[1] * 3, v[2] * 3];
    const [ux, uy, uz] = [p[c] - p[b], p[c + 1] - p[b + 1], p[c + 2] - p[b + 2]];
    const [wx, wy, wz] = [p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]];
    let nx = uy * wz - uz * wy;
    let ny = uz * wx - ux * wz;
    let nz = ux * wy - uy * wx;
    const l = nx * nx + ny * ny + nz * nz;
    const k = l > 0 ? 1 / Math.sqrt(l) : 0;
    nx *= k;
    ny *= k;
    nz *= k;
    for (let j = 0; j < 3; j++) {
      const m = (j + 1) % 3;
      const back = `${key[m]}_${key[j]}`;
      const here = `${key[j]}_${key[m]}`;
      const twin = open.get(back);
      if (twin) {
        if (nx * twin.nx + ny * twin.ny + nz * twin.nz <= limit) {
          const [s, e] = [v[j] * 3, v[m] * 3];
          out.push(p[s], p[s + 1], p[s + 2], p[e], p[e + 1], p[e + 2]);
        }
        open.set(back, null);
      } else if (!open.has(here)) open.set(here, { from: v[j], to: v[m], nx, ny, nz });
    }
  }
  for (const e of open.values()) {
    if (!e) continue;
    const [s, t] = [e.from * 3, e.to * 3];
    out.push(p[s], p[s + 1], p[s + 2], p[t], p[t + 1], p[t + 2]);
  }
  return new Float32Array(out);
}
