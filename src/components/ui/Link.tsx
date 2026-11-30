import NextLink from "next/link";
import type { ComponentProps } from "react";

import { linkTitle } from "@/lib/link-title";

/** The website's link: next/link with a title attribute, taken from the link's own words unless one is given. */
export default function Link({ title, children, ...props }: ComponentProps<typeof NextLink>) {
  const address = typeof props.href === "string" ? props.href : (props.href.pathname ?? "/");

  return (
    <NextLink {...props} title={title ?? linkTitle(address, children, props["aria-label"])}>
      {children}
    </NextLink>
  );
}
