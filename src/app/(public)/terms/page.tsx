import type { Metadata } from "next";
import { LegalPage } from "@/components/customer/Legal";
import { TERMS_SECTIONS } from "@/components/customer/legalContent";

export const metadata: Metadata = { title: "Campaign Terms" };

export default function TermsPage() {
  return <LegalPage title="Campaign Terms" intro="The simple rules for iZhinga at PITEX." sections={TERMS_SECTIONS} />;
}
