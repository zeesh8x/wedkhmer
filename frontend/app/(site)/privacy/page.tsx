import { LegalPage, legalMetadata } from "@/content/legal-page";
export const generateMetadata = () => legalMetadata("privacy");
export default function Page() { return <LegalPage doc="privacy" />; }
