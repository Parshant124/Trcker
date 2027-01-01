import React from "react";
import { layoutsFor } from "../utils/libraryLayouts.js";

export function LibraryLayoutSwitcher({ view, layout, onChange }) {
  return (
    <div className="layout-picker" role="radiogroup" aria-label="Library layout">
      {layoutsFor(view).map(({ id, label, path }) => (
        <label key={id} title={label}>
          <input
            type="radio"
            name={`library-layout-${view}`}
            aria-label={label}
            value={id}
            checked={layout === id}
            onChange={() => onChange(id)}
          />
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d={path}
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </label>
      ))}
    </div>
  );
}
