type Point = { x: number; y: number };
export function direction(p: Point[]) {
  if (p.length < 478) return null;
  const width = p[454].x - p[234].x,
    height = p[152].y - p[10].y;
  if (width < 0.12 || height < 0.16) return null;
  function eye(
    a: number,
    b: number,
    top: number,
    bottom: number,
    iris: number,
  ) {
    const span = p[b].x - p[a].x;
    if (span < 0.018 || (p[bottom].y - p[top].y) / span < 0.15) return null;
    return [
      (p[iris].x - p[a].x) / span,
      (p[iris].y - (p[top].y + p[bottom].y) / 2) / span,
    ];
  }
  const l = eye(33, 133, 159, 145, 468),
    r = eye(362, 263, 386, 374, 473);
  return [
    (p[1].x - p[234].x) / width,
    (p[1].y - p[10].y) / height,
    ...(l && r ? [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2] : []),
  ];
}
export function away(base: number[], sample: number[]) {
  return sample.some(
    (x, i) => Math.abs(x - base[i]) > [0.145, 0.105, 0.105, 0.083][i],
  );
}
export class Reminders {
  count = 0;
  private since?: number;
  private back?: number;
  private armed = true;
  sample(t: number, off: boolean | null) {
    if (off !== true) this.since = undefined;
    if (off !== false) this.back = undefined;
    if (off === false && t - (this.back ??= t) >= 1000) this.armed = true;
    if (
      off === true &&
      this.armed &&
      this.count < 4 &&
      t - (this.since ??= t) >= 3000
    ) {
      this.count++;
      this.armed = false;
      return true;
    }
    return false;
  }
}
