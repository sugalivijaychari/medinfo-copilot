// One arrow in a diagram: a line through the given points, corners rounded, with an
// arrowhead at the last point unless it is switched off.
import { arrowHead, lineEndFor, roundedPath, type Point } from "./geometry";
import { WIRE_COLOUR } from "./tones";

export function Wire({
  points,
  dashed = false,
  head = true,
}: {
  points: Point[];
  dashed?: boolean;
  head?: boolean; // false for a plain connecting line
}) {
  const tip = points[points.length - 1];
  const beforeTip = points[points.length - 2];
  const line = head ? [...points.slice(0, -1), lineEndFor(beforeTip, tip)] : points;
  return (
    <g>
      <path
        d={roundedPath(line)}
        fill="none"
        stroke={WIRE_COLOUR}
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray={dashed ? "5 6" : undefined}
      />
      {head && <polygon points={arrowHead(beforeTip, tip)} fill={WIRE_COLOUR} />}
    </g>
  );
}
