# Asian Points

A Japan holiday game for four players. Complete 60 challenges across Lifestyle, Food and Culture, earn a perk every five points and compare scores on the leaderboard.

## Playing

Open the [game](https://joelith.github.io/asian-points/) on a trusted device. Sign in with the family password and choose a player. Everyone sharing this login can edit all four players. Avoid sharing the password outside the group.

Open Food → KFC for Christmas to preview the Festive Bucket Hat. Unlocking it equips it for the selected player. Switch it on or off from Food or Settings. This bonus has no effect on the 60 skills, points or ranks. The hat syncs with the player and is included in new backups. Older backups preserve cosmetics.

A first visit needs internet. Once the footer says “Offline ready”, the app can reopen from its cache. Keep the app open or reopen it online to send pending changes. The sync indicator shows the pending count. On two devices editing the same skill, the last change received by Firebase wins. Changes to different skills merge. Sign out after syncing if you want to remove this app's local score cache.

Settings can import a backup from the original offline game. Three-player backups leave the fourth player unchanged. Importing or resetting changes the shared scores, so export a backup before replacing them.

## Deployment

GitHub Pages serves the static files in the project root from `main`. There is no build step. Bump the cache version in `sw.js` whenever publishing a change. Firebase Authentication handles sign-in. Realtime Database rules restrict reads and per-skill writes to one family UID. The protected database keeps the first three names in `family/names` for compatibility with older devices and the fourth in `family/extraName`. Scores use independent keys from `family/skills/p0` to `family/skills/p3`. The web config identifies the project, it does not grant database access. Never commit passwords, exports, tokens or service account credentials.
