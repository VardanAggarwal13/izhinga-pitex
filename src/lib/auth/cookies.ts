/** Copy the Set-Cookie headers better-auth produced for a server-side call onto our own response. */
export function applyAuthCookies<T extends Response>(res: T, from: Headers): T {
  for (const c of from.getSetCookie()) res.headers.append("set-cookie", c);
  return res;
}
