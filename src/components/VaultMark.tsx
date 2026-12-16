import type { SVGProps } from "react";

/** Stash vault mark: neobrutalist safe with yellow face, inner panel, dial, keyhole, hinge tabs and hard shadow. */
export function VaultMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 72 68"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      {/* Hard drop shadow */}
      <rect
        x="11"
        y="12"
        width="57"
        height="52"
        rx="8"
        fill="var(--mark-ink, var(--ink, #161616))"
      />

      {/* Hinge tabs (on the left edge) */}
      <rect
        x="2"
        y="17"
        width="13"
        height="12"
        rx="2.5"
        fill="var(--mark-ink, var(--ink, #161616))"
      />
      <rect x="5.5" y="20.5" width="6" height="5" rx="1" fill="#ffd93d" />
      <rect
        x="2"
        y="39"
        width="13"
        height="12"
        rx="2.5"
        fill="var(--mark-ink, var(--ink, #161616))"
      />
      <rect x="5.5" y="42.5" width="6" height="5" rx="1" fill="#ffd93d" />

      {/* Safe body */}
      <rect
        x="9"
        y="7"
        width="56"
        height="52"
        rx="9"
        fill="#ffd93d"
        stroke="var(--mark-ink, var(--ink, #161616))"
        strokeWidth="4"
      />

      {/* Inner panel */}
      <rect
        x="16"
        y="14"
        width="42"
        height="38"
        rx="5"
        fill="none"
        stroke="var(--mark-ink, var(--ink, #161616))"
        strokeWidth="3.5"
      />

      {/* Dial ring */}
      <circle
        cx="37"
        cy="33"
        r="10.5"
        fill="none"
        stroke="var(--mark-ink, var(--ink, #161616))"
        strokeWidth="4"
      />

      {/* Dial spokes */}
      <path
        d="M37 18.5v4M37 43.5v4M22.5 33h4M47.5 33h4"
        stroke="var(--mark-ink, var(--ink, #161616))"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Keyhole */}
      <circle cx="37" cy="30.5" r="3.8" fill="var(--mark-ink, var(--ink, #161616))" />
      <path d="M35.2 33.2h3.6l0.6 6h-4.8z" fill="var(--mark-ink, var(--ink, #161616))" />
    </svg>
  );
}
