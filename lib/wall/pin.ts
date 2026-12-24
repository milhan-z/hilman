export type Corner = [x: number, y: number];
/** Top left, top right, bottom right, bottom left. */
export type Corners = [Corner, Corner, Corner, Corner];

/**
 * The CSS that pulls a picture onto four corners, the way a projector's
 * picture is pulled onto a wall it does not face straight. (The square to
 * quadrilateral mapping of Heckbert's thesis, 1989.)
 */
export function pin(width: number, height: number, [a, b, c, d]: Corners): string {
  const dx1 = b[0] - c[0];
  const dx2 = d[0] - c[0];
  const dx3 = a[0] - b[0] + c[0] - d[0];
  const dy1 = b[1] - c[1];
  const dy2 = d[1] - c[1];
  const dy3 = a[1] - b[1] + c[1] - d[1];
  const whole = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / whole;
  const h = (dx1 * dy3 - dx3 * dy1) / whole;
  const across = [(b[0] - a[0] + g * b[0]) / width, (b[1] - a[1] + g * b[1]) / width, g / width];
  const down = [(d[0] - a[0] + h * d[0]) / height, (d[1] - a[1] + h * d[1]) / height, h / height];
  return `matrix3d(${[across[0], across[1], 0, across[2], down[0], down[1], 0, down[2], 0, 0, 1, 0, a[0], a[1], 0, 1].join(",")})`;
}

/** Whether four corners still make a picture: going round, every one turns right. */
export function fits(corners: Corners): boolean {
  return corners.every((corner, i) => {
    const next = corners[(i + 1) % 4];
    const after = corners[(i + 2) % 4];
    return (next[0] - corner[0]) * (after[1] - next[1]) - (next[1] - corner[1]) * (after[0] - next[0]) > 0;
  });
}
