import { centreOptions, Field, PickSelect } from "@/components/admin/FormBits";
import { Input } from "@/components/ui/input";
import { DateField } from "@/components/ui/form-fields";

export default function EmployeeFields({ e = {}, centres, people, vendors }) {
  return (
    <>
      <Field id="name" label="Name"><Input id="name" name="name" required defaultValue={e.name} /></Field>
      <Field id="email" label="Work email" hint="Same email as their staff login links the two."><Input id="email" name="email" type="email" defaultValue={e.email || ""} /></Field>
      <Field id="phone" label="Phone"><Input id="phone" name="phone" defaultValue={e.phone || ""} /></Field>
      <Field id="job_title" label="Job title"><Input id="job_title" name="job_title" defaultValue={e.job_title || ""} /></Field>
      <Field id="centre_id" label="Centre"><PickSelect id="centre_id" name="centre_id" options={centreOptions(centres)} blank="Head office" defaultValue={e.centre_id || undefined} /></Field>
      <Field id="manager_id" label="Reports to"><PickSelect id="manager_id" name="manager_id" options={people.filter((p) => p.id !== e.id).map((p) => [p.id, p.name])} blank="—" defaultValue={e.manager_id || undefined} /></Field>
      <Field id="vendor_id" label="Outsourced via"><PickSelect id="vendor_id" name="vendor_id" options={vendors.map((v) => [v.id, v.name])} blank="On payroll" defaultValue={e.vendor_id || undefined} /></Field>
      <Field id="joined_on" label="Joined on"><DateField id="joined_on" name="joined_on" defaultValue={e.joined_on || ""} /></Field>
    </>
  );
}
