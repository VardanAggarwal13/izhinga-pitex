import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/customer/Legal";

export const metadata: Metadata = { title: "Campaign Terms" };

const SECTIONS: LegalSection[] = [
  {
    title: "About this campaign",
    body: <p>iZhinga at PITEX is a Spin &amp; Win campaign run by iZhinga at its PITEX stall. These terms apply when you register or sign in and take part.</p>,
  },
  {
    title: "Who can take part",
    body: (
      <>
        <p>Anyone can take part by registering with their name and an email address or Indian mobile number.</p>
        <p>Each person may register once and receive one spin. Entries that are false, duplicated or made with automated tools may be cancelled, together with any reward won.</p>
      </>
    ),
  },
  {
    title: "How it works",
    body: (
      <ul>
        <li>Register or sign in.</li>
        <li>Complete the listed activities, such as following iZhinga on social media, downloading the app and leaving a rating.</li>
        <li>If the stall team asks for it, check in with a team member to unlock your spin.</li>
        <li>Spin the wheel once to see your result.</li>
      </ul>
    ),
  },
  {
    title: "Rewards",
    body: (
      <>
        <p>The wheel can land on: 100 iZhinga Miles, 300 iZ Coins worth of ₹300/-, Exclusive iZhinga Goodies, a Lucky Draw Entry, or “Oops! Better luck next time”.</p>
        <p>Your result is decided by the system when you spin and cannot be changed, swapped or exchanged for cash. Rewards depend on campaign allocation and availability while stocks last.</p>
      </>
    ),
  },
  {
    title: "Claiming your reward",
    body: (
      <>
        <p>Show your reward screen to the iZhinga stall team to claim a physical reward. Each reward shows the date until which it can be claimed. A reward that is not claimed by then expires.</p>
        <p>The details of each reward, such as how a coupon can be used, are shown on your reward screen.</p>
      </>
    ),
  },
  {
    title: "Oops! Better luck next time",
    body: <p>An “Oops! Better luck next time” result does not win a prize and does not give a further spin, unless the stall team tells you otherwise.</p>,
  },
  {
    title: "Changes to the campaign",
    body: <p>iZhinga may pause, change or end the campaign, for example if there is a technical problem or a risk of misuse. Rewards already issued stay claimable until the date shown on them, unless an entry was made unfairly.</p>,
  },
  {
    title: "Questions",
    body: <p>Ask any iZhinga team member at the stall. Your use of your details is described in the privacy notice.</p>,
  },
];

export default function TermsPage() {
  return <LegalPage title="Campaign Terms" intro="The simple rules for iZhinga at PITEX." sections={SECTIONS} />;
}
