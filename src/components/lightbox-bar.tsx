import { BackChevron, glassButton, trackSheen } from "@/components/glass-button";

/**
 * The top of every image close-up: "Back to Project" on the left, the
 * 01 / 03 count on the right. Not an ✕ — the project window has one in that
 * corner, and a second one here read as leaving the whole project rather than
 * just the close-up (Reid, Dec 27). The page underneath never moves, so this
 * returns to exactly where the visitor was.
 */
export function LightboxBar({ index, count, onBack }: { index: number; count: number; onBack: () => void }) {
  return (
    <div className="flex items-center justify-between px-6 py-5">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onBack();
        }}
        onMouseMove={trackSheen}
        className={`lightbox-back ${glassButton({ touch: true, sheen: true, className: "text-button text-button--sized gap-2.5" })}`}
      >
        <BackChevron />
        Back to Project
      </button>
      <span className="text-[10px] tracking-[0.3em] uppercase text-foreground/70">
        {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
      </span>
    </div>
  );
}
