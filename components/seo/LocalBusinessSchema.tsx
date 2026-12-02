import JsonLd from "./JsonLd";
import { getOrganizationSchema } from "@/lib/seo/schema";

export default function LocalBusinessSchema() {
  const orgSchema = getOrganizationSchema();
  return <JsonLd data={orgSchema} />;
}
