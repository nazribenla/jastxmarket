import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://jastx.com";
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${base}/terminal`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/trade`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/manifesto`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/llms.txt`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/llms-full.txt`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
  ];
}
