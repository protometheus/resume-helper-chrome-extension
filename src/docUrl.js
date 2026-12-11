const DOC_PATH = /^https:\/\/docs\.google\.com\/document\/(?:u\/\d+\/)?d\/([\w-]+)/;

export function docIdFromUrl(url) {
  return typeof url === 'string' ? url.match(DOC_PATH)?.[1] || null : null;
}
