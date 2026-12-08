import { LegalPage, legalMetadata } from "@/content/legal-page";
export const generateMetadata = () => legalMetadata("terms");
export default function Page() { return <LegalPage doc="terms" />; }
