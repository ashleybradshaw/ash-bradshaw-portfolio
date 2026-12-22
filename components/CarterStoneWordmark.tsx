import {
  CARTER_STONE_WORDMARK_FRAME,
  CARTER_STONE_WORDMARK_PATH,
  CARTER_STONE_WORDMARK_VIEWBOX,
} from "@/lib/carter-stone-wordmark-path";

const WORDMARK_WIDTH_PERCENT =
  (CARTER_STONE_WORDMARK_FRAME.width / CARTER_STONE_WORDMARK_FRAME.frameWidth) *
  100;

/** Centred CARTER & STONE overlay sized to the live Omvtj wordmark frame. */
export function CarterStoneWordmark({ className = "" }: { className?: string }) {
  const { x, y, width, height } = CARTER_STONE_WORDMARK_VIEWBOX;
  return (
    <div
      className={`pointer-events-none absolute inset-0 flex items-center justify-center ${className}`}
    >
      <svg
        viewBox={`${x} ${y} ${width} ${height}`}
        aria-hidden="true"
        className="block h-auto"
        style={{
          width: `${WORDMARK_WIDTH_PERCENT}%`,
          aspectRatio: `${width} / ${height}`,
        }}
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="geometricPrecision"
      >
        <path d={CARTER_STONE_WORDMARK_PATH} fill="#ffffff" />
      </svg>
    </div>
  );
}
