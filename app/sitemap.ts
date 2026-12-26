import { project as p } from "./data";
export default function sitemap() {
  return p.site && !p.demo ? [{ url: p.site }] : [];
}
