import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/site/Navbar";
import { Hero } from "@/components/site/Hero";
import { VillageHighlights } from "@/components/site/VillageHighlights";
import { Guides } from "@/components/site/Guides";
import { FounderBanner } from "@/components/site/FounderBanner";
import { FarmToKitchen } from "@/components/site/FarmToKitchen";
import { Superfoods } from "@/components/site/Superfoods";
import { Newsletter } from "@/components/site/Newsletter";
import { Footer } from "@/components/site/Footer";
import { absoluteUrl } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Healthy Kitchen Nepal | Organic Wellness & Kitchen Detox" },
      {
        name: "description",
        content:
          "Practical Nepali kitchen wisdom: balanced meals, traditional grains, seasonal recipes and organic farming guidance.",
      },
      { property: "og:title", content: "Healthy Kitchen Nepal | Organic Wellness & Kitchen Detox" },
      {
        property: "og:description",
        content:
          "Explore practical guides on balanced eating, seasonal ingredients and organic farming rooted in traditional Nepali diets.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteUrl("/") },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: absoluteUrl("/") }],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Hero />
        <VillageHighlights />
        <Guides />
        <FounderBanner />
        <FarmToKitchen />
        <Superfoods />
        <Newsletter />
      </main>
      <Footer />
    </div>
  );
}
