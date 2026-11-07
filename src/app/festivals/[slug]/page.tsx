import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { FESTIVALS, getFestivalBySlug } from "@/data/festivals";
import FestivalDetailClient from "@/components/festivals/FestivalDetailClient";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return FESTIVALS.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const festival = getFestivalBySlug(slug);
  if (!festival) return { title: "Festival Not Found" };
  return {
    title: `${festival.name} — Festival Pose Studio | Priority Pose`,
    description: festival.description,
  };
}

export default async function FestivalDetailPage({ params }: Props) {
  const { slug } = await params;
  const festival = getFestivalBySlug(slug);
  if (!festival) notFound();
  return <FestivalDetailClient festival={festival} />;
}
