import { ConsentManager } from "@/components/consent/ConsentManager";
import { GoogleTags } from "@/components/consent/GoogleTags";
import { getPublicSettings, getSeo } from "@/lib/api/endpoints";
import { resolveSiteUrl } from "@/lib/seo";

/** Cookie banner and consent-gated Google tags, configured from Website Settings in the admin dashboard. */
export async function SiteTracking() {
  const [settings, seo] = await Promise.all([getPublicSettings(), getSeo()]);

  return (
    <>
      <ConsentManager mode={settings.consentMode} />
      <GoogleTags
        gaMeasurementId={settings.gaMeasurementId}
        adsenseClientId={settings.adsenseClientId}
        siteHost={new URL(resolveSiteUrl(seo)).hostname}
        mode={settings.consentMode}
      />
    </>
  );
}
