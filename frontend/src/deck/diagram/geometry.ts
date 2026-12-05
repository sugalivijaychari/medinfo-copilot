// The arithmetic behind a diagram's arrows. Every diagram is drawn on a canvas of fixed
// size, so a point is simply pixels from the canvas's top-left corner.
export type Point = [number, number];

const CORNER_RADIUS = 10;
const HEAD_LENGTH = 11;
const HEAD_HALF_WIDTH = 5.5;

/** The point that lies `distance` before `end` on the straight line from `start`. */
export function pulledBack(start: Point, end: Point, distance: number): Point {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]) || 1;
  const share = distance / length;
  return [end[0] - (end[0] - start[0]) * share, end[1] - (end[1] - start[1]) * share];
}

/** An SVG path through the points in order, with every corner rounded. */
export function roundedPath(points: Point[]): string {
  let path = `M${points[0][0]},${points[0][1]}`;
  for (let index = 1; index < points.length - 1; index++) {
    const corner = points[index];
    const before = points[index - 1];
    const after = points[index + 1];
    const reach = Math.min(
      CORNER_RADIUS,
      Math.hypot(corner[0] - before[0], corner[1] - before[1]) / 2,
      Math.hypot(after[0] - corner[0], after[1] - corner[1]) / 2,
    );
    const entry = pulledBack(before, corner, reach);
    const exit = pulledBack(after, corner, reach);
    path += ` L${entry[0]},${entry[1]} Q${corner[0]},${corner[1]} ${exit[0]},${exit[1]}`;
  }
  const last = points[points.length - 1];
  return `${path} L${last[0]},${last[1]}`;
}

/** Where the line must stop so that it ends inside the arrowhead, not past its tip. */
export function lineEndFor(start: Point, tip: Point): Point {
  return pulledBack(start, tip, HEAD_LENGTH - 2);
}

/** The three corners of an arrowhead with its tip at `tip`, pointing away from `start`. */
export function arrowHead(start: Point, tip: Point): string {
  const base = pulledBack(start, tip, HEAD_LENGTH);
  const length = Math.hypot(tip[0] - start[0], tip[1] - start[1]) || 1;
  const acrossX = (-(tip[1] - start[1]) / length) * HEAD_HALF_WIDTH;
  const acrossY = ((tip[0] - start[0]) / length) * HEAD_HALF_WIDTH;
  return `${tip[0]},${tip[1]} ${base[0] + acrossX},${base[1] + acrossY} ${base[0] - acrossX},${base[1] - acrossY}`;
}
