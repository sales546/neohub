import ResourceManager from "@/components/admin/ResourceManager";

export default function Page({ searchParams }) {
  return <ResourceManager resource="data-requests" searchParams={searchParams} />;
}
