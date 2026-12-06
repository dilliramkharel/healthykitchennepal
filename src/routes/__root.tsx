import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";

import appCss from "../styles.css?url";
import heroImage from "@/assets/hero-thali.jpg";
import { Toaster } from "@/components/ui/sonner";
import { absoluteUrl, SITE_URL } from "@/lib/site";
import { LanguageProvider } from "@/lib/language";

// The primary production container. An environment value can override this if
// the business moves tracking to a different container later.
const configuredGtmId = import.meta.env["VITE_GTM_ID"]?.trim() || "GTM-5RK33QR8";
const GTM_ID = configuredGtmId && /^GTM-[A-Z0-9]+$/.test(configuredGtmId) ? configuredGtmId : undefined;

function gtmBootstrap(id: string) {
  return `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`;
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error("Application error:", error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Healthy Kitchen Nepal | Organic Wellness Hub" },
      {
        name: "description",
        content:
          "Traditional Nepali diets, kitchen detoxes, natural weight loss and organic farming guides from Healthy Kitchen Nepal.",
      },
      { name: "author", content: "Healthy Kitchen Nepal" },
      { property: "og:title", content: "Healthy Kitchen Nepal | Organic Wellness Hub" },
      {
        property: "og:description",
        content:
          "Traditional Nepali diets, kitchen detoxes, natural weight loss and organic farming guides.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Healthy Kitchen Nepal" },
      { property: "og:image", content: `${SITE_URL}${heroImage}` },
      { property: "og:image:alt", content: "A wholesome Nepali meal from Healthy Kitchen Nepal" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Healthy Kitchen Nepal | Organic Wellness Hub" },
      {
        name: "twitter:description",
        content:
          "Traditional Nepali diets, kitchen detoxes, natural weight loss and organic farming guides.",
      },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..800;1,400..700&family=Outfit:wght@300..700&display=swap",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "shortcut icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "apple-touch-icon", href: "/favicon.png" },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        {GTM_ID && <script dangerouslySetInnerHTML={{ __html: gtmBootstrap(GTM_ID) }} />}
      </head>
      <body>
        {GTM_ID && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title="Google Tag Manager"
            />
          </noscript>
        )}
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const location = useLocation();

  useEffect(() => {
    // Hash links (for example /#newsletter) intentionally retain their target.
    // All normal route changes open from the top instead of inheriting a scroll
    // position from the page the visitor just left.
    if (!location.hash) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash]);

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "Healthy Kitchen Nepal",
            url: SITE_URL,
            logo: `${SITE_URL}/favicon.png`,
            description: "Traditional Nepali food, wellness and organic-farming guidance.",
          }),
        }}
      />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <Toaster />
      </LanguageProvider>
    </QueryClientProvider>
  );
}

