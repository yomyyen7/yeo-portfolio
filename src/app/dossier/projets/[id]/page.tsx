import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContent, projectIds } from "@/lib/data";
import { ProjectDetail } from "@/components/dossier/views";

export const dynamicParams = false;

export function generateStaticParams() {
  return projectIds.map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = getContent("fr").projects.find((x) => x.id === id);
  return p ? { title: p.name, description: p.summary } : {};
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!projectIds.includes(id)) notFound();
  return <ProjectDetail id={id} />;
}
