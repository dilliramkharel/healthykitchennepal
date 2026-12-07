import oatsArticleHtml from "../../OATS_BENEFITS_WORDPRESS.html?raw";
import weightLossArticleHtml from "../../TRADITIONAL_NEPALI_FOOD_FOR_WEIGHT_LOSS.html?raw";

export interface WordPressPost {
  id: number;
  title: {
    rendered: string;
  };
  excerpt: {
    rendered: string;
  };
  content: {
    rendered: string;
  };
  _embedded?: {
    "wp:featuredmedia"?: Array<{
      source_url: string;
      alt_text: string;
    }>;
    author?: Array<{
      name: string;
      avatar_urls?: Record<string, string>;
    }>;
    "wp:term"?: Array<
      Array<{
        id: number;
        name: string;
        slug: string;
        taxonomy: string;
      }>
    >;
  };
  date: string;
  slug: string;
  link: string;
}

const WP_API_URL =
  import.meta.env["VITE_WP_API_URL"] || "https://cms.healthykitchennepal.xyz/wp-json/wp/v2";

// WordPress shortened this old Nepali slug mid-word, leaving a difficult-to-read
// percent-encoded public URL. Keep the article, but give it a stable English URL.
const LEGACY_SUPERFOOD_POST_ID = 166;
const LEGACY_SUPERFOOD_SLUG = decodeURIComponent(
  "%e0%a4%a8%e0%a5%87%e0%a4%aa%e0%a4%be%e0%a4%b2%e0%a4%95%e0%a4%be-%e0%a4%b8%e0%a5%81%e0%a4%aa%e0%a4%b0%e0%a4%ab%e0%a5%81%e0%a4%a1%e0%a4%b9%e0%a4%b0%e0%a5%82-%e0%a4%9c%e0%a5%8c-%e0%a4%b0-%e0%a4%95",
);
export const SUPERFOOD_CANONICAL_SLUG = "nepali-superfoods-jau-kodo-benefits";

export function isLegacySuperfoodSlug(slug: string): boolean {
  try {
    return decodeURIComponent(slug).toLowerCase() === LEGACY_SUPERFOOD_SLUG.toLowerCase();
  } catch {
    return false;
  }
}

const legacyMediaHosts =
  /https?:\/\/(?:www\.)?(?:healthykitchennepal\.xyz|healthykitchennepal\.com)\/wp-content\//gi;
const legacySuperfoodPath = "/नेपालका-सुपरफुडहरू-जौ-र-क";
const encodedLegacySuperfoodPath = encodeURI(legacySuperfoodPath);
const superfoodGuidePath = "/guides/weight-loss-barley-millet";

// This post is kept in the local site until it is copied to the WordPress CMS.
// Keeping it in the shared post model lets the user review the exact blog-card and
// article-page experience locally before publishing.
const localOatsPost: WordPressPost = {
  id: -1,
  slug: "oats-benefits",
  date: "2026-09-12T09:00:00",
  link: "/blog/oats-benefits",
  title: { rendered: "Oats Benefits: 10 Science-Backed Reasons to Eat Oats Daily" },
  excerpt: {
    rendered:
      "<p>Discover oats benefits for heart health, digestion, fullness and steady energy, plus the best oats to choose and easy healthy ideas.</p>",
  },
  content: { rendered: oatsArticleHtml },
  _embedded: {
    "wp:featuredmedia": [
      {
        source_url: "/oats-benefits-healthy-breakfast.jpg",
        alt_text:
          "Creamy oatmeal topped with banana, blueberries, walnuts, chia seeds and cinnamon",
      },
    ],
    author: [{ name: "Healthy Kitchen Nepal" }],
    "wp:term": [
      [{ id: -1, name: "Healthy Breakfast", slug: "healthy-breakfast", taxonomy: "category" }],
    ],
  },
};

const localWeightLossPost: WordPressPost = {
  id: 173,
  slug: "traditional-nepali-food-for-weight-loss",
  date: "2026-12-07T22:30:30",
  link: "/blog/traditional-nepali-food-for-weight-loss",
  title: { rendered: "Nepali Food for Weight Loss" },
  excerpt: {
    rendered:
      "<p>Explore how dal, millet, buckwheat, beans, greens and fermented foods can fit into balanced Nepali meals, without promises of a quick fix.</p>",
  },
  content: { rendered: weightLossArticleHtml },
  _embedded: {
    author: [{ name: "Healthy Kitchen Nepal" }],
    "wp:term": [
      [{ id: -2, name: "Traditional Foods", slug: "traditional-foods", taxonomy: "category" }],
    ],
  },
};

const localPosts = [localOatsPost, localWeightLossPost];

// Article cards are requested by several landing pages. Reusing a recent response
// avoids making every crawler visit wait for the CMS before the page can render.
const POSTS_CACHE_TTL_MS = 5 * 60 * 1000;
let cachedPosts: { value: WordPressPost[]; expiresAt: number } | undefined;
let pendingPostsRequest: Promise<WordPressPost[]> | undefined;

