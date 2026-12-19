# Answers for YouTube's audit form

Form: [Audit and Quota Extension Form](https://support.google.com/youtube/contact/yt_api_form)

**Send it only after the changes it describes are live.** You sign that every answer is true. Sending it starts a formal
compliance review, and Google can limit or end API access if it finds a problem.

## 1. Request type
"Complete a compliance audit to request for additional quota". The other choice is for people YouTube asked to
re-audit. Section 5 makes clear that no extra quota is needed.

## 2. You (only you can fill this in)
- Applying: As an individual user
- Full legal name, address, contact name and email: **yours**
- Organization's legal name and parent company: self
- Website: https://tunemate-ochre.vercel.app
- Category: Social Media and Community Platforms
- Size: Independent Developer/Sole Proprietor

## 3. Business model
**Your work as it relates to YouTube**

> TuneMate is an 18+ website and Android app where people meet through the music they like. A member can import YouTube
> playlists by pasting a public link, or by connecting their account with read-only access (youtube.readonly) and picking
> playlists. They can also type songs in by hand, without using YouTube.
>
> Imported playlists appear on the member's page with the official YouTube embedded player and links back to YouTube Music,
> so members discover and play more music on YouTube. From the artists, songs and topic categories in the playlists a
> member chose, TuneMate works out a music taste summary and shows how much two members' taste has in common. These results
> are labelled as worked out by TuneMate, not by YouTube.
>
> We never upload, edit or delete anything on YouTube, and we don't use views, likes, comments or subscriber counts. We
> don't sell API data or use it for advertising. We refresh stored playlist data within 30 days, clear what we can no longer
> read, and delete playlists picked from an account when the member disconnects it.

- Audience: General Public
- Revenue: Free service
- Ads: Not applicable
- Google representative: No
- How you first heard about the API: **yours** (optional)

## 4. TuneMate
- API client name: TuneMate. The name does not contain "YouTube".
- Access URL and login URL: https://tunemate-ochre.vercel.app and https://tunemate-ochre.vercel.app/login
- Privacy: https://tunemate-ochre.vercel.app/privacy
- Terms: https://tunemate-ochre.vercel.app/terms
- Publicly accessible: Yes
- Demo account: needed, with sample playlists. To be created.
- Instructions: "Log in with the demo account. Crate shows imported playlists and the YouTube connection. Taste shows the
  summary. Your People shows the comparison with other members."

## 5. API use
- Projects: 1
- Project number: 45195464364. This comes from the sign-in client. **Check that YOUTUBE_API_KEY belongs to the same project.**
- Use cases: Websites & Mobile Apps, and Others
- Google sign-in (OAuth): Yes

**Others**

> Members import playlists they choose (public link or youtube.readonly). TuneMate shows the playlists, summarises the
> member's own taste, and compares artists, songs and genres between members to show what they have in common, with a
> similarity score. It also lists songs only one member has saved. Scores are labelled as TuneMate's own. We ask for
> permission for these derived results, and for guidance on songs members share in posts or mixtapes.

- Derived metrics agreement: **read it and tick it yourself.** This is the permission TuneMate needs. It covers scores that
  are labelled as ours. Titles and names must still be refreshed or deleted within 30 days.
- Expected volume: Fewer than 1,000 requests per day
- Endpoints: `youtube.channels.list`, `youtube.playlistItems.list`, `youtube.playlists.list`, `youtube.videos.list`
- Quota: No change / Default quota

**Files for this section** (take them from the live site, at least 1280x720, with the address bar showing)
- [ ] Privacy page, YouTube section
- [ ] Home page, showing the privacy link
- [ ] Terms page
- [ ] YouTube connection: Google's permission screen, and Disconnect
- [ ] Playlist page with the YouTube player

## 6. Extra files
- [ ] Architecture diagram (required)
- [ ] User flow diagram (required)

## 7. Sign-off (only you)
Terms of Service, Developer Policies, accuracy and data use. You also agree to tell YouTube before changing how TuneMate
uses its data, which includes adding a paid plan.

## Known gap to mention
Songs members share in posts, mixtapes, challenges and games keep a copy of the title, artist, artwork and link. The 30-day
refresh doesn't reach those copies yet, so the answer in section 3 says "stored playlist data", not all data. Add this to
section 4's instructions so the reviewer knows:

> Songs a member shares in a post, mixtape, challenge or game keep a copy of the title, artist, thumbnail and link, which is
> not yet refreshed every 30 days. Please tell us if you need this changed.
