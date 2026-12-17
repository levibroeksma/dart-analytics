import { normalizePath } from "@utils/auth-routes";

/** The route prefixes whose pages read each store; other pages never load it. */
const STORE_ROUTES = {
  settings: ["/games", "/profile"],
  profile: ["/games", "/profile"],
} as const;

/** Whether `pathname` is a page that reads `store`, so its `init()` should load. */
export function loadsOn(
  pathname: string,
  store: keyof typeof STORE_ROUTES,
): boolean {
  const path = normalizePath(pathname);
  return STORE_ROUTES[store].some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}
