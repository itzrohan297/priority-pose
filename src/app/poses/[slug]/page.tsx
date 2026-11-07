import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Navigation from "@/components/layout/Navigation";
import Footer from "@/components/layout/Footer";
import PoseDetailClient from "@/components/poses/PoseDetailClient";
import { POSES, getPoseBySlug, getSimilarPoses } from "@/data/poses";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return POSES.map((pose) => ({ slug: pose.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const pose = getPoseBySlug(slug);
  if (!pose) return { title: "Pose Not Found" };
  return {
    title: pose.name,
    description: pose.description,
  };
}

export default async function PoseDetailPage({ params }: Props) {
  const { slug } = await params;
  const pose = getPoseBySlug(slug);
  if (!pose) notFound();
  const similarPoses = getSimilarPoses(pose).slice(0, 4);

  return (
    <>
      <Navigation />
      <main style={{ paddingTop: "64px", background: "var(--color-bg)", minHeight: "100vh" }}>
        <PoseDetailClient pose={pose} similarPoses={similarPoses} />
        <Footer />
      </main>
    </>
  );
}
