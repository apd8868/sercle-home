// Creator Center (SERCLE-MY-ACCOUNT-006/008). Pure module: area registry, gating, work-reference vocabulary, read client.
//
// Creator Center only DISPLAYS and AGGREGATES:
//   - works are owned by their platform (Narrative, Studio, Loop, Cinema, Audio, future reading platforms). Each platform
//     answers work references (sercle.work-reference.v1, MY-ACCOUNT-008 WORK-REFERENCE-CONTRACT.md); Creator Center never
//     stores, edits or copies works, and an identity never gives access to a work;
//   - selling, earnings, licensing income, royalties, ledger and payouts are Sercle Commerce only (Seller Center is reused);
//   - an identity only decides which areas are SUGGESTED. Whether an area shows real data depends on the authority that
//     holds it (a platform, or Commerce). No identity ever unlocks data, rights or money.
// Two separate facts per work, both as the PLATFORM records them: `created` (the person made or co-made it) and `relationship`
// (their rights: owner, co-owner, publisher, licensee, or credited = no rights). A platform that keeps no such record says so
// (created null, relationship not-recorded; Loop, MY-ACCOUNT-011) and it is shown as not recorded, never as ownership. Bought works are NOT here: they are in My Library
// (Commerce). A work reference never has a "purchased" relationship, and buying something never gives rights to it.

export const WORK_TYPES = Object.freeze({
  novel: 'Novel', 'short-story': 'Short story', series: 'Series', ebook: 'E-book', audiobook: 'Audiobook', article: 'Article', script: 'Script',
  film: 'Film', 'short-film': 'Short film', episode: 'Episode', video: 'Video', 'music-track': 'Music track', album: 'Album', podcast: 'Podcast',
  artwork: 'Artwork', design: 'Design', model: '3D model', world: 'World', app: 'App', other: 'Work'
});
// The person's ACTUAL rights relationship to the work, as the platform records it (never inferred from an identity).
export const RELATIONSHIPS = Object.freeze({
  owner: 'Owner (rights holder)', 'co-owner': 'Co-owner', publisher: 'Publisher (licensed to publish)',
  licensee: 'Licensee (licensed to use or adapt)', credited: 'No rights (credited only)', 'not-recorded': 'Not recorded'
});
export const WORK_STATUS = Object.freeze({ draft: 'Draft', 'in-production': 'In production', published: 'Published', released: 'Released', archived: 'Archived' });
// Platform ids = Commerce PLATFORM_IDS (Sercle Commerce identity.mjs). `studio` and `reading` are added when each platform exists (D9).
export const PLATFORMS = Object.freeze({
  narrative: 'Narrative (Story)', stage: 'Stage (Studio)', cinema: 'Cinema (Studio · Flow)', loop: 'Loop', audio: 'Audio', cast: 'Cast',
  lens: 'Lens', render: 'Render', forge: 'Forge', aeon: 'Aeon', atmos: 'Atmos', studio: 'Studio', reading: 'Reading'
});
/** "Yes" / "No" / "Not recorded": did the person make it, as the platform records it. */
export const madeLabel = (w) => (w.created === true ? 'Yes' : w.created === false ? 'No' : 'Not recorded');
export const PLATFORM_STATES = Object.freeze({ connected: 'Connected', not_connected: 'Not connected', unavailable: 'Unavailable right now' });

const WRITTEN = ['novel', 'short-story', 'series', 'ebook', 'audiobook', 'article', 'script'];
const PRODUCED = ['film', 'short-film', 'episode'];
const CONTENT = ['video', 'music-track', 'album', 'podcast'];

// source: identity → Account profile extension · works → platform work references · seller → Commerce /v1/me/seller
//         none → no Sercle authority holds this data yet: always "Not connected", never estimated · link → reuse an existing area
// for: the identities that make an area SUGGESTED ('*' = any identity). sellerShows: also suggested when Commerce has a seller record.
export const CREATOR_AREAS = Object.freeze([
  { id: 'profile', title: 'Professional Profile', source: 'identity', for: '*', summary: 'Your professional identities and how others see them.' },
  { id: 'works', title: 'My Works', source: 'works', for: '*', summary: 'Works you made, uploaded or hold rights to, on every Sercle platform.' },
  { id: 'portfolio', title: 'Portfolio', source: 'works', for: ['artist', 'designer', 'content-creator', 'musician', 'developer'], filter: (w) => w.visibility === 'public' && w.publicDisplay === true, summary: 'Your public works that the platform lets you show, as a showcase.' },
  { id: 'publications', title: 'Publications', source: 'works', for: ['author', 'screenwriter', 'publisher'], filter: (w) => WRITTEN.includes(w.workType), summary: 'Books, stories, series and scripts.' },
  { id: 'productions', title: 'Productions', source: 'works', for: ['director', 'producer', 'screenwriter'], filter: (w) => PRODUCED.includes(w.workType), summary: 'Films, episodes and short films.' },
  { id: 'content', title: 'Content', source: 'works', for: ['content-creator', 'musician', 'artist'], filter: (w) => CONTENT.includes(w.workType), summary: 'Videos, music and other published content.' },
  { id: 'rights', title: 'Copyright & Licensing', source: 'works', for: '*', summary: 'Your rights relationship to each work. Licence sales go through Sercle Commerce.' },
  { id: 'collaborations', title: 'Collaborations', source: 'works', for: '*', filter: (w) => (w.contributors || []).filter((c) => !c.self).length > 0 || w.relationship === 'co-owner', summary: 'Works you made with other people.' },
  { id: 'audience', title: 'Audience', source: 'none', for: '*', summary: 'Followers, readers and viewers across Sercle.' },
  { id: 'performance', title: 'Performance', source: 'none', for: '*', summary: 'Views, reads and plays of your works.' },
  { id: 'earnings', title: 'Earnings', source: 'seller', for: ['seller', 'author', 'publisher', 'musician', 'artist', 'designer', 'developer'], sellerShows: true, summary: 'What you earned from sales on Sercle, from Sercle Commerce.' },
  { id: 'royalties', title: 'Royalties', source: 'none', for: ['author', 'screenwriter', 'publisher', 'musician', 'producer'], summary: 'Royalties and revenue shares on works you hold rights to.' },
  { id: 'seller', title: 'Seller Center', source: 'link', link: 'seller', for: ['seller'], sellerShows: true, summary: 'Your seller account in Sercle Commerce.' },
  { id: 'payouts', title: 'Payouts', source: 'seller', for: ['seller'], sellerShows: true, summary: 'Money paid out to you, from Sercle Commerce.' }
]);
const AREA = new Map(CREATOR_AREAS.map((a) => [a.id, a]));
export const creatorArea = (id) => AREA.get(id) || null;

