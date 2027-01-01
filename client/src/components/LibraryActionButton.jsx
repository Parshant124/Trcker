import React from "react";

const icons = {
  add: "M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4z M9 10h6 M12 7v6",
  remove: "M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4z M9 10h6",
  watched: "M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  unwatched: "M3 3l18 18 M9 5q8-2 13 7l-3 4 M6 7l-4 5q6 10 15 6 M10 10a3 3 0 0 0 4 4",
  complete: "M2 12l5 5L17 7 M12 16l2 2 8-9",
  reset: "M3 4v6h6 M3 10a9 9 0 1 1 2 8",
};

export function LibraryActionButton({ icon, label, compact = true, ...props }) {
  if (!compact) {
    const prefix = props["aria-pressed"] ? "✓ " : icon === "add" ? "+ " : "";
    return <button {...props}>{prefix}{label}</button>;
  }

  return (
    <button type="button" title={label} aria-label={label} {...props}>
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icons[icon]} />
      </svg>
    </button>
  );
}
