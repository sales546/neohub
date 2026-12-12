import { TooltipProvider } from "@/components/ui/tooltip";
import { constructMetadata } from "@/lib/seo/metadata";
import "./globals.css";

export const metadata = constructMetadata({
  title: "NeoHub Admin",
  description: "Private NeoHub operations console.",
  canonical: "/admin",
  absoluteTitle: true,
  noIndex: true,
});

// Runs before paint so a saved dark theme never flashes light.
const themeScript = `try{var t=localStorage.getItem('nh-theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

// The admin loads only its own Tailwind/shadcn CSS; the public site's legacy CSS lives in app/(site).
export default function AdminLayout({ children }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      <TooltipProvider>{children}</TooltipProvider>
    </>
  );
}
