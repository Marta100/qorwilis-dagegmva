import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import NotFound from "./(site)/not-found";

// Addresses that match no page: same message, inside the site's header and footer.
export default function RootNotFound() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1"><NotFound /></main>
      <SiteFooter />
    </>
  );
}
