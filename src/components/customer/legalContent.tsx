import type { LegalSection } from "@/components/customer/Legal";

/** The wording of the campaign terms and the privacy notice. Shared by the /terms and /privacy pages and the pop-up on the registration screen, so they can never disagree. */

export const TERMS_SECTIONS: LegalSection[] = [
  {
    title: "About this campaign",
    body: <p>iZhinga at PITEX is a Spin &amp; Win campaign run by iZhinga at its PITEX stall. These terms apply when you register or sign in and take part.</p>,
  },
  {
    title: "Who can take part",
    body: (
      <>
        <p>Anyone can take part by registering with their name, an email address and an Indian mobile number.</p>
        <p>Each person may register once and receive one spin, and one entry is allowed from each phone. Entries that are false, duplicated or made with automated tools may be cancelled, together with any reward won.</p>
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
        <p>The wheel can land on: 100 iZ Coins worth of ₹100/-, 300 iZ Coins worth of ₹300/-, a Gift From iZhinga, a Lucky Draw, or “Oops! Better luck next time”.</p>
        <p>Your result is decided by the system when you spin and cannot be changed, swapped or exchanged for cash.</p>
      </>
    ),
  },
  {
    title: "Claiming your reward",
    body: (
      <>
        <p>Show your reward screen to the iZhinga stall team to claim a Gift From iZhinga.</p>
        <p>iZ Coins (100 or 300) are credited to your iZhinga app account within 24 to 48 hours. See the iZ Coins terms below.</p>
        <p>To enter the Lucky Draw, contact the iZhinga team at the stall to confirm your entry. The winners are announced on Saturday, 5 December and Sunday, 6 December, and the team contacts them using the mobile number or email they registered with.</p>
        <p>The details of each reward, such as how a coupon can be used, are shown on your reward screen.</p>
      </>
    ),
  },
  {
    title: "iZ Coins: Terms & Conditions",
    body: (
      <ol className="space-y-2.5">
        <li className="!list-decimal">Rewards won through the Spin the Wheel activity are redeemable only upon successful registration and sign-up on the iZhinga app.</li>
        <li className="!list-decimal">
          <b className="font-bold text-navy">Mandatory registration match:</b> To claim an iZ Coins reward, participants must register on the iZhinga app using the exact same registration method and details used during the Spin the Wheel activity.
          <ul className="mt-1.5 space-y-1.5">
            <li>If registered using an email address, the same email address must be used to sign up on the app.</li>
            <li>If registered using a mobile number, the same mobile number must be used to sign up on the app.</li>
          </ul>
        </li>
        <li className="!list-decimal">Any mismatch in the email address or mobile number provided during the activity and those used for app registration may result in the reward being deemed ineligible for redemption.</li>
        <li className="!list-decimal">Each reward is linked to the eligible participant and cannot be transferred to another person or account.</li>
        <li className="!list-decimal">iZhinga reserves the right to verify registrations and reject claims that do not meet the above eligibility criteria.</li>
        <li className="!list-decimal">Participation in the activity implies acceptance of these Terms &amp; Conditions.</li>
      </ol>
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

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    title: "What we collect",
    body: (
      <ul>
        <li>Your name, and the email address and mobile number you register with.</li>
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
    body: <p>Your email address and mobile number are stored encrypted. Only authorised iZhinga team members can see participant details, and only to run the campaign.</p>,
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
        <li>A small anonymous cookie that records which QR code you came from and recognises this phone, so each person can take part once. It does not contain your name or contact details.</li>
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
