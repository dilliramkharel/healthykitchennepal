import { SITE_URL } from "@/lib/site";
import { fetchPostsForSitemap } from "@/lib/wordpress";
import { recipes } from "@/lib/recipes";
import { isPublicPostSlug } from "@/lib/published-post";

const staticPages = [
  "",
  "/about",
  "/blog",
  "/contact",
  "/detox",
  "/disclaimer",
  "/health-calculator",
  "/privacy-policy",
  "/recipes",
  "/terms",
  "/traditional-foods",
  "/guides",
];
const guideSlugs = [
  "kitchen-detox-guide",
  "weight-loss-barley-millet",
  "traditional-mohi-benefits",
  "organic-farming-farm-to-thali",
];

function xmlEscape(value: string): string {
  return value.replace(
    /[<>&'"]/g,
    (character) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        "'": "&apos;",
        '"': "&quot;",
      })[character] ?? character,
  );
}

function sitemapSlug(slug: string): string {
  // WordPress may return a Unicode slug or an already percent-encoded one.
  // Decode once before encoding so sitemap URLs are always canonical, never %25-encoded.
  try {
    return encodeURIComponent(decodeURIComponent(slug));
  } catch {
    return encodeURIComponent(slug);
  }
}

async function postsForSitemap() {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    // The sitemap must remain fetchable even when the separate WordPress CMS is
    // slow or temporarily unavailable. Search engines can return later for the
    // post URLs; a server timeout must never turn the whole sitemap into a 5xx.
    return await Promise.race([
      fetchPostsForSitemap(),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error("WordPress sitemap fetch timed out")), 6_000);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

export async function createSitemapResponse(): Promise<Response> {
  let posts: Awaited<ReturnType<typeof fetchPostsForSitemap>> = [];
  let isComplete = true;
  try {
    posts = await postsForSitemap();
  } catch (error) {
    isComplete = false;
    console.error("Could not include WordPress posts in sitemap:", error);
  }
  const urls = [
    ...staticPages.map((path) => ({
      loc: path ? `${SITE_URL}${path}` : `${SITE_URL}/`,
      lastmod: undefined,
    })),
    ...guideSlugs.map((slug) => ({ loc: `${SITE_URL}/guides/${slug}`, lastmod: undefined })),
    ...recipes.map((recipe) => ({
      loc: `${SITE_URL}/recipes/${sitemapSlug(recipe.slug)}`,
      lastmod: undefined,
    })),
    ...posts
      .filter((post) => isPublicPostSlug(post.slug))
      .map((post) => ({
        loc: `${SITE_URL}/blog/${sitemapSlug(post.slug)}`,
        lastmod: post.date,
      })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(
      ({ loc, lastmod }) =>
        `  <url><loc>${xmlEscape(loc)}</loc>${lastmod ? `<lastmod>${new Date(lastmod).toISOString().slice(0, 10)}</lastmod>` : ""}</url>`,
    )
    .join("\n")}\n</urlset>`;

  return new Response(body, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": isComplete
        ? "public, s-maxage=3600, stale-while-revalidate=86400"
        : "no-store",
    },
  });
}
