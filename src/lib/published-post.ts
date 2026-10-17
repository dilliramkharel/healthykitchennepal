/**
 * WordPress keeps a discarded slug when a post is moved to Trash. Those URLs
 * must never be linked, indexed, or included in the public sitemap.
 */
export function isPublicPostSlug(slug: string): boolean {
  try {
    return Boolean(slug) && !decodeURIComponent(slug).endsWith("__trashed");
  } catch {
    return Boolean(slug) && !slug.endsWith("__trashed");
  }
}
