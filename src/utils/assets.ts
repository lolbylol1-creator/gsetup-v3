/**
 * Resolve public asset URLs against the Vite base path.
 * Works both when the app is deployed at / and in a subdirectory such as /arena-test/.
 */
export function assetUrl(path: string): string {
  if (!path) return path;
  if (/^(data:|blob:|https?:|\/\/)/i.test(path)) return path;
  if (path.startsWith("./")) return path;
  const clean = path.replace(/^\/+/, "");
  const base = import.meta.env.BASE_URL || "/";
  return `${base.replace(/\/?$/, "/")}${clean}`;
}
