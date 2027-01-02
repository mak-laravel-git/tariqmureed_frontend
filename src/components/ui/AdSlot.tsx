import Image from "next/image";
import { Suspense } from "react";

import { AdSenseUnit } from "@/components/ui/AdSenseUnit";
import { AdTracker } from "@/components/ui/AdTracker";
import { SampleAd } from "@/components/ui/SampleAd";
import { adPlacements, pausedPlacements, type AdPlacement } from "@/lib/ads";
import { getAds, getPublicSettings } from "@/lib/api/endpoints";
import { cn } from "@/lib/cn";

interface AdSlotProps {
  /** Which place of the site this is; the admin dashboard decides what runs there. */
  placement: AdPlacement;
  className?: string;
}

/**
 * An advertisement box. What it shows is set in the admin dashboard: an image banner or a Google AdSense unit
 * (Advertisement Management), and otherwise the default Google ad unit (Google Ads page).
 *
 * While "sample ads" are switched on (Google Ads page), a place without a real ad shows a sample one, which makes way
 * as soon as Google fills the place. Switched off, a Google box takes no room until it is filled and a place with
 * nothing to show stays empty: placeholder ads can count against the site when AdSense reviews it. See globals.css.
 *
 * The places in pausedPlacements show neither Google nor sample ads for now.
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
    const banner = <Image src={ad.image} alt={ad.name} title={ad.name} width={width} height={height} unoptimized className="h-auto max-w-full" />;

    return (
      <aside aria-label="Advertisement" className={cn("flex flex-col items-center justify-center gap-1 overflow-hidden", className)}>
        <p className="text-[10px] leading-[15px] font-bold tracking-[2.2px] text-[#9f9fa9] uppercase">Advertisement</p>
        <AdTracker key={ad.id} adId={ad.id} className="flex max-w-full justify-center">
          {ad.href ? (
            <a href={ad.href} title={ad.name} target="_blank" rel="sponsored noopener noreferrer" className="block max-w-full">
              {banner}
            </a>
          ) : (
            banner
          )}
        </AdTracker>
      </aside>
    );
  }

  if (pausedPlacements.includes(placement)) {
    return null;
  }

  const ownUnit = ad?.type === "adsense" && ad.slot ? ad : null;
  const slot = ownUnit?.slot ?? settings.adsenseDefaultSlot;
  const sample = settings.showSampleAds ? adPlacements[placement].sample : null;

  if (slot && settings.adsenseClientId) {
    const unit = <AdSenseUnit clientId={settings.adsenseClientId} slot={slot} format={width >= height * 2.5 ? "horizontal" : "rectangle"} />;
    const google = (
      <aside aria-label="Advertisement" className={cn("google-ad flex flex-col items-center justify-center gap-1 overflow-hidden", !sample && className)}>
        <p className="text-[10px] leading-[15px] font-bold tracking-[2.2px] text-[#9f9fa9] uppercase">Advertisement</p>
        {/* Only advertisements of the dashboard are counted here; AdSense reports the default unit itself. */}
        {ownUnit ? (
          <AdTracker key={ownUnit.id} adId={ownUnit.id} className="w-full">
            {unit}
          </AdTracker>
        ) : (
          <div className="w-full">{unit}</div>
        )}
      </aside>
    );

    if (!sample) {
      return google;
    }

    return (
      <div className={cn("ad-place relative", className)}>
        {google}
        <div className="ad-sample">
          <SampleAd box={sample} />
        </div>
      </div>
    );
  }

  return sample ? <SampleAd box={sample} className={className} /> : null;
}
