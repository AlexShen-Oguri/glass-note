// DOM links and location include the Expo export prefix.
export function appPathname(pathname: string) {
  const baseUrl = process.env.EXPO_BASE_URL ?? '';
  if (baseUrl && pathname === baseUrl) return '/';
  return baseUrl && pathname.startsWith(`${baseUrl}/`) ? pathname.slice(baseUrl.length) : pathname;
}
