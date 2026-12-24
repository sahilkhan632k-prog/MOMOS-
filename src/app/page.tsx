import fs from "node:fs";
import path from "node:path";
import { cartConfig } from "@/config/cartConfig";
import { MomoCartApp } from "@/components/MomoCartApp";

function getAvailableMenuImages(): Record<string, boolean> {
  const publicDir = path.join(process.cwd(), "public");
  const map: Record<string, boolean> = {};

  for (const item of cartConfig.menuItems) {
    const cleanRel = item.image.replace(/^\/+/, "");
    map[item.id] = fs.existsSync(path.join(publicDir, cleanRel));
  }

  return map;
}

function buildRestaurantJsonLd() {
  const sections = cartConfig.categories
    .filter((cat) => cat.id !== "all")
    .map((cat) => {
      const items = cartConfig.menuItems.filter(
        (item) => item.category === cat.id
      );
      return {
        "@type": "MenuSection",
        name: cat.label,
        hasMenuItem: items.map((item) => {
          const minPrice = item.variants
            ? Math.min(...item.variants.map((v) => v.price))
            : (item.basePrice ?? 0);
          return {
            "@type": "MenuItem",
            name: item.name,
            description: item.description,
            suitableForDiet: item.isVeg
              ? "https://schema.org/VegetarianDiet"
              : undefined,
            offers: {
              "@type": "Offer",
              price: String(minPrice),
              priceCurrency: "INR",
            },
          };
        }),
      };
    });

  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: cartConfig.brandName,
    description: cartConfig.tagline,
    servesCuisine: cartConfig.cuisine,
    priceRange: cartConfig.priceRange,
    telephone: cartConfig.phoneTel,
    url: cartConfig.siteUrl,
    address: {
      "@type": "PostalAddress",
      streetAddress: cartConfig.address.streetAddress,
      addressLocality: cartConfig.address.locality,
      addressRegion: cartConfig.address.region,
      postalCode: cartConfig.address.postalCode,
      addressCountry: cartConfig.address.country,
    },
    hasMenu: {
      "@type": "Menu",
      hasMenuSection: sections,
    },
  };
}

export default function HomePage() {
  const jsonLd = buildRestaurantJsonLd();
  const availableImages = getAvailableMenuImages();
  const closedMemeRel = cartConfig.closedMemeImage.replace(/^\/+/, "");
  const hasClosedMeme = fs.existsSync(path.join(process.cwd(), "public", closedMemeRel));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <MomoCartApp
        availableImages={availableImages}
        hasClosedMeme={hasClosedMeme}
      />
    </>
  );
}
