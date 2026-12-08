import { MyWedding } from "@/features/dashboard/pages";
import { getTemplates } from "@/services/catalog";
export default async function Page() { return <MyWedding view="wedding" templates={await getTemplates()} />; }
