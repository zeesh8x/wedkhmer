import { notFound } from "next/navigation";
import { invitationMetadata } from "@/features/invitation/metadata";
import { PublicInvitation } from "@/features/invitation/public";
import { demoWedding } from "@/mocks/wedding";
import { getTemplates } from "@/services/catalog";
import { Published, publishedMetadata } from "@/services/published";
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { const { slug } = await params; return slug === demoWedding.slug ? invitationMetadata(`/i/${slug}`) : publishedMetadata(slug); }
export default async function Page({ params }: P) {
  const { slug } = await params;
  if (slug !== demoWedding.slug) return <Published slug={slug} />;
  const template = (await getTemplates()).find((x) => x.slug === demoWedding.templateSlug);
  if (!template) notFound();
  return <PublicInvitation template={template} />;
}