function fixMediaUrls(post: WordPressPost): WordPressPost {
  const json = JSON.stringify(post);
  // The old WordPress domain is still present in some post bodies and image metadata.
  // Point every media request at the HTTPS CMS origin so crawlers do not encounter
  // HTTP links, redirects, or broken legacy image URLs.
  const fixed = json.replace(legacyMediaHosts, "https://cms.healthykitchennepal.xyz/wp-content/");
  const normalized = JSON.parse(fixed) as WordPressPost;
  return normalized.id === LEGACY_SUPERFOOD_POST_ID
    ? { ...normalized, slug: SUPERFOOD_CANONICAL_SLUG, link: `/blog/${SUPERFOOD_CANONICAL_SLUG}` }
    : normalized;
}

async function loadPosts(): Promise<WordPressPost[]> {
  try {
    const perPage = 100;
    const firstResponse = await fetch(`${WP_API_URL}/posts?per_page=${perPage}&page=1&_embed`);
    if (!firstResponse.ok)
      throw new Error(`WordPress posts request failed with status ${firstResponse.status}`);
    const firstPage: WordPressPost[] = await firstResponse.json();
    const totalPages = Number(firstResponse.headers.get("x-wp-totalpages") ?? "1");
    const remotePosts =
      !Number.isFinite(totalPages) || totalPages <= 1
        ? firstPage
        : [
            firstPage,
            ...(await Promise.all(
              Array.from({ length: totalPages - 1 }, (_, index) =>
                fetch(`${WP_API_URL}/posts?per_page=${perPage}&page=${index + 2}&_embed`).then(
                  async (response) => {
                    if (!response.ok)
                      throw new Error(
                        `WordPress posts page ${index + 2} failed with status ${response.status}`,
                      );
                    return response.json() as Promise<WordPressPost[]>;
                  },
                ),
              ),
            )),
          ].flat();
    return [
      ...localPosts,
      ...remotePosts
        .map(fixMediaUrls)
        .filter((post) => !localPosts.some((localPost) => localPost.slug === post.slug)),
    ];
  } catch {
    // Local articles remain available if the CMS is unavailable.
    return localPosts;
  }
}

export const fetchPosts = async (): Promise<WordPressPost[]> => {
  if (cachedPosts && cachedPosts.expiresAt > Date.now()) return cachedPosts.value;

  if (!pendingPostsRequest) {
    pendingPostsRequest = loadPosts()
      .then((posts) => {
        cachedPosts = { value: posts, expiresAt: Date.now() + POSTS_CACHE_TTL_MS };
        return posts;
      })
      .finally(() => {
        pendingPostsRequest = undefined;
      });
  }

  return pendingPostsRequest;
};

export async function fetchPostsForSitemap(): Promise<Array<Pick<WordPressPost, "date" | "slug">>> {
  const perPage = 100;
  const fetchPage = async (page: number) => {
    const response = await fetch(
      `${WP_API_URL}/posts?per_page=${perPage}&page=${page}&_fields=id,slug,date`,
    );
    if (!response.ok) {
      throw new Error(`WordPress sitemap request failed with status ${response.status}`);
    }
    return {
      posts: (await response.json()) as Array<Pick<WordPressPost, "id" | "date" | "slug">>,
      totalPages: Number(response.headers.get("x-wp-totalpages") ?? "1"),
    };
  };

  const { posts: firstPage, totalPages } = await fetchPage(1);
  const remotePosts =
    !Number.isFinite(totalPages) || totalPages <= 1
      ? firstPage
      : [
          firstPage,
          ...(await Promise.all(
            Array.from(
              { length: totalPages - 1 },
              async (_, index) => (await fetchPage(index + 2)).posts,
            ),
          )),
        ].flat();

  return [
    ...localPosts.map(({ date, slug }) => ({ date, slug })),
    ...remotePosts
      .filter((post) => !localPosts.some((localPost) => localPost.slug === post.slug))
      .map((post) => ({
        date: post.date,
        slug: post.id === LEGACY_SUPERFOOD_POST_ID ? SUPERFOOD_CANONICAL_SLUG : post.slug,
      })),
  ];
}

export const fetchPostBySlug = async (slug: string): Promise<WordPressPost | null> => {
  const localPost = localPosts.find((post) => post.slug === slug);
  if (localPost) return localPost;
  const endpoint =
    slug === SUPERFOOD_CANONICAL_SLUG
      ? `${WP_API_URL}/posts/${LEGACY_SUPERFOOD_POST_ID}?_embed`
      : `${WP_API_URL}/posts?slug=${encodeURIComponent(slug)}&_embed`;
  const response = await fetch(endpoint);
  if (!response.ok) {
    throw new Error(`WordPress post request failed with status ${response.status}`);
  }
  const payload: WordPressPost | WordPressPost[] = await response.json();
  const post = Array.isArray(payload) ? (payload[0] ?? null) : payload;
  return post ? fixMediaUrls(post) : null;
};
