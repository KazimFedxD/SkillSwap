declare global {
  interface Window {
    __SKILLSWAP_API_BASE_URL__?: string;
  }
}

// The API host is injected into index.html at serve time by the static server
// (see business/skillswap/serve.mjs). That way the hostname can change without
// rebuilding the bundle, and a browser can never run a stale bundle that still
// points at a dead API host. The build-time VITE_API_BASE_URL stays as the
// fallback for dev and for plain static hosting.
const runtimeBaseUrl =
  typeof window !== 'undefined' ? window.__SKILLSWAP_API_BASE_URL__ : undefined;

export const API_BASE_URL = (
  runtimeBaseUrl || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5147'
).replace(/\/+$/, '');

/** Host of the API we actually call, used to make failures self-diagnosing. */
export const API_HOST = (() => {
  try {
    return new URL(API_BASE_URL).host;
  } catch {
    return API_BASE_URL;
  }
})();
