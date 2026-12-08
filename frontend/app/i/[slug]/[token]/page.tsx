import { notFound } from "next/navigation";
import { invitationMetadata } from "@/features/invitation/metadata";
import { PublicInvitation } from "@/features/invitation/public";
import { demoGuests, demoWedding } from "@/mocks/wedding";
import { getTemplates } from "@/services/catalog";
import { Published, publishedMetadata } from "@/services/published";
type P = { params: Promise<{ slug: string; token: string }> };
export async function generateMetadata({ params }: P) { const { slug } = await params; return slug === demoWedding.slug ? invitationMetadata(`/i/${slug}`) : publishedMetadata(slug); }
export default async function Page({ params }: P) {
  const { slug, token } = await params;
  if (slug !== demoWedding.slug) return <Published slug={slug} token={token} />;
  if (!/^[a-z0-9]{16,64}$/.test(token)) notFound();
  const template = (await getTemplates()).find((x) => x.slug === demoWedding.templateSlug);
  if (!template) notFound();
  return <PublicInvitation template={template} token={token} serverGuest={demoGuests.find((g) => g.token === token)} />;
}
