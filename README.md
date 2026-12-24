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

## Publish a mix

**`mixes.json` is the single content/configuration file.** Its `_TODO` note names
the remaining launch work. All placeholder player and social URLs are marked
`TODO_…` there. No real third-party account or audio has been added.

Add one object to the `mixes` array, for example:

```json
{ "id": "new-selection", "title": "New selection", "mixcloudUrl": "https://www.mixcloud.com/YOUR_PROFILE/YOUR_MIX/", "date": "2027-01-08", "tags": ["Techno", "Electro"], "cover": "assets/new-cover.webp", "coverAlt": "Describe the cover artwork", "sample": false }
```

- Use a unique lowercase `id`, a real `YYYY-MM-DD` date, and the Mixcloud mix URL
  (profile plus mix slug, not a profile URL or an iframe URL).
- The newest date becomes the hero's latest mix. Up to six newest mixes display.
  Existing covers can be reused, or put an owned SVG/PNG/JPEG/WebP in `assets/`.
- New entries follow the same one-object-per-line format as the preview entries.
  Use descriptive alternative text. Replace/remove the three preview selections
  and set `sample` to `false` on real releases.
- The Mixcloud/social/support destinations are all in `links`. Replace each
  `TODO_…` with its actual HTTPS URL. Unconfigured destinations show a coming-soon
  message and never open a fake profile or request a player.
- Update `station.bio` and confirm the weekly slot in `schedule`. The default
  Friday 21:00 slot is explicitly marked unconfirmed. Set `confirmed: true` only
  when it is real. `dayOfWeek` uses Sunday=0 through Saturday=6. Keep
  `timeZone: "Europe/Berlin"`; this applies CET in winter and CEST in summer.

No HTML edits or helper scripts are needed to add a mix or change these links.

## Visual direction: Night Signal

The first `:root` block in `styles.css`, labelled **THEME: Night Signal**, is the
single visual configuration. Replace its custom-property values to swap the
direction without editing HTML, JavaScript or mix content. Structural and
responsive rules below it consume the same tokens.

- Palette: `--ink`, `--paper`, `--muted`, `--line`, `--accent` and its hover,
  soft and border variants.
- Typography: `--font`, `--font-display`, `--mono`, `--text-*`, `--weight-*`,
  `--tracking-*` and `--leading-*`. The default uses geometric system fonts;
  no font download is needed.
- Hero: `--hero-effect-mask`, colour, inset, opacity and animation. Night Signal
  uses the original local `assets/waveform.svg` as a thin cyan mask with a slow
  opacity breath. The original hero illustration can be shown with
  `--hero-art-display`; the default keeps it hidden.
- Cards: `--card-surface`, `--card-border`, `--card-radius`, `--card-shadow`
  and their hero/mix/support overrides. Artwork filters, button styles and focus
  treatment are also tokens. Existing SVG cover art remains content; the
  `--card-art-filter` and `--brand-filter` tokens control its presentation.

Reduced-motion preferences always disable animation and transitions, including
after a theme swap. There is no runtime theme switcher or saved preference.

## Playback and privacy

Initial page load reads local files only. Neither the Mixcloud iframe nor
`widgetApi.js` is present until the visitor chooses a configured mix. The visible
notice explains the connection and possible third-party cookies before that
action. Consent is not written to cookies or browser storage.

The hero's Listen button loads the newest mix's widget and requests playback
through the official widget API after its ready signal. Browser playback policy,
blocked embeds, connectivity and Mixcloud availability can still require a play
press inside the widget. The UI provides the player controls and a direct
Mixcloud link if automatic playback fails. Opening another mix removes the
previous iframe; Close player removes it and restores keyboard focus.

Local checks use a stub player to exercise consent, one-player-at-a-time behavior
and playback commands **without fetching or playing third-party music**. Add
owned real links and test their actual Mixcloud playback before public launch.

## Cloudflare Pages

Nothing has been pushed, deployed, purchased or configured externally.

### Connect a repository

When ready, create/connect the desired repository in Cloudflare Pages yourself.
Choose no framework, leave the build command empty, and use this folder as the
build output directory (`.` when it is the repository root). The folder is the
site; there is no compilation step. Follow Cloudflare's current dashboard labels
if they differ.

### Optional direct upload

If Wrangler is already available in your own environment, the equivalent manual
deployment from this directory is:

```sh
npx wrangler pages deploy . --project-name elektrowave
```

This is documentation only, not part of the local setup or verification. It
requires your own Cloudflare authentication/project and may prompt you. No npm
command or dependency installation was run to build this site.

### Domain and email

1. In the Pages project's Custom domains, add `elektrowave.net` and follow the
   required DNS steps. Add `www.elektrowave.net` as well if using it.
2. Configure a Cloudflare **Single Redirect rule** on the zone:
   - Match expression: `(http.host eq "www.elektrowave.net")`.
   - Dynamic destination expression:
     `concat("https://elektrowave.net", http.request.uri.path)`.
   - Status: **301**. **Preserve query string**: enabled.
   - Enable HTTPS for the custom domains and verify path/query preservation.
3. `_redirects` normalizes `/index.html` to `/`. **Pages `_redirects` cannot match
   source hostnames.** Therefore the www rule above must be configured in
   Cloudflare, not represented as an unsupported host rule in that file. An
   unconditional `/*` apex redirect would cause a redirect loop and is not used.
4. In Cloudflare Email Routing, configure `hello@elektrowave.net` to forward to
   the owner's chosen mailbox, complete destination verification, and apply the
   DNS records Cloudflare requests. Test delivery and replies. Bookings use that
   same address. No mailbox or routing account was created here.

The production canonical/OG URLs and sitemap already use
`https://elektrowave.net/`. `assets/og-image.png` is a 1200×630 local original
share card; the editable source is `assets/og-image.svg`.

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

## Local verification

The saved viewport screenshots are in `screenshots/`. `checks/results.json`
records the actual functional/browser checks. The check scripts use existing
Python tooling and attach only to a new tab in the already-running managed
Brave at `127.0.0.1:9222`; they never launch another browser/profile. They do not
need to run or be installed to serve the site. See `DONE.md` for exact results,
review status, the local commit and remaining TODOs.

Official references checked:

- [Mixcloud widget API source](https://widget.mixcloud.com/media/js/widgetApi.js)
- [Cloudflare Pages headers](https://developers.cloudflare.com/pages/configuration/headers/)
- [Cloudflare Pages redirects](https://developers.cloudflare.com/pages/configuration/redirects/)
