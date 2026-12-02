import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/customer/Legal";

export const metadata: Metadata = { title: "Privacy Notice" };

const SECTIONS: LegalSection[] = [
  {
    title: "What we collect",
    body: (
      <ul>
        <li>Your name and the email address or mobile number you register with.</li>
        <li>Your password. We never store it as you typed it, only as a one-way scrambled version that cannot be turned back into the password.</li>
        <li>If you choose Continue with Google, the name and email address Google shares with us.</li>
        <li>What you do in the campaign: the activities you complete, your spin result and your reward claim.</li>
        <li>Which stall QR code brought you here, so we can see how the campaign is working.</li>
      </ul>
    ),
  },
  {
    title: "Why we use it",
    body: <p>To let you take part, keep one entry per person, show you your reward, let the stall team confirm and hand over rewards, and understand how the campaign performed.</p>,
  },
  {
    title: "How we protect it",
    body: <p>Your email address or mobile number is stored encrypted. Passwords are stored only in scrambled form. Only authorised iZhinga team members can see participant details, and only to run the campaign.</p>,
  },
  {
    title: "Who can see it",
    body: (
      <>
        <p>The iZhinga stall team can see your name and contact details to confirm your entry and give you your reward. We do not sell your details.</p>
        <p>The campaign runs on hosting and database services provided by Vercel and MongoDB Atlas, and on Google if you sign in with Google.</p>
      </>
    ),
  },
  {
    title: "Cookies",
    body: (
      <ul>
        <li>A sign-in cookie that keeps you signed in on this device.</li>
        <li>A small anonymous cookie that records which QR code you came from. It does not contain your name or contact details.</li>
      </ul>
    ),
  },
  {
    title: "How long we keep it",
    body: <p>We keep your details only as long as they are needed to run the campaign and deal with reward claims.</p>,
  },
  {
    title: "Your choices",
    body: <p>You can ask the iZhinga team at the stall to correct or remove your details. We will not send you marketing messages unless you separately agree to receive them.</p>,
  },
  {
    title: "Questions",
    body: <p>Ask any iZhinga team member at the stall. The rules of the campaign are in the campaign terms.</p>,
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy Notice" intro="What we collect, why, and how we look after it." sections={SECTIONS} />;
}
