import type { GetServerSideProps } from "next";
import { SITE_URL } from "@/lib/site";

export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  res.setHeader("Content-Type", "text/plain");
  res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate");
  res.end(`User-agent: *
Allow: /
Disallow: /api/
Disallow: /screens

Sitemap: ${SITE_URL}/sitemap.xml
`);
  return { props: {} };
};

export default function Robots() {
  return null;
}
