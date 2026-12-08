import { Designer } from "@/features/dashboard/pages";
import { getTemplates } from "@/services/catalog";
export default async function Page() { return <Designer templates={await getTemplates()} />; }
