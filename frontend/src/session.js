// Per-tab demo session id. Each visitor gets an isolated demo journey row
// (`demo-<16 hex>`) so one visitor's fixture clicks never mutate another's.
const KEY = "kuhasa_demo_session";

function randomHex(len = 16) {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const bytes = new Uint8Array(len / 2);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  let out = "";
  while (out.length < len) out += Math.floor(Math.random() * 16).toString(16);
  return out.slice(0, len);
}

export function getDemoSessionId() {
  try {
    const existing = window.sessionStorage.getItem(KEY);
    if (existing && /^demo-[a-z0-9]{6,32}$/.test(existing)) return existing;
    const next = `demo-${randomHex(16)}`;
    window.sessionStorage.setItem(KEY, next);
    return next;
  } catch {
    // Private mode/storage disabled: still stay within a valid session id shape.
    if (!getDemoSessionId._fallback) {
      getDemoSessionId._fallback = `demo-${randomHex(16)}`;
    }
    return getDemoSessionId._fallback;
  }
}
