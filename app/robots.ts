import { project as p } from "./data";
export default function robots() {
  return p.demo || !p.site
    ? { rules: { userAgent: "*", disallow: "/" } }
    : {
        rules: { userAgent: "*", allow: "/" },
        sitemap: p.site + "/sitemap.xml",
      };
}
