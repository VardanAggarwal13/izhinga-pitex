import type { Metadata } from "next";
import { LegalPage } from "@/components/customer/Legal";
import { PRIVACY_SECTIONS } from "@/components/customer/legalContent";

export const metadata: Metadata = { title: "Privacy Notice" };

export default function PrivacyPage() {
  return <LegalPage title="Privacy Notice" intro="What we collect, why, and how we look after it." sections={PRIVACY_SECTIONS} />;
}
