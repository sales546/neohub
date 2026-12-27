import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin";
import { scopedCentres } from "@/lib/admin/scope";
import { CONTACT_ROLES, DOC_KINDS, ONBOARDING_ITEMS } from "@/lib/admin/onboarding";
import { fmtDate, fmtDateTime, todayISTDate } from "@/lib/admin/time";
import { balanceOf, inr } from "@/lib/billing";
import {
  addContact, deleteContact, deleteDocument, invitePortalUser, removePortalUser, toggleOnboarding, updateCompany, uploadDocument,
} from "../actions";
import CompanyFields from "../CompanyFields";
import { Field, Notices, PickSelect, Stat, StatGrid } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import StatusBadge from "@/components/admin/StatusBadge";
import TabLinks from "@/components/admin/TabLinks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmSubmit } from "@/components/ui/form-fields";
import { DateField, SubmitButton } from "@/components/ui/form-fields";
import InkStrokeCheckbox from "@/components/ui/ink-stroke-checkbox";

const TABS = [["profile", "Profile"], ["contacts", "Contacts"], ["documents", "Documents"], ["onboarding", "Onboarding"], ["money", "Contracts & invoices"], ["tickets", "Tickets"], ["portal", "Portal access"]];

export default async function CompanyPage({ params, searchParams }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, can } = await requirePermission("crm.company.read");
  const { data: c } = await supabase.from("companies").select("*").eq("id", id).maybeSingle();
  if (!c) notFound();
  const tab = TABS.some(([k]) => k === sp.tab) ? sp.tab : "profile";
  const edit = can("crm.company.manage");
  const [{ allCentres }, contacts, docs, portal, contracts, invoices, tickets] = await Promise.all([
    scopedCentres(supabase),
    supabase.from("company_contacts").select("*").eq("company_id", id).order("role"),
    supabase.from("company_documents").select("*").eq("company_id", id).order("created_at", { ascending: false }),
    supabase.from("portal_users").select("*").eq("company_id", id).order("email"),
    supabase.from("contracts").select("id, plan, seats, monthly_rate, starts_on, ends_on, status").eq("company_id", id).order("starts_on", { ascending: false }),
    supabase.from("invoices").select("id, kind, number, issue_date, due_date, total, amount_paid, tds_amount, credited_amount, status").eq("company_id", id).order("issue_date", { ascending: false }).limit(50),
    supabase.from("tickets").select("id, number, subject, status, priority, created_at").eq("company_id", id).order("created_at", { ascending: false }).limit(50),
  ]);
  const today = todayISTDate();
  const outstanding = (invoices.data || []).filter((i) => ["issued", "partially_paid"].includes(i.status)).reduce((s, i) => s + balanceOf(i), 0);
  const mrr = (contracts.data || []).filter((k) => ["active", "notice"].includes(k.status)).reduce((s, k) => s + Number(k.monthly_rate), 0);
  const base = `/admin/companies/${id}`;

  return (
    <>
      <PageHeader
        title={c.legal_name}
        description={[c.brand_name, c.gstin, allCentres.find((x) => x.id === c.centre_id)?.name].filter(Boolean).join(" · ")}
        actions={
          <>
            <StatusBadge status={c.status} />
            {can("contracts.manage") ? <Button asChild variant="outline"><Link href={`/admin/contracts/new?company=${id}`}>New contract</Link></Button> : null}
            {can("billing.manage") ? <Button asChild variant="outline"><Link href={`/admin/billing/new?company=${id}`}>New invoice / proforma</Link></Button> : null}
          </>
        }
      />
      <Notices sp={sp} />
      <StatGrid>
        <Stat label="Monthly recurring" money={mrr} hint="Active contracts" />
        <Stat label="Outstanding" money={outstanding} hint="Issued, not fully paid" />
        <Stat label="Onboarding" value={`${c.onboarding_done.length}/${ONBOARDING_ITEMS.length}`} hint="Checklist items done" />
        <Stat label="Open tickets" value={(tickets.data || []).filter((t) => !["resolved", "closed"].includes(t.status)).length} />
      </StatGrid>
      <TabLinks base={base} tabs={TABS} active={tab} />

      {tab === "profile" ? (
        <Card>
          <CardContent>
            <form action={updateCompany} className="grid gap-4 md:grid-cols-2">
              <input type="hidden" name="id" value={id} />
              <CompanyFields company={c} centres={allCentres} />
              <Field id="status" label="Status"><PickSelect id="status" name="status" options={[["onboarding", "Onboarding"], ["active", "Active"], ["exited", "Exited"]]} defaultValue={c.status} /></Field>
              <InkStrokeCheckbox name="dpdp_consent" defaultChecked={Boolean(c.dpdp_consent_at)} label={<>Data-processing consent given {c.dpdp_consent_at ? `(${fmtDateTime(c.dpdp_consent_at)})` : ""}</>} className="self-end" />
              {edit ? <SubmitButton className="justify-self-start">Save</SubmitButton> : null}
            </form>
          </CardContent>
        </Card>
      ) : null}

      {tab === "contacts" ? (
        <Card>
          <CardContent className="grid gap-6">
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Email</TableHead><TableHead>Phone</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {(contacts.data || []).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>{Object.fromEntries(CONTACT_ROLES)[p.role]}</TableCell>
                    <TableCell>{p.email || "—"}</TableCell>
                    <TableCell>{p.phone || "—"}</TableCell>
                    <TableCell className="text-right">
                      {edit ? (
                        <form action={deleteContact}>
                          <input type="hidden" name="id" value={p.id} /><input type="hidden" name="company_id" value={id} />
                          <ConfirmSubmit variant="ghost" size="sm" className="text-destructive" title={`Remove ${p.name}?`} description="The contact is deleted from this client." confirmLabel="Remove contact">Remove</ConfirmSubmit>
                        </form>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {edit ? (
              <form action={addContact} className="grid gap-4 rounded-lg border p-4 md:grid-cols-5">
                <input type="hidden" name="company_id" value={id} />
                <Field id="cn" label="Name"><Input id="cn" name="name" required /></Field>
                <Field id="cr" label="Role"><PickSelect id="cr" name="role" options={CONTACT_ROLES} defaultValue="billing" /></Field>
                <Field id="ce" label="Email"><Input id="ce" name="email" type="email" /></Field>
                <Field id="cp" label="Phone"><Input id="cp" name="phone" /></Field>
                <SubmitButton className="self-end">Add contact</SubmitButton>
              </form>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {tab === "documents" ? (
        <Card>
          <CardHeader><CardDescription>Stored privately. Links expire after a minute.</CardDescription></CardHeader>
          <CardContent className="grid gap-6">
            <Table>
              <TableHeader><TableRow><TableHead>Document</TableHead><TableHead>Type</TableHead><TableHead>Expires</TableHead><TableHead>Uploaded</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {(docs.data || []).map((d) => (
                  <TableRow key={d.id}>
                    <TableCell><a className="font-medium hover:text-primary" href={`/api/files?bucket=company-documents&path=${encodeURIComponent(d.file_path)}`} target="_blank" rel="noreferrer">{d.file_name}</a></TableCell>
                    <TableCell>{Object.fromEntries(DOC_KINDS)[d.kind]}</TableCell>
                    <TableCell>{d.expires_on ? <span className={d.expires_on < today ? "text-destructive" : ""}>{fmtDate(d.expires_on)}</span> : "—"}</TableCell>
                    <TableCell>{fmtDateTime(d.created_at)}</TableCell>
                    <TableCell className="text-right">
                      {edit ? (
                        <form action={deleteDocument}>
                          <input type="hidden" name="id" value={d.id} /><input type="hidden" name="company_id" value={id} />
                          <ConfirmSubmit variant="ghost" size="sm" className="text-destructive" title={`Delete ${d.file_name}?`} description="The file is deleted for good." confirmLabel="Delete file">Delete</ConfirmSubmit>
                        </form>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {edit ? (
              <form action={uploadDocument} className="grid gap-4 rounded-lg border p-4 md:grid-cols-4">
                <input type="hidden" name="company_id" value={id} />
                <Field id="dk" label="Type"><PickSelect id="dk" name="kind" options={DOC_KINDS} defaultValue="kyc" /></Field>
                <Field id="df" label="File (PDF or image, max 4 MB)"><Input id="df" name="file" type="file" accept="application/pdf,image/*" required /></Field>
                <Field id="de" label="Expires on"><DateField id="de" name="expires_on" /></Field>
                <SubmitButton className="self-end">Upload</SubmitButton>
              </form>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {tab === "onboarding" ? (
        <Card>
          <CardContent>
            <form action={toggleOnboarding} className="grid gap-3">
              <input type="hidden" name="company_id" value={id} />
              {ONBOARDING_ITEMS.map(([key, label]) => (
                <InkStrokeCheckbox key={key} name={key} defaultChecked={c.onboarding_done.includes(key)} label={label} />
              ))}
              {edit ? <SubmitButton className="mt-2 justify-self-start">Save checklist</SubmitButton> : null}
            </form>
          </CardContent>
        </Card>
      ) : null}

      {tab === "money" ? (
        <div className="grid gap-6">
          <Card>
            <CardHeader><CardTitle>Contracts</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Plan</TableHead><TableHead>Seats</TableHead><TableHead>Monthly</TableHead><TableHead>Term</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(contracts.data || []).map((k) => (
                    <TableRow key={k.id}>
                      <TableCell><Link className="font-medium capitalize hover:text-primary" href={`/admin/contracts/${k.id}`}>{k.plan.replace("_", " ")}</Link></TableCell>
                      <TableCell>{k.seats}</TableCell>
                      <TableCell>{inr(k.monthly_rate)}</TableCell>
                      <TableCell>{fmtDate(k.starts_on)} → {k.ends_on ? fmtDate(k.ends_on) : "open"}</TableCell>
                      <TableCell><StatusBadge status={k.status} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Invoices</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Number</TableHead><TableHead>Date</TableHead><TableHead>Total</TableHead><TableHead>Balance</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {(invoices.data || []).map((i) => (
                    <TableRow key={i.id}>
                      <TableCell><Link className="font-medium hover:text-primary" href={`/admin/billing/${i.id}`}>{i.number || `Draft ${i.kind}`}</Link></TableCell>
                      <TableCell>{fmtDate(i.issue_date)}</TableCell>
                      <TableCell>{inr(i.total)}</TableCell>
                      <TableCell>{inr(balanceOf(i))}</TableCell>
                      <TableCell><StatusBadge status={i.status}>{i.status.replace("_", " ")}</StatusBadge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === "tickets" ? (
        <Card>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>#</TableHead><TableHead>Subject</TableHead><TableHead>Priority</TableHead><TableHead>Status</TableHead><TableHead>Raised</TableHead></TableRow></TableHeader>
              <TableBody>
                {(tickets.data || []).map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>{t.number}</TableCell>
                    <TableCell><Link className="hover:text-primary" href={`/admin/tickets/${t.id}`}>{t.subject}</Link></TableCell>
                    <TableCell><StatusBadge status={t.priority} /></TableCell>
                    <TableCell><StatusBadge status={t.status}>{t.status.replace(/_/g, " ")}</StatusBadge></TableCell>
                    <TableCell>{fmtDateTime(t.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {tab === "portal" ? (
        <Card>
          <CardHeader><CardDescription>Portal users see this client’s invoices, documents, tickets and bookings at {`/portal`}. Admins can also invite and remove their team.</CardDescription></CardHeader>
          <CardContent className="grid gap-6">
            <Table>
              <TableHeader><TableRow><TableHead>Email</TableHead><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>
                {(portal.data || []).map((p) => (
                  <TableRow key={p.user_id}>
                    <TableCell>{p.email}</TableCell><TableCell>{p.name || "—"}</TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{p.role}</Badge></TableCell>
                    <TableCell className="text-right">
                      {edit ? (
                        <form action={removePortalUser}>
                          <input type="hidden" name="user_id" value={p.user_id} /><input type="hidden" name="company_id" value={id} />
                          <ConfirmSubmit variant="ghost" size="sm" className="text-destructive" title={`Remove ${p.email}?`} description="They can no longer sign in to the client portal." confirmLabel="Remove access">Remove</ConfirmSubmit>
                        </form>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {edit ? (
              <form action={invitePortalUser} className="grid gap-4 rounded-lg border p-4 md:grid-cols-4">
                <input type="hidden" name="company_id" value={id} />
                <Field id="pe" label="Email"><Input id="pe" name="email" type="email" required /></Field>
                <Field id="pn" label="Name"><Input id="pn" name="name" /></Field>
                <Field id="pr" label="Role"><PickSelect id="pr" name="role" options={[["admin", "Client admin"], ["member", "Member"]]} defaultValue="admin" /></Field>
                <SubmitButton className="self-end">Send invite</SubmitButton>
              </form>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
