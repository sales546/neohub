import { requirePermission } from "@/lib/admin";
import { REVIEW_CENTRES } from "@/lib/reviews";
import PrintButton from "@/components/admin/PrintButton";
import Poster from "./Poster";

/** One A5 poster per centre. The QR files in public/qr hold https://www.neohubspaces.in/review/<slug>; a new centre needs a new file. */
export default async function ReviewPosters() {
  await requirePermission("content.testimonial.manage");
  return (
    <div className="min-h-svh bg-muted/40 print:bg-white">
      <style>{"@page { size: A5 portrait; margin: 0; }"}</style>
      <div className="flex justify-center p-4 print:hidden"><PrintButton /></div>
      {REVIEW_CENTRES.map((c) => (
        <section key={c.slug} className="mx-auto mb-6 h-[209.9mm] w-[148mm] overflow-hidden break-after-page shadow [print-color-adjust:exact] last:break-after-auto print:mb-0 print:shadow-none">
          <Poster slug={c.slug} name={c.name} />
        </section>
      ))}
    </div>
  );
}
