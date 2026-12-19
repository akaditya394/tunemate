# YouTube API: what we changed and what still needs an answer

Not legal advice. Source: [YouTube API Services Developer Policies](https://developers.google.com/youtube/terms/developer-policies).

| Policy | Status |
|---|---|
| Stored API data is refreshed or deleted within 30 days (III.E.4) | Daily job `/api/cron/music-data`: re-reads from day 20, clears on day 29 what can't be read. Needs `CRON_SECRET` on the host. |
| Account data is deleted within 7 days of disconnecting | Disconnecting deletes playlists that came from the account, straight away. |
| Account data goes when access is revoked at Google | Account playlists need a live permission to refresh, so they are cleared before day 30. |
| Unused copies aren't kept | The same job deletes songs no playlist uses (`purge_unused_music`). |
| No new or derived data or metrics from API data | **Open.** YouTube can grant permission through its form if scores are clearly labelled as ours. The label is on the People, Taste and profile screens. |
| No combining of API data | **Open: needs YouTube's answer.** Matching compares playlists from different people. |

If the answer is no, set `YOUTUBE_IN_MATCHING=off` and run `npm run recompute`. YouTube playlists then only show and play.
Typed song lists (MusicBrainz and Wikidata, both public-domain data) keep taste and matching working. Members who only
have YouTube playlists get no taste profile or matches until they type some songs.

Not covered by the switch or the job: songs members chose to share in posts, mixtapes, challenges and games. Each keeps
its own copy of the title, artist, artwork and link, and the weekly genre count reads those songs' genres. Ask about these too.

## Asking YouTube

The answers for YouTube's form are in [YOUTUBE_FORM_ANSWERS.md](YOUTUBE_FORM_ANSWERS.md).
