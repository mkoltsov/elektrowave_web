# Elektrowave

A small, static home for an independent electronic-music station. Plain HTML,
CSS, vanilla JavaScript, and local original artwork. No framework, package
installation, build step, analytics, external fonts, or hosted audio.

## Run locally

From this directory:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/`. Stop the server with Ctrl+C. Use a local server
rather than a `file://` URL so the browser can read `mixes.json`.

## Release content

`mixes.json` is the single content/configuration file. The application displays
all releases, newest first by date, and uses the newest for the hero. There is
no fixed archive limit, so future releases do not hide the existing selections.
Release destinations are verified published Mixcloud shows. Add only verified
destinations.

Each release uses a unique lowercase `id`, title, valid `YYYY-MM-DD` date,
`tags` array, existing local cover path and an actual verified Mixcloud mix URL
(profile plus mix slug, not a profile or iframe URL). An optional `description`
string appears as plain text. Set `sample: false` for actual releases.
Descriptions, titles and tags are never rendered as HTML.

Every valid Mixcloud release has a direct external link, including before the
widget is loaded and after it is closed. Only HTTPS Mixcloud profile/mix paths
are accepted. Placeholder or invalid URLs create no external release link.
Reuse the existing public repository artwork; no media upload or build step is
required to update metadata.

The `links` object holds the ready Mixcloud, SoundCloud, YouTube, Discord,
Ko-fi and Patreon destinations. The community section has direct HTML links as
well as matching `data-social` bindings. Keep both in sync when changing a URL.
Unconfigured social links are hidden by the binding function. Only show ready
accounts; excluded or unavailable channels are omitted.
Ko-fi uses a support action and Patreon links to its free creator page. The
support card uses the unchanged original JPEG downloaded from Ko-fi's promotion
tools, served locally from `assets/kofi/`. It links directly to the support page;
no third-party widget, tracking script or external image request is added.
The weekly Berlin slot remains explicitly unconfirmed until the owner confirms it; do not change it as
part of release publication. `dayOfWeek` uses Sunday=0 through Saturday=6.

## Visual direction: Swiss Terminal

The owner-approved hybrid from mock11 is applied to the full site: cream,
black Swiss typography, cobalt-blue accents and record graphic, and local
monospace for metadata. Body copy, headings and buttons remain sans-serif.
The cursor is a **thin bar**, and the mobile eyebrow is left-aligned.

The first `:root` block in `styles.css`, labelled **THEME: Swiss Terminal**, is
the visual configuration. Structural and responsive rules consume its tokens:

- Palette: `--ink` (canvas), `--paper` (text), `--muted`, `--line`, `--accent`
  and its variants.
- Typography: `--font`, `--font-display`, `--mono`, `--text-*`, `--weight-*`,
  `--tracking-*` and `--leading-*`. All fonts are local/system fallbacks.
- Hero/cursor: `--hero-art-display`, the blue record asset, and `--cursor-*`
  for the slim blinking bar. Reduced motion makes it static.
- Cards: `--card-*` and hero/mix/support overrides; artwork and focus treatment
  have separate tokens. The existing mix covers remain unchanged content,
  while titles and descriptions come from `mixes.json`.

Mix selection metadata displays filename-style labels derived from the existing
IDs. Release data remains separate from the visual theme. Page controls have blue focus rings;
controls over dark cover artwork use a contrasting light ring.

The header logo, favicon, hero record and 1200×630 social card match the hybrid.
There is no runtime theme switcher or saved preference. All existing site
sections, anchors and click-to-load player behavior are retained.

## Playback and privacy

Initial page load reads local files only. Neither the Mixcloud iframe nor
`widgetApi.js` is present until the visitor chooses a configured mix. The visible
notice explains the connection and possible third-party cookies before that
action. Consent is not written to cookies or browser storage.

The hero's Listen button loads the newest mix's widget and requests playback
through the official widget API after its ready signal. Browser playback policy,
blocked embeds, connectivity and Mixcloud availability can still require a play
press inside the widget. The UI provides the player controls and a direct
Mixcloud link on every configured card. Opening another mix removes the
previous iframe; Close player removes it and restores keyboard focus.

Local checks use a stub player to exercise consent, one-player-at-a-time behavior
and playback commands **without fetching or playing third-party music**. Add
verified real links during integration. Local stub checks establish UI behavior,
not availability or playback of the published release URLs.

## Publishing: GitOps only

The publication source is `mkoltsov/elektrowave_web`. Its existing GitOps
integration deploys the static site to `https://elektrowave.net/` automatically.
There is no framework, build command or separate compilation step.

Prepare and review local changes first. The integrating session must supply the
actual verified Mixcloud URLs in `mixes.json`, verify the public links and check
that all configured releases have the correct descriptions, artwork, genres and dates
before committing or pushing the release. Keep private checks, credentials,
source records and account/session details outside the repository.

Use the existing GitHub deployment path only. Do not perform direct uploads,
change hosting accounts, alter domain/email settings, or create another hosting
project as part of a release update. Publication is not established by a local
preview: the integrator verifies the resulting production page separately.

The production canonical/OG URLs and sitemap use `https://elektrowave.net/`.
Existing public artwork and the approved Swiss Terminal design remain intact.

## Security and hosting notes

`_headers` defines the CSP, referrer policy, MIME protection, frame protection
and restricted browser capabilities. The CSP permits the official Mixcloud
script and current/redirected widget hosts only after the application chooses
to load them. There are no inline scripts, external fonts, arbitrary image
hosts or analytics allowances. `mixes.json` revalidates so new selections appear
without waiting for a long browser cache lifetime.

Cloudflare applies `_headers` and `_redirects` on its platform. Python's simple
server does not implement those files; the browser checks separately exercise
the supplied policy with local response headers. Production domain redirects,
email routing and real media remain launch checks, not locally proven services.

## Verification

Run browser checks against a local server with fixture metadata and a stub
widget. Cover all ten cards, safe external links, literal descriptions,
consent-before-load, only one iframe at a time, close/focus restoration,
keyboard activation, mobile layout, blocked-player fallback and invalid URLs.
Block all third-party requests during those checks; do not fetch or play music.
The supplied CSP must also be exercised, since Python's default static server
does not apply `_headers` automatically.

Keep validation scripts, screenshots and detailed results outside this public
repository. Stub results do not verify actual Mixcloud releases; live URL/data
and deployed-site checks belong to the integrating session.
