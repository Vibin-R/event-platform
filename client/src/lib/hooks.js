import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";

/** Loads a GET endpoint and tracks loading / error state. */
export function useApi(url) {
  const [state, setState] = useState({ url: null, data: null, error: null });

  const load = useCallback(async () => {
    try {
      const data = await api.get(url);
      setState({ url, data, error: null });
    } catch (error) {
      setState((s) => ({ url, data: s.url === url ? s.data : null, error }));
    }
  }, [url]);

  useEffect(() => {
    load();
  }, [load]);

  const current = state.url !== null;
  return {
    data: state.data,
    error: state.error,
    loading: !current || (state.url !== url && !state.data),
    reload: load,
    setData: (data) => setState({ url, data, error: null }),
  };
}

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · EventHub` : "EventHub";
  }, [title]);
}

/** Warns before closing the tab with unsaved changes. */
export function useUnsavedWarning(dirty) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}
