export const SITE_URL = (process.env.SITE_URL || "https://commit-wrapped.com").replace(/\/$/, "");
export const SITE_NAME = "Commit Wrapped";
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");
export const SOURCE_URL = (process.env.NEXT_PUBLIC_SOURCE_URL || "").replace(/\/$/, "");

export const LOGIN_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
