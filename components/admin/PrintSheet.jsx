import PrintButton from "@/components/admin/PrintButton";

/** A4 page for quotes, invoices and agreements; "Save as PDF" from the browser's print dialog. */
export default function PrintSheet({ children }) {
  return (
    <div className="min-h-svh bg-muted/40 print:bg-white">
      <div className="mx-auto flex max-w-[210mm] justify-end gap-2 p-4 print:hidden">
        <PrintButton />
      </div>
      <article className="mx-auto max-w-[210mm] bg-white p-[14mm] text-[13px] leading-relaxed text-black shadow print:p-0 print:shadow-none">
        {children}
      </article>
    </div>
  );
}
