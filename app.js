const status = document.getElementById('site-status');
const list = document.getElementById('mix-list');
const views = new Map();
let activeView = null;
let widgetAPI = null;
let noticeTimer;

function announce(message) {
  if (!status) return;
  clearTimeout(noticeTimer);
  status.textContent = message;
  noticeTimer = setTimeout(() => { status.textContent = ''; }, 8000);
}

export function configuredURL(value) {
  if (typeof value !== 'string' || /TODO/i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url : null;
  } catch { return null; }
}

export function mixcloudURL(value) {
  const url = configuredURL(value);
  if (!url || !['mixcloud.com', 'www.mixcloud.com'].includes(url.hostname) || url.port) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length !== 2 || parts.some(part => !/^[a-zA-Z0-9_-]+$/.test(part))) return null;
  return `https://www.mixcloud.com/${parts.join('/')}/`;
}

function zonedParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(date);
  return Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
}

function wallClockToDate(year, month, day, hour, minute, timeZone) {
  const wanted = Date.UTC(year, month - 1, day, hour, minute);
  let guess = wanted;
  for (let i = 0; i < 3; i += 1) {
    const p = zonedParts(new Date(guess), timeZone);
    const represented = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    const correction = wanted - represented;
    guess += correction;
    if (!correction) break;
  }
  return new Date(guess);
}

export function nextSession(schedule, now = new Date()) {
  const { dayOfWeek, hour, minute, timeZone } = schedule;
  if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6 ||
      !Number.isInteger(hour) || hour < 0 || hour > 23 ||
      !Number.isInteger(minute) || minute < 0 || minute > 59 || timeZone !== 'Europe/Berlin') {
    throw new Error('Invalid weekly schedule');
  }
  const current = zonedParts(now, timeZone);
  const calendar = new Date(Date.UTC(current.year, current.month - 1, current.day));
  calendar.setUTCDate(calendar.getUTCDate() + (dayOfWeek - calendar.getUTCDay() + 7) % 7);
  const convert = () => wallClockToDate(calendar.getUTCFullYear(), calendar.getUTCMonth() + 1,
    calendar.getUTCDate(), hour, minute, timeZone);
  let next = convert();
  if (next <= now) {
    calendar.setUTCDate(calendar.getUTCDate() + 7);
    next = convert();
  }
  return next;
}

function renderSchedule(schedule) {
  try {
    const next = nextSession(schedule);
    document.getElementById('reference-slot').textContent = new Intl.DateTimeFormat('en-GB', {
      weekday: 'long', hour: '2-digit', minute: '2-digit', timeZone: schedule.timeZone, hourCycle: 'h23'
    }).format(next);
    const local = document.getElementById('local-slot');
    local.dateTime = next.toISOString();
    local.textContent = new Intl.DateTimeFormat(undefined, {
      weekday: 'long', hour: '2-digit', minute: '2-digit', timeZoneName: 'short'
    }).format(next);
    local.title = new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'short' }).format(next);
    document.getElementById('schedule-notice').hidden = schedule.confirmed === true;
  } catch {
    document.getElementById('local-slot').textContent = 'See the Berlin reference time';
    document.getElementById('schedule-notice').hidden = false;
  }
}

function bindSocialLinks(links) {
  for (const anchor of document.querySelectorAll('[data-social]')) {
    const url = configuredURL(links?.[anchor.dataset.social]);
    if (url) {
      anchor.href = url.href;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer external';
    } else {
      anchor.setAttribute('aria-disabled', 'true');
      anchor.title = 'Coming soon';
      anchor.addEventListener('click', event => {
        event.preventDefault();
        announce('This link is coming soon. Say hello at misha@elektrowave.net.');
      });
    }
  }
}

function timeout(promise, delay) {
  let timer;
  return Promise.race([
    Promise.resolve(promise),
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Player timeout')), delay); })
  ]).finally(() => clearTimeout(timer));
}

