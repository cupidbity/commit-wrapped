import type { GetServerSideProps } from "next";
import { SITE_URL } from "@/lib/site";
import { sharedLogins } from "@/lib/counter";

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader("Content-Type", "application/xml");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate");
  const people = await sharedLogins();
  const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  res.end(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE_URL}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>
${people.map((l) => `  <url><loc>${esc(`${SITE_URL}/u/${l}`)}</loc><changefreq>weekly</changefreq><priority>0.6</priority></url>`).join("\n")}
</urlset>`);
  return { props: {} };
};

export default function Sitemap() {
  return null;
}
