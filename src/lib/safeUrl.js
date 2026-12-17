// A PMS integration doc link is admin-entered free text, not a validated URL field (the browser's
// own type="url" validation accepts javascript:/data: schemes just fine). Gate every place one
// ends up in an href or iframe src on this, so a bad/compromised entry can't execute on click/embed.
export function isHttpUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false
  try {
    const { protocol } = new URL(url.trim())
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}
