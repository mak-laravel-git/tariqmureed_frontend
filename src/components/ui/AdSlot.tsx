import Image from "next/image";
import { Suspense } from "react";

import { AdSenseUnit } from "@/components/ui/AdSenseUnit";
import { AdTracker } from "@/components/ui/AdTracker";
import { SampleAd } from "@/components/ui/SampleAd";
import { adPlacements, type AdPlacement } from "@/lib/ads";
import { apiConfig } from "@/lib/api/config";
import { getAds, getPublicSettings } from "@/lib/api/endpoints";
import { cn } from "@/lib/cn";

interface AdSlotProps {
  /** Which place of the site this is; the admin dashboard decides what runs there. */
  placement: AdPlacement;
  className?: string;
}

/**
 * An advertisement box. What it shows is set in the admin dashboard (Advertisement Management): an image banner
 * or a Google AdSense unit. A placement with no ad running shows nothing: placeholder ads count against the site
 * when AdSense reviews it. The dummy ads only appear while the website runs on sample data, without an API.
 */
export function AdSlot(props: AdSlotProps) {
  return (
    <Suspense fallback={null}>
      <RunningAd {...props} />
    </Suspense>
  );
}

async function RunningAd({ placement, className }: AdSlotProps) {
  const [ads, settings] = await Promise.all([getAds(), getPublicSettings()]);
  const ad = ads[placement];
  const { width, height } = adPlacements[placement];

  if (ad?.type === "image" && ad.image) {
    const banner = <Image src={ad.image} alt={ad.name} width={width} height={height} unoptimized className="h-auto max-w-full" />;

    return (
      <aside aria-label="Advertisement" className={cn("flex flex-col items-center justify-center gap-1 overflow-hidden", className)}>
        <p className="text-[10px] leading-[15px] font-bold tracking-[2.2px] text-[#9f9fa9] uppercase">Advertisement</p>
        <AdTracker key={ad.id} adId={ad.id} className="flex max-w-full justify-center">
          {ad.href ? (
            <a href={ad.href} target="_blank" rel="sponsored noopener noreferrer" className="block max-w-full">
              {banner}
            </a>
          ) : (
            banner
          )}
        </AdTracker>
      </aside>
    );
  }

  if (ad?.type === "adsense" && ad.slot && settings.adsenseClientId) {
    return (
      <aside aria-label="Advertisement" className={cn("flex flex-col items-center justify-center gap-1 overflow-hidden", className)}>
        <p className="text-[10px] leading-[15px] font-bold tracking-[2.2px] text-[#9f9fa9] uppercase">Advertisement</p>
        <AdTracker key={ad.id} adId={ad.id} className="w-full">
          <AdSenseUnit clientId={settings.adsenseClientId} slot={ad.slot} />
        </AdTracker>
      </aside>
    );
  }

  return apiConfig.useMocks ? <SampleAd box={adPlacements[placement].sample} className={className} /> : null;
}
