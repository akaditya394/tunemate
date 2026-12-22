import type { Metadata } from "next";
import Link from "next/link";
import { SupportContact } from "@/components/SupportContact";

export const metadata: Metadata = {
  title: "Privacy Policy · TuneMate",
  description: "What TuneMate collects, why, who it is shared with, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p>
        TuneMate matches people by the music in their playlists. This page explains what we collect to do that, what other members can see,
        which services help us run it, and how to delete everything. It covers the website and the Android app.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Account:</strong> your email address and a password (stored only as a secure hash by our sign-in provider), or your Google
          account if you sign in with Google (we receive your name, email and profile picture).
        </li>
        <li>
          <strong>Profile:</strong> the display name, photo, bio, city and age you choose to add. Everything except the display name is optional.
        </li>
        <li>
          <strong>Music:</strong> the playlists you import (titles, tracks, artists, artwork and links), the songs you type in yourself, and the taste profile we work out from them.
          If you connect YouTube or Spotify, we keep an access token so we can read your playlists. It is encrypted before it is stored, and we
          only ask for read-only access.
        </li>
        <li>
          <strong>Activity:</strong> who you connect with, your chat messages, mixtapes, posts, reactions, votes, reports and blocks.
        </li>
        <li>
          <strong>Notifications:</strong> if you allow them in the Android app, a push token that lets us send notifications to that phone.
        </li>
        <li>
          <strong>Technical:</strong> the session cookies that keep you signed in, and standard server logs (such as IP address and time of
          request) kept by our hosting providers for security.
        </li>
      </ul>
      <p>
        We don&apos;t use advertising or analytics trackers, we don&apos;t collect your precise location, and we don&apos;t sell your data.
      </p>

      <h2>Why we use it</h2>
      <ul>
        <li>To run your account and sign you in.</li>
        <li>To build your taste profile and rank how closely other members&apos; taste matches yours.</li>
        <li>To show your profile to people you match with, and to deliver messages, mixtapes and notifications.</li>
        <li>To keep the community safe: handling reports and blocks, and stopping spam and abuse.</li>
      </ul>

      <h2>What other members see</h2>
      <p>
        Your display name, photo, bio, city, age (if you add them), your taste profile and the playlists you haven&apos;t hidden are visible to
        signed-in members you can match with. Your email address is never shown. You can turn off <strong>Discoverable</strong> on your
        profile to stop appearing in matches; people you&apos;re already connected with can still see you. Blocking someone hides you from each
        other completely. Chat messages are only visible to the two people in the conversation.
      </p>

      <h2>Services that help run TuneMate</h2>
      <ul>
        <li>
          <strong>Supabase</strong>: our database, sign-in and file storage.
        </li>
        <li>
          <strong>Vercel</strong>: hosts the website and the server.
        </li>
        <li>
          <strong>Google</strong>: Google sign-in, and the YouTube API Services we use to read playlists. See the{" "}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
            Google Privacy Policy
          </a>
          .
        </li>
        <li>
          <strong>MusicBrainz and Wikidata</strong>: public music databases. When you type in songs, we look up the song and artist names
          there (never your name or account).
        </li>
        <li>
          <strong>Spotify</strong>: only if you connect a Spotify account.
        </li>
        <li>
          <strong>Expo and Firebase Cloud Messaging</strong>: deliver push notifications to the Android app.
        </li>
      </ul>
      <p>These providers may process data in countries other than yours. They act on our instructions and may not use your data for their own purposes.</p>

      <h2>YouTube and Google data</h2>
      <p>
        When you connect YouTube, TuneMate reads your playlists through the YouTube API Services, read-only. We use that data only to show your
        playlists and work out your taste, and we never share it for advertising. You can disconnect it from your Playlists page, which deletes the playlists you picked from that account, or remove TuneMate&apos;s
        access at any time from your{" "}
        <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">
          Google security settings
        </a>
        . Using YouTube features also means agreeing to the{" "}
        <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">
          YouTube Terms of Service
        </a>
        . We refresh playlist details from YouTube at least every 30 days, and clear the ones YouTube no longer lets us read.
      </p>
      <p>
        When you press play, the song runs in YouTube&apos;s own player on our page. The player only loads at that moment, and from then on YouTube
        receives what it would if you watched the video there, such as your IP address, and may set its own cookies. Album covers are also
        loaded from YouTube&apos;s image servers.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your data while your account exists. You can remove a playlist, a post or a mixtape at any time. When you delete your account,
        your profile and everything linked to it are deleted straight away: playlists, taste profile, matches, chats (for both people),
        mixtapes, posts, reactions, push tokens and connected music accounts. A few shared items (for example a challenge you set up) stay
        without your name. Copies in our database provider&apos;s backups are removed as those backups expire.
      </p>

      <h2>Your choices and rights</h2>
      <ul>
        <li>Edit your profile or hide playlists at any time.</li>
        <li>Turn off Discoverable, block people, or turn off notifications in your phone&apos;s settings.</li>
        <li>
          Delete your account from <strong>Profile &amp; privacy</strong> on the website or in the app.
        </li>
        <li>
          Ask for a copy of your data, or ask us to correct it, by contacting us at <SupportContact />.
        </li>
      </ul>
      <p>Depending on where you live, you may also have the right to complain to your local data protection authority.</p>

      <h2>Age</h2>
      <p>
        TuneMate is for people aged 18 and over. We don&apos;t knowingly collect data from anyone younger; if we learn we have, we delete the
        account.
      </p>

      <h2>Security</h2>
      <p>
        Connections are encrypted (HTTPS), music-service tokens are encrypted at rest, and database rules make sure each member can only read
        what they&apos;re allowed to. No system is perfectly secure; if something goes wrong that affects your data, we will tell you.
      </p>

      <h2>Changes and contact</h2>
      <p>
        If we change this policy in a way that matters, we&apos;ll say so in the app before it takes effect. Questions or requests: <SupportContact />.
        See also our <Link href="/terms">Terms</Link> and <Link href="/guidelines">Community Guidelines</Link>.
      </p>
    </>
  );
}
