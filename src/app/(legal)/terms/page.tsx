import type { Metadata } from "next";
import Link from "next/link";
import { SupportContact } from "@/components/SupportContact";

export const metadata: Metadata = {
  title: "Terms of Service · TuneMate",
  description: "The rules for using TuneMate.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p>
        These terms are the agreement between you and TuneMate for using the website and the Android app. By creating an account you agree to
        them, and to our <Link href="/privacy">Privacy Policy</Link> and <Link href="/guidelines">Community Guidelines</Link>.
      </p>

      <h2>Who can use TuneMate</h2>
      <p>
        You must be at least 18 years old and able to agree to these terms. One account per person. Keep your sign-in details to yourself;
        you&apos;re responsible for what happens on your account.
      </p>

      <h2>Your content</h2>
      <p>
        You keep ownership of what you post: your profile, messages, mixtape notes, hot takes and comments. You give TuneMate permission to store
        it and show it to the members it&apos;s meant for, only to run the service. That permission ends when you delete the content or your
        account, except for copies already in backups until they expire.
      </p>
      <p>
        Only share playlists and links you&apos;re allowed to share. TuneMate shows song titles, artists, artwork and links that come from the
        music services; the music itself stays on those services and belongs to its rights holders.
      </p>

      <h2>Behaviour</h2>
      <p>
        Follow the <Link href="/guidelines">Community Guidelines</Link>. Don&apos;t harass people, impersonate anyone, send spam, scrape the
        service, try to get around blocks or security, or use TuneMate for anything illegal. We may remove content or suspend or delete
        accounts that break these rules, and we&apos;ll tell you why when we can.
      </p>

      <h2>Music services</h2>
      <p>
        Importing from YouTube means you also agree to the{" "}
        <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">
          YouTube Terms of Service
        </a>
        . If you connect Spotify, Spotify&apos;s terms apply to your Spotify account. Those services can change or limit what we can import.
      </p>

      <h2>The service</h2>
      <p>
        TuneMate is free and provided as it is. We work to keep it running and accurate, but we can&apos;t promise it will always be available,
        that every playlist will import, or that matches will lead to friendships. We may change or stop features, and we&apos;ll give notice of
        big changes where we can. Taste scores are a bit of fun worked out from playlists, not a judgement of anyone.
      </p>
      <p>
        You&apos;re responsible for how you meet and talk with other members. Be careful about sharing personal details, and meet people in
        public if you choose to meet at all.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent the law allows, TuneMate isn&apos;t liable for indirect losses, or for what other members say or do. Nothing in these terms
        limits rights you have by law that can&apos;t be limited.
      </p>

      <h2>Ending things</h2>
      <p>
        You can delete your account at any time from <strong>Profile &amp; privacy</strong>. We may close accounts that break these terms. The
        parts of these terms that by their nature should continue (like liability) still apply afterwards.
      </p>

      <h2>Changes and contact</h2>
      <p>
        If we change these terms in a way that matters, we&apos;ll say so in the app before the change applies; using TuneMate afterwards means
        you accept them. Questions: <SupportContact />.
      </p>
    </>
  );
}
