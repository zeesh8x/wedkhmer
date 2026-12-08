import { LegalPage, legalMetadata } from "@/content/legal-page";
export const generateMetadata = () => legalMetadata("refunds");
export default function Page() { return <LegalPage doc="refunds" />; }
