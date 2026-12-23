// Where a document's picture is served from. The paths in family.json are relative to the
// research folder (`evidence/...`); the app serves the same keys from its gated routes.

/** The full image. */
export function artifactSrc(a: Pick<Artifact, 'src'>): string {
  return `/${a.src}`
}

/** A small copy for grids, when the research folder made one; the full image otherwise. */
export function artifactThumb(a: Pick<Artifact, 'src' | 'thumb'>): string {
  return `/${a.thumb || a.src}`
}