function loadWidgetAPI() {
  if (window.Mixcloud?.PlayerWidget) return Promise.resolve(window.Mixcloud);
  if (widgetAPI) return widgetAPI;
  const script = document.createElement('script');
  script.src = 'https://widget.mixcloud.com/media/js/widgetApi.js';
  script.async = true;
  widgetAPI = timeout(new Promise((resolve, reject) => {
    script.onload = () => window.Mixcloud?.PlayerWidget ? resolve(window.Mixcloud) : reject(new Error('Player unavailable'));
    script.onerror = () => reject(new Error('Player unavailable'));
    document.head.append(script);
  }), 12000).catch(error => {
    script.remove();
    widgetAPI = null;
    throw error;
  });
  return widgetAPI;
}

function closePlayer(view, restoreFocus = false) {
  view.iframe?.remove();
  view.close?.remove();
  view.iframe = null;
  view.widget = null;
  view.play.hidden = false;
  view.media.removeAttribute('aria-busy');
  view.message.textContent = '';
  if (activeView === view) activeView = null;
  if (restoreFocus) view.play.focus();
}

async function playMix(view) {
  const url = mixcloudURL(view.mix.mixcloudUrl);
  if (!url) {
    view.message.textContent = 'This mix is coming soon. Check back for the first drop.';
    announce('This mix is coming soon.');
    return;
  }
  if (activeView && activeView !== view) closePlayer(activeView);
  activeView = view;
  if (view.iframe) {
    if (view.widget) {
      try { await timeout(view.widget.play(), 12000); } catch { view.message.textContent = 'Press play in the Mixcloud player to listen.'; }
    }
    return;
  }
  // This user action is the first point at which third-party content is added.
  const frame = document.createElement('iframe');
  const widgetURL = new URL('https://www.mixcloud.com/widget/iframe/');
  widgetURL.searchParams.set('hide_cover', '1');
  widgetURL.searchParams.set('light', '0');
  widgetURL.searchParams.set('feed', url);
  frame.src = widgetURL.href;
  frame.title = `Mixcloud player: ${view.mix.title}`;
  frame.allow = 'autoplay';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  view.iframe = frame;
  view.play.hidden = true;
  view.media.setAttribute('aria-busy', 'true');
  view.media.append(frame);
  const close = document.createElement('button');
  close.className = 'player-close';
  close.type = 'button';
  close.textContent = 'Close player ×';
  close.setAttribute('aria-label', `Close ${view.mix.title} player`);
  close.addEventListener('click', () => closePlayer(view, true));
  view.close = close;
  view.media.append(close);
  view.message.textContent = 'Connecting to Mixcloud…';
  try {
    const api = await loadWidgetAPI();
    if (!frame.isConnected) return;
    const widget = api.PlayerWidget(frame);
    view.widget = widget;
    await timeout(widget.ready, 12000);
    if (!frame.isConnected) return;
    view.message.textContent = 'Press play in the player if playback doesn’t start automatically.';
    await timeout(widget.play(), 12000);
  } catch {
    if (frame.isConnected) view.message.textContent = 'Use the player controls, or open this mix on Mixcloud.';
  } finally {
    if (frame.isConnected) view.media.removeAttribute('aria-busy');
  }
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createMix(mix, index) {
  const card = element('article', 'mix-card');
  card.id = `mix-${mix.id}`;
  const media = element('div', 'mix-media');
  const play = element('button', 'mix-play');
  play.type = 'button';
  play.setAttribute('aria-label', `Listen to ${mix.title}; loads Mixcloud`);
  const image = element('img');
  image.src = /^assets\/[a-zA-Z0-9/_-]+\.(?:svg|png|jpe?g|webp)$/.test(mix.cover) ? mix.cover : 'assets/mix-01.svg';
  image.alt = mix.coverAlt || `${mix.title} cover artwork`;
  image.width = 800;
  image.height = 800;
  image.loading = 'lazy';
  const disc = element('span', 'play-disc');
  disc.setAttribute('aria-hidden', 'true');
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('width', '14'); icon.setAttribute('height', '17'); icon.setAttribute('viewBox', '0 0 14 17');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M1 1 13 8.5 1 16Z'); path.setAttribute('fill', 'currentColor');
  icon.append(path); disc.append(icon);
  const edition = element('span', 'mix-edition', 'ew / selection');
  edition.setAttribute('aria-hidden', 'true');
  play.append(image, edition, disc);
  if (mix.sample) play.append(element('span', 'mix-preview', 'Preview selection'));
  media.append(play);
  const meta = element('div', 'mix-meta');
  meta.append(element('span', 'mix-number', `${mix.id.replace(/-/g, '_')}.mix`));
  const date = element('time');
  date.dateTime = mix.date;
  date.textContent = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${mix.date}T12:00:00Z`));
  meta.append(date);
  const title = element('h3', '', mix.title);
  const tags = element('ul', 'mix-tags');
  tags.setAttribute('aria-label', 'Genres');
  for (const tag of mix.tags || []) tags.append(element('li', '', tag));
  const message = element('p', 'mix-message');
  message.setAttribute('role', 'status');
  card.append(media, meta, title, tags, message);
  if (typeof mix.description === 'string' && mix.description.trim()) {
    card.insertBefore(element('p', 'mix-description', mix.description), tags);
  }
  const url = mixcloudURL(mix.mixcloudUrl);
  if (url) {
    const link = element('a', 'mix-fallback', 'Open on Mixcloud ↗');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer external';
    link.setAttribute('aria-label', `Open ${mix.title} on Mixcloud`);
    card.append(link);
  }
  const view = { mix, card, media, play, message };
  play.addEventListener('click', () => { void playMix(view); });
  views.set(mix.id, view);
  return view;
}

function validMix(mix) {
  if (!mix || typeof mix.title !== 'string' || !mix.title.trim() ||
      typeof mix.id !== 'string' || !/^[a-z0-9-]+$/.test(mix.id) ||
      typeof mix.cover !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(mix.date) ||
      !Array.isArray(mix.tags) || !mix.tags.every(tag => typeof tag === 'string')) return false;
  const date = new Date(`${mix.date}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === mix.date;
}

async function init() {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  if (!list) return;
  const latestButton = document.getElementById('listen-latest');
  latestButton.disabled = true;
  try {
    const response = await fetch('mixes.json', { credentials: 'omit', cache: 'no-cache' });
    if (!response.ok) throw new Error('Mix data unavailable');
    const config = await response.json();
    if (!Array.isArray(config.mixes) || !config.mixes.length || !config.mixes.every(validMix) ||
        new Set(config.mixes.map(mix => mix.id)).size !== config.mixes.length) throw new Error('Mix data invalid');
    const mixes = [...config.mixes].sort((a, b) => b.date.localeCompare(a.date));
    const fragment = document.createDocumentFragment();
    for (const [index, mix] of mixes.entries()) fragment.append(createMix(mix, index).card);
    list.replaceChildren(fragment);
    const latest = views.get(mixes[0].id);
    document.getElementById('hero-mix-title').textContent = mixes[0].title;
    document.getElementById('hero-tags').textContent = mixes[0].tags.join(' / ');
    document.getElementById('hero-preview').hidden = !mixes[0].sample;
    if (!mixes.some(mix => mix.sample)) document.getElementById('mixes-intro').textContent = 'Fresh selections for wherever the night takes you.';
    if (typeof config.station?.bio === 'string') document.getElementById('station-bio').textContent = config.station.bio;
    bindSocialLinks(config.links);
    renderSchedule(config.schedule || {});
    latestButton.disabled = false;
    latestButton.addEventListener('click', () => {
      latest.card.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
      void playMix(latest);
    });
    document.documentElement.dataset.ready = 'true';
  } catch {
    list.replaceChildren(element('p', 'notice', 'The selections are temporarily unavailable. Please try again later, or say hello at misha@elektrowave.net.'));
    document.getElementById('local-slot').textContent = 'See the Berlin reference time';
    latestButton.disabled = false;
    latestButton.addEventListener('click', () => announce('The mixes are temporarily unavailable. Please try again later.'));
    document.documentElement.dataset.ready = 'error';
  }
}

void init();