/** Show the creator start? Everyone with a Sercle Account can open Creator Center (Owner D4); the start is for people with nothing in it yet. */
export const creatorStart = ({ types, hasWorks, sellerStatus }) => !types.size && !hasWorks && (!sellerStatus || sellerStatus === 'none');

/** Is the area suggested to this person? Only presentation: every area stays reachable by its link. */
export function suggested(area, { types, sellerStatus, hasWorks }) {
  if (area.id === 'works' && hasWorks) return true;   // works show for everyone who has them, identity or not
  if (area.sellerShows && sellerStatus && sellerStatus !== 'none') return true;
  if (!types.size) return false;
  return area.for === '*' || area.for.some((t) => types.has(t));
}

/**
 * The honest state of an area's DATA (not of the person's identity):
 *   connected | not-connected | needs-seller (Commerce says no active seller account) | not-available (no session)
 */
export function areaState(area, { identityAvailable, works, seller }) {
  if (area.source === 'identity') return identityAvailable ? 'connected' : 'not-available';
  if (area.source === 'none') return 'not-connected';
  if (area.source === 'works') {
    if (works && works.status === 'ERROR') return 'unavailable';
    const states = works && works.status === 'OK' ? (works.data.platforms || []).map((p) => p.state) : [];
    return states.includes('connected') ? 'connected' : states.includes('unavailable') ? 'unavailable' : 'not-connected';
  }
  if (area.source === 'seller' || area.source === 'link') {
    if (!seller || seller.status !== 'OK') return 'not-available';
    return seller.data.status === 'active' ? 'connected' : 'needs-seller';
  }
  return 'not-connected';
}
export const STATE_LABELS = Object.freeze({ connected: 'Connected', 'not-connected': 'Not connected', 'needs-seller': 'No active seller account', 'not-available': 'Not available yet', unavailable: 'Unavailable right now' });

/**
 * Work references read client. Production: window.SERCLE_CREATOR is null → { status: 'NOT_AVAILABLE' } (nothing is shown as a work).
 * Envelope as Commerce: { status: 'OK', data: { platforms: [{ platformId, state }], works: [WorkReference] }, nextCursor }.
 */
export function createWorks(cfg) {
  const base = cfg && typeof cfg.baseUrl === 'string' && /^https:\/\/[a-z0-9.-]+$/i.test(cfg.baseUrl) ? cfg.baseUrl : null;
  const local = cfg && cfg.localSynthetic === true && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const root = base || (local ? cfg.localBaseUrl : null);
  return {
    connected: !!root, synthetic: !base && !!local,
    async read() {
      if (!root) return { status: 'NOT_AVAILABLE' };
      try {
        const r = await fetch(new URL('/v1/me/works', root), { credentials: 'include', redirect: 'error', headers: { accept: 'application/json' } });
        if (r.status === 404 || r.status === 501) return { status: 'NOT_AVAILABLE' };
        const b = await r.json();
        if (b && b.status === 'OK' && b.data && Array.isArray(b.data.works) && Array.isArray(b.data.platforms)) {
          // defence in depth: a purchase is never a work reference; anything without a known relationship is dropped
          b.data.works = b.data.works.filter((w) => w && RELATIONSHIPS[w.relationship])
            .map((w) => ({ ...w, created: typeof w.created === 'boolean' ? w.created : null, restricted: w.restricted === true,
              // a work that is not plainly public is treated as private everywhere
              visibility: w.visibility === 'public' && w.restricted !== true ? 'public' : 'private', publicDisplay: w.publicDisplay === true && w.visibility === 'public' && w.restricted !== true,
              contributors: Array.isArray(w.contributors) ? w.contributors : [],
              manageUrl: typeof w.manageUrl === 'string' && /^https:\/\/[a-z0-9.-]+(\/|$)/i.test(w.manageUrl) ? w.manageUrl : null }));
          return b;
        }
        return b && b.status === 'NOT_AVAILABLE' ? b : { status: 'ERROR', code: 'WORKS_UNAVAILABLE' };
      } catch { return { status: 'ERROR', code: 'WORKS_UNAVAILABLE' }; }
    }
  };
}
