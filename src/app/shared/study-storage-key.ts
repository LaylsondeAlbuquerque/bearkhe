// GitHub Pages moved the app to /bearkhe/ on the same origin. Keep the published
// storage namespace so existing progress and settings are available immediately.
export function studyStorageKey(namespace: string, suffix = ''): string {
  const basePath = new URL('.', document.baseURI).pathname;
  const storagePath = basePath === '/bearkhe/' ? '/koine-estudos/' : basePath;
  return `${namespace}:${storagePath}${suffix}`;
}
