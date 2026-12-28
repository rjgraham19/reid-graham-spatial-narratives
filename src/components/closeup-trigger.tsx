import type { ReactNode } from "react";

/**
 * Whether pictures on the project pages open a larger, isolated view.
 *
 * Off (Reid, Dec 27): the view is still being designed, so for now nothing on
 * the site opens one. The finished work is kept in components/closeup.tsx and
 * on the branch `workshop/closeups`; set this to true to bring it back.
 */
export const CLOSEUPS_ENABLED: boolean = false;

/** Wraps a picture that opens the close-up. A plain box while that is off. */
export function CloseupTrigger({
  onClick,
  className = "",
  children,
  "aria-label": label,
  "data-closeup-origin": origin,
}: {
  onClick: () => void;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  "data-closeup-origin"?: string;
}) {
  if (!CLOSEUPS_ENABLED)
    return (
      <div data-static-picture className={className.replace(/\bcursor-zoom-in\b/, "")}>
        {children}
      </div>
    );
  return (
    <button type="button" onClick={onClick} className={className} aria-label={label} data-closeup-origin={origin}>
      {children}
    </button>
  );
}
