import type { Metadata } from "next";
import Link from "next/link";
import { SupportContact } from "@/components/SupportContact";

export const metadata: Metadata = {
  title: "Community Guidelines · TuneMate",
  description: "How to be a good member of the TuneMate listening room.",
  alternates: { canonical: "/guidelines" },
};

export default function GuidelinesPage() {
  return (
    <>
      <h1>Community Guidelines</h1>
      <p>
        TuneMate is a listening room. People come here to share songs and find others who hear things the way they do. Argue about music all
        you like; be decent to the people.
      </p>

      <h2>Do</h2>
      <ul>
        <li>Be yourself: your real taste, your own photo or none at all.</li>
        <li>Take &quot;no&quot; well. If someone declines or doesn&apos;t reply, move on.</li>
        <li>Disagree with the take, not the person.</li>
        <li>Report anything that breaks these rules. It&apos;s anonymous to the person you report.</li>
      </ul>

      <h2>Don&apos;t</h2>
      <ul>
        <li>Harass, threaten, bully or keep messaging someone who isn&apos;t interested.</li>
        <li>Post hate speech or attack people for who they are.</li>
        <li>Send sexual content, or anything involving minors in any way.</li>
        <li>Impersonate someone or make fake accounts.</li>
        <li>Spam: ads, repeated messages, mass connection requests, or links to scams.</li>
        <li>Share someone else&apos;s private information.</li>
        <li>Post anything illegal, or links to pirated music.</li>
      </ul>

      <h2>Staying safe</h2>
      <p>
        Your email is never shown, and you decide what else goes on your profile. Block anyone from the ⋯ menu on their profile or chat: they
        won&apos;t be able to see you or message you. Be careful about moving to other apps or sharing personal details with people you&apos;ve
        just met here.
      </p>

      <h2>What happens when you report</h2>
      <p>
        Reports go to TuneMate&apos;s moderators. We may remove content, warn the member, or suspend or delete their account, depending on
        what happened. For anything urgent or dangerous, contact local emergency services first. You can also reach us at <SupportContact />.
      </p>
      <p>
        These guidelines are part of our <Link href="/terms">Terms</Link>.
      </p>
    </>
  );
}
