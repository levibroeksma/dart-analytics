/** The device in words for the form (`iPhone, iOS 19.2`); the email carries the full user agent. */
export function deviceLabel(userAgent: string): string {
  const ios = /\b(iPhone|iPad).*? OS (\d+(?:_\d+)?)/.exec(userAgent);
  if (ios) return `${ios[1]}, iOS ${ios[2].replace("_", ".")}`;
  const android = /Android (\d+(?:\.\d+)?)/.exec(userAgent);
  if (android) return `Android ${android[1]}`;
  const desktop = /Macintosh|Windows|Linux/.exec(userAgent);
  return desktop ? desktop[0].replace("Macintosh", "Mac") : "Unknown device";
}

/** Whether the app runs from the home screen rather than in a browser tab. */
export function isInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true
  );
}
