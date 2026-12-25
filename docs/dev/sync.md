# Accounts and sync (js/sync.js)

- Optional. Email magic link (PKCE flow; the link must be opened in the same browser). Only on http(s)
  and only when `js/config.js` has values. Otherwise the Account section/status are hidden or explain why.
- **Local first:** localStorage stays what the app reads. Push after `save()` (debounced ~1 s): upsert
  rounds added since the last sync, mark removed ones `deleted = true` (tombstones), upsert one
  `profiles` row (settings + presets). Pull on load, sign-in, tab focus, Sync now: rows with
  `updated_at > cursor` (minus 60 s overlap; applyRemote is idempotent).
- Sync state is in localStorage `arithmeticTrainer.sync` (`ids` = round ids known synced, `cursor`, profile stamp).
- A round synced before but missing locally = deleted here, not pushed yet: a pull must not bring it
  back (tested). Remote tombstones win on merge.
- First sign-in with local rounds asks: add them to the account, or use only the account's rounds.
- The client is `@supabase/supabase-js@2.117.3` UMD from jsDelivr with an SRI hash (`CLIENT_URL`,
  `CLIENT_SRI` in sync.js). The same version is a dev dependency so tests serve identical bytes.
  Upgrade both together and recompute the hash.
- **Status:** code and mocked tests are done; **the real Supabase project is not set up yet** (README
  Deploy steps 3–5: run schema.sql, set Site URL/redirects, fill config.js, custom SMTP before launch).
