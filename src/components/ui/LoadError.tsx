import { Container } from "@/components/ui/Container";
import Link from "@/components/ui/Link";

interface LoadErrorProps {
  /** What could not be loaded: "team", "match"... */
  what: string;
  back: { href: string; label: string };
}

/**
 * Shown when the API could not answer. It is deliberately not the "not found" page: that one asks search engines to
 * drop the address, and the page does exist.
 */
export function LoadError({ what, back }: LoadErrorProps) {
  return (
    <Container className="py-24 text-center">
      <p role="alert" className="text-base leading-6 text-[#71717b]">
        This {what} could not be loaded right now. Please refresh the page in a moment.
      </p>
      <Link href={back.href} className="mt-6 inline-block text-sm font-bold text-ink hover:underline">
        ← {back.label}
      </Link>
    </Container>
  );
}
