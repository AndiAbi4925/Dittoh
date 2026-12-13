import type { Metadata } from "next";

export function buildRouteMetadata(options: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const { title, description, path } = options;
  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: "website",
      siteName: "Dittoh",
      url: path,
      title: `${title} | Dittoh`,
      description,
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: `${title} on Dittoh`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Dittoh`,
      description,
      images: ["/twitter-image"],
    },
  };
}
