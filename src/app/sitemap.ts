import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ["", "/planos", "/termos", "/privacidade", "/criar-conta"].map(
    (path) => ({ url: `${base}${path}` }),
  );
}
