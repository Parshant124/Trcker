import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useLibrary } from "../context/LibraryContext.jsx";
import { runBulk, targetsFor } from "../utils/bulkLibraryActions.js";

// Keep only the selection above Routes. Details and search are temporary detours.
export function useSelectionDraft() {
  const { pathname } = useLocation();
  const path = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  const [tab, setTab] = useState(path);
  const [enabled, setEnabled] = useState(false);
  const [ids, setIds] = useState(() => new Set());
  if (tab !== path && ["/", "/watchlist", "/watched"].includes(path)) {
    setTab(path);
    setEnabled(false);
    setIds(new Set());
  }
  return { enabled, setEnabled, ids, setIds };
}

export function useBulkSelection(items, { enabled, setEnabled, ids, setIds }) {
  const library = useLibrary();
  const [request, setRequest] = useState(null);
  const [result, setResult] = useState(null);
  const [processed, setProcessed] = useState(null);
  const lock = useRef(false);
  const byId = new Map(items.map(item => [item._id, item]));
  const selected = [...ids].map(id => byId.get(id)).filter(Boolean);

  function clear() {
    setIds(new Set());
    setResult(null);
  }

  function select(entries) {
    setIds(previous => new Set([...previous, ...entries.map(item => item._id)]));
    setResult(null);
  }

  function toggle(item) {
    setIds(previous => {
      const next = new Set(previous);
      if (next.has(item._id)) next.delete(item._id);
      else next.add(item._id);
      return next;
    });
    setResult(null);
  }

  function ask(action) {
    const targets = targetsFor(selected, action);
    if (targets.length) setRequest({ action, targets });
  }

  async function approve() {
    if (!request || lock.current) return;
    lock.current = true;
    setProcessed(0);
    try {
      const outcome = await runBulk(library, request.targets, request.action, setProcessed);
      setResult(outcome);
      if (outcome.failures.length) await library.refresh();
    } finally {
      lock.current = false;
      setProcessed(null);
      setRequest(null);
    }
  }

  return {
    enabled, ids, selected, request, result, processed, clear, select, toggle, ask, approve,
    cancel: () => { if (!lock.current) setRequest(null); },
    toggleMode: () => { setResult(null); setEnabled(!enabled); },
  };
}
