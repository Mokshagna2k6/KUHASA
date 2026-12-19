// Central API base so the same build can talk to a local FastAPI server
// (Vite proxy, empty base) or a separately hosted API Gateway / CloudFront URL.
// When the frontend is served by the CDK CloudFront distribution, /api/* is
// proxied to API Gateway on the same origin, so the base stays empty.
export const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export function apiFetch(path, options) {
  return fetch(`${API_BASE}${path}`, options);
}
