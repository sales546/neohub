import ResourceManager from "@/components/admin/ResourceManager";

export default function Page({ searchParams }) {
  return <ResourceManager resource="announcements" searchParams={searchParams} />;
}
