const GRID_SIZE = 16;

// The stroke of `project-none.svg`, and the gap the faded icon leaves around it.
const STRIKE_PATH = "M2.5 13.5l11-11";
const STRIKE_GAP_CLIP_PATH =
  "path(evenodd, 'M0 0h16v16H0ZM.17 13.5 13.5.17l2.33 2.33L2.5 15.83Z') view-box";

// Faded and struck through, as the icon of a task without a project is a faded project struck through.
export function StruckThroughIcon({ svgPath }: { svgPath: string }) {
  return (
    <svg
      viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`}
      width={GRID_SIZE}
      height={GRID_SIZE}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      aria-hidden
    >
      <path d={svgPath} opacity={0.4} style={{ clipPath: STRIKE_GAP_CLIP_PATH }} />
      <path d={STRIKE_PATH} />
    </svg>
  );
}
