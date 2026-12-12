// URLs that match no route: same branded 404 as inside the site, with its header and footer.
import "./(site)/globals.css";
import SiteShell from "@/components/SiteShell";
import NotFound, { metadata } from "./(site)/not-found";

export { metadata };

export default function RootNotFound() {
  return (
    <SiteShell>
      <NotFound />
    </SiteShell>
  );
}
