import { StruckThroughIcon } from "@/components/struck-through-icon";

// The `.tabler-icon` rule does not scale this icon up: it is drawn 14.5px wide on its 16px grid, with the stroke of a Tabler icon once scaled.
const GRID_SIZE = 16;

// The strokes lean like the ones of a typed hash, and the bars shift with them.
const HASH_PATH = "M6.5 1.75 4.75 14.25M11.25 1.75 9.5 14.25M2.5 5.5h12M1.5 10.5h12";

export function TagIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`}
      width={GRID_SIZE}
      height={GRID_SIZE}
      fill="none"
      aria-hidden
      className={className}
    >
      <path d={HASH_PATH} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  );
}

export function NoTagIcon() {
  return <StruckThroughIcon svgPath={HASH_PATH} />;
}
