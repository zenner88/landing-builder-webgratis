import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Script from "next/script";
import { getPublicPage } from "@/backend/modules/pages/pages.service";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

async function loadPage(slug: string) {
  try {
    const headersList = await headers();
    const host = headersList.get("x-forwarded-host") || headersList.get("host") || "";
    return await getPublicPage(slug, host);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await loadPage(slug);
  if (!page) return { title: "Not found" };
  return { title: page.title };
}

export default async function PublicLandingPage({ params }: Props) {
  const { slug } = await params;
  const page = await loadPage(slug);

  if (!page) notFound();

  const metaPixelBootstrap = page.metaPixelId
    ? `!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${page.metaPixelId}');
fbq('track', 'PageView');`
    : null;

  return (
    <>
      {metaPixelBootstrap ? (
        <Script
          id={`meta-pixel-${page.metaPixelId}`}
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: metaPixelBootstrap }}
        />
      ) : null}
      {page.css && <style dangerouslySetInnerHTML={{ __html: page.css }} />}
      <div className="min-h-screen" dangerouslySetInnerHTML={{ __html: page.html }} />
      {page.metaPixelId ? (
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src={`https://www.facebook.com/tr?id=${page.metaPixelId}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
      ) : null}
    </>
  );
}
