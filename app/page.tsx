import ButterlyExperience from "../components/ButterlyExperience";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "../lib/site";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
    },
    {
      "@type": "Product",
      "@id": `${SITE_URL}/#product`,
      name: SITE_TITLE,
      description: SITE_DESCRIPTION,
      brand: {
        "@type": "Brand",
        name: SITE_NAME,
      },
      image: `${SITE_URL}/opengraph-image`,
      url: SITE_URL,
    },
  ],
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <ButterlyExperience />
    </>
  );
}
