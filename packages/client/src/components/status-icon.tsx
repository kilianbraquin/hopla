import { cn } from "cn";
import type { TaskStatus } from "@/lib/api";
import { STATUS_LABELS } from "@/lib/format";

// The colors are important, down to the paths, so that they survive the highlight color a menu gives to the content of its items.
const STATUS_COLOR_CLASS_NAMES: Record<TaskStatus, string> = {
  BACKLOG: "text-status-backlog! *:text-inherit!",
  TODO: "text-status-todo! *:text-inherit!",
  IN_PROGRESS: "text-status-in-progress! *:text-inherit!",
  DONE: "text-status-done! *:text-inherit!",
  CANCELED: "text-status-canceled! *:text-inherit!",
};

// The `.tabler-icon` rule does not scale these icons up: they are drawn 15px wide on their 16px grid, the size of a Tabler circle once scaled.
const GRID_SIZE = 16;
const SVG_PROPS = {
  viewBox: `0 0 ${GRID_SIZE} ${GRID_SIZE}`,
  width: GRID_SIZE,
  height: GRID_SIZE,
  fill: "none",
};
const CENTER = GRID_SIZE / 2;
const RING = { cx: CENTER, cy: CENTER, r: 6.75, stroke: "currentColor", strokeWidth: 1.5 };
const DISC = { cx: CENTER, cy: CENTER, r: 7.5 };
// Eight wide dashes are the most legible at 16px and at 14px, although the four at 45° end off the grid and look softer at 1x.
const DASH_COUNT = 8;
const DASH_CHORD = 3;
const DASH_LENGTH = 2 * RING.r * Math.asin(DASH_CHORD / (2 * RING.r));
const DASH_PERIOD = (2 * Math.PI * RING.r) / DASH_COUNT;
// The offset centers a dash on each of the four cardinal points, which keeps the ring 15px wide, and the chord of these dashes runs between two half pixels.
const DASHED_RING = {
  ...RING,
  strokeDasharray: `${DASH_LENGTH} ${DASH_PERIOD - DASH_LENGTH}`,
  strokeDashoffset: DASH_LENGTH / 2,
};
// The edges of the half disc fall on half pixels, and it stays as far from the ring as the ring is thick.
const HALF_DISC_RADIUS = 4.5;
// The right half of an inner disc, from 12 to 6 o'clock.
const HALF_DISC_PATH = `M${CENTER} ${CENTER - HALF_DISC_RADIUS}A${HALF_DISC_RADIUS} ${HALF_DISC_RADIUS} 0 0 1 ${CENTER} ${CENTER + HALF_DISC_RADIUS}Z`;

// A glyph is the outline of a stroke √2 wide, with round ends, drawn at 45° between points whose coordinates are both whole or both halves: its edges then run along the diagonals of the pixels, which keeps them sharp at 1x as at 2x.
const GLYPH_STROKE_WIDTH = Math.SQRT2;

// A round end of the stroke of a glyph, or the round outside of its bend, drawn clockwise.
function glyphStrokeArc(dx: number, dy: number) {
  const radius = GLYPH_STROKE_WIDTH / 2;
  return `a${radius} ${radius} 0 0 1 ${dx} ${dy}`;
}

// The stroke of the check runs from 4.5,8.5 to 6.5,10.5 then to 11.5,5.5.
const CHECK_OUTLINE = `M5 8l1.5 1.5L11 5${glyphStrokeArc(1, 1)}L7 11${glyphStrokeArc(-1, 0)}L4 9${glyphStrokeArc(1, -1)}Z`;
// The strokes of the cross run from 5.5,5.5 to 10.5,10.5 and from 10.5,5.5 to 5.5,10.5.
const CROSS_OUTLINE = `M6 5l2 2 2-2${glyphStrokeArc(1, 1)}L9 8l2 2${glyphStrokeArc(-1, 1)}L8 9l-2 2${glyphStrokeArc(-1, -1)}L7 8 5 6${glyphStrokeArc(1, -1)}Z`;

type Disc = { cx: number; cy: number; r: number };

function discPath({ cx, cy, r }: Disc) {
  const diameter = 2 * r;
  return `M${cx} ${cy - r}a${r} ${r} 0 0 0 0 ${diameter}a${r} ${r} 0 0 0 0 ${-diameter}Z`;
}

// The glyph is a hole of the disc rather than drawn in the color of the panel, so that it shows the surface under the icon, hovered or not. No mask cuts it: WebKit draws a mask at the resolution of the page and stretches it once a pinch zooms the page, which blurs the glyph.
function CutOutDisc({ disc, glyphOutline }: { disc: Disc; glyphOutline: string }) {
  return <path d={`${discPath(disc)}${glyphOutline}`} fill="currentColor" fillRule="evenodd" />;
}

function StatusShape({ status }: { status: TaskStatus }) {
  switch (status) {
    case "BACKLOG":
      return <circle {...DASHED_RING} />;
    case "TODO":
      return <circle {...RING} />;
    case "IN_PROGRESS":
      return (
        <>
          <circle {...RING} />
          <path d={HALF_DISC_PATH} fill="currentColor" />
        </>
      );
    case "DONE":
      return <CutOutDisc disc={DISC} glyphOutline={CHECK_OUTLINE} />;
    case "CANCELED":
      return <CutOutDisc disc={DISC} glyphOutline={CROSS_OUTLINE} />;
  }
}

export function StatusIcon({ status }: { status: TaskStatus }) {
  return (
    <svg {...SVG_PROPS} aria-hidden className={STATUS_COLOR_CLASS_NAMES[status]}>
      <StatusShape status={status} />
    </svg>
  );
}

export function LabelledStatusIcon({
  status,
  className,
}: {
  status: TaskStatus;
  className?: string;
}) {
  const statusLabel = STATUS_LABELS[status];
  return (
    <span title={statusLabel} className={cn("flex shrink-0 [&>svg]:size-4", className)}>
      <StatusIcon status={status} />
      <span className="sr-only">{statusLabel}</span>
    </span>
  );
}
