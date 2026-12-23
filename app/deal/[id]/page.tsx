import { notFound } from "next/navigation";
import { DealView } from "@/components/deal-view";
import { listingExists } from "@/lib/db";

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await listingExists(id))) notFound();
  return <DealView id={id} />;
}
