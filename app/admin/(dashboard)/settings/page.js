import { requirePermission } from "@/lib/admin";
import { getSettings } from "@/lib/admin/settings";
import { saveSettings } from "./actions";
import { Field, Notices } from "@/components/admin/FormBits";
import PageHeader from "@/components/admin/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/ui/form-fields";

const ENV = [
  ["RESEND_API_KEY", "Email (Resend)"], ["WHATSAPP_TOKEN", "WhatsApp Cloud API"], ["RAZORPAY_KEY_ID", "Razorpay payment links"],
  ["RAZORPAY_WEBHOOK_SECRET", "Razorpay webhook"], ["INBOUND_EMAIL_SECRET", "Email-to-ticket"], ["CRON_SECRET", "Daily automations"],
  ["ANTHROPIC_API_KEY", "AI reply drafts"], ["SUPABASE_SERVICE_ROLE_KEY", "Invites and alerts"],
];

export default async function SettingsPage({ searchParams }) {
  const sp = await searchParams;
  const { supabase } = await requirePermission("settings.manage");
  const [billing, helpdesk] = await Promise.all([getSettings(supabase, "billing"), getSettings(supabase, "helpdesk")]);
  return (
    <>
      <PageHeader title="Settings" description="Billing defaults, the helpdesk acknowledgement and which integrations are switched on." />
      <Notices sp={sp} />
      <form action={saveSettings} className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Billing</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Field id="billing_day" label="Billing day of month"><Input id="billing_day" name="billing_day" type="number" min={1} max={28} defaultValue={billing.billing_day} /></Field>
            <Field id="due_days" label="Days to pay"><Input id="due_days" name="due_days" type="number" min={0} defaultValue={billing.due_days} /></Field>
            <Field id="sac" label="SAC code"><Input id="sac" name="sac" defaultValue={billing.sac} /></Field>
            <Field id="gst_rate" label="GST rate (%)"><Input id="gst_rate" name="gst_rate" type="number" step="0.01" defaultValue={billing.gst_rate} /></Field>
            <Field id="late_fee_pct" label="Late fee (% per month)"><Input id="late_fee_pct" name="late_fee_pct" type="number" step="0.01" defaultValue={billing.late_fee_pct} /></Field>
            <Field id="discount_approval_pct" label="Discount needing approval (%)" hint="Quotes above this go to an approver."><Input id="discount_approval_pct" name="discount_approval_pct" type="number" step="0.01" defaultValue={billing.discount_approval_pct} /></Field>
            <Field id="bank_details" label="Bank details printed on invoices" className="sm:col-span-2"><Textarea id="bank_details" name="bank_details" rows={4} defaultValue={billing.bank_details} placeholder={"Account name\nAccount no.\nIFSC\nBank, branch"} /></Field>
          </CardContent>
        </Card>
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader><CardTitle>Helpdesk</CardTitle></CardHeader>
            <CardContent className="grid gap-3">
              <Field id="support_email" label="Support email"><Input id="support_email" name="support_email" type="email" defaultValue={helpdesk.support_email} /></Field>
              <Field id="ack_template" label="Acknowledgement" hint="{ticket} and {first_response} are filled in."><Textarea id="ack_template" name="ack_template" rows={3} defaultValue={helpdesk.ack_template} /></Field>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Integrations</CardTitle></CardHeader>
            <CardContent className="grid gap-1 text-sm">
              {ENV.map(([k, label]) => <p key={k} className="flex justify-between"><span>{label}</span><span className={process.env[k] ? "text-primary" : "text-muted-foreground"}>{process.env[k] ? "On" : `Off — set ${k}`}</span></p>)}
            </CardContent>
          </Card>
          <SubmitButton className="justify-self-start">Save settings</SubmitButton>
        </div>
      </form>
    </>
  );
}
