// Screen areas for 1 to 4 players, as shares of the screen from the top left.
export function viewLayout(n) {
  if (n <= 1) return [{ x: 0, y: 0, w: 1, h: 1 }];
  if (n === 2) return [0, 0.5].map((x) => ({ x, y: 0, w: 0.5, h: 1 }));
  return [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]].slice(0, n).map(([x, y]) => ({ x, y, w: 0.5, h: 0.5 }));
}
