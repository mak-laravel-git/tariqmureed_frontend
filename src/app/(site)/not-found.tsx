import { Container } from "@/components/ui/Container";
import Link from "@/components/ui/Link";

/** Shown between the website's header and footer when there is no such page. */
export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <h1 className="text-2xl leading-8 font-bold text-ink">Page not found</h1>
      <p className="mt-3 text-base leading-6 text-[#71717b]">The page may have moved or been removed.</p>
      <p className="mt-6 flex justify-center gap-6 text-sm font-bold text-ink">
        <Link href="/news" className="hover:underline">
          Latest news
        </Link>
        <Link href="/" className="hover:underline">
          Home page
        </Link>
      </p>
    </Container>
  );
}
