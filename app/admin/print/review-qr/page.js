import { requirePermission } from "@/lib/admin";
import { REVIEW_CENTRES } from "@/lib/reviews";
import PrintButton from "@/components/admin/PrintButton";

/** One A5 poster per centre. The QR files in public/qr hold https://www.neohubspaces.in/review/<slug>; a new centre needs a new file. */
export default async function ReviewPosters() {
  await requirePermission("content.testimonial.manage");
  return (
    <div className="min-h-svh bg-muted/40 print:bg-white">
      <style>{"@page { size: A5 portrait; margin: 0; }"}</style>
      <div className="flex justify-center p-4 print:hidden"><PrintButton /></div>
      {REVIEW_CENTRES.map((c) => (
        <section key={c.slug} className="mx-auto mb-6 flex h-[209mm] w-[148mm] break-after-page flex-col items-center justify-between bg-white p-[14mm] text-center text-black shadow last:break-after-auto print:mb-0 print:shadow-none">
          <img src="/assets/logo_67f6779b.png" alt="NeoHub" className="h-[11mm] w-auto" />
          <div>
            <h1 className="text-[34pt] leading-[1.05] font-semibold tracking-tight text-balance">How was your time here?</h1>
            <p className="mt-[4mm] text-[14pt]">Scan to share it on Google.</p>
          </div>
          <img src={`/qr/review-${c.slug}.svg`} alt={`QR code for reviewing NeoHub ${c.name}`} className="size-[82mm]" />
          <div>
            <p className="text-[14pt] font-semibold">{c.name}</p>
            <p className="text-[10pt] text-neutral-600">neohubspaces.in/review/{c.slug}</p>
          </div>
        </section>
      ))}
    </div>
  );
}
