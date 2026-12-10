import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** Public pages may be indexed; members' pages and the API never are (they also require sign-in). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/login", "/privacy", "/terms", "/guidelines"], disallow: ["/api/", "/auth/", "/matches", "/community", "/playlists", "/taste", "/connections", "/chat", "/profile", "/u/", "/reset-password"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
