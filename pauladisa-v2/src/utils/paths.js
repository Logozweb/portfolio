export function resolveUrl(path) {
  if (!path) return ''
  if (/^(?:[a-z]+:)?\/\//i.test(path)) return path

  const cleanPath = path.startsWith('/') ? path : '/' + path
  return cleanPath
}
