// Phase 1 : Inspecte les fichiers internes des 8 items Archive.org + cherche les 13 jeux manquants sur tout archive.org
// Usage: node tools/search-ia-games.mjs
const KNOWN = [
  { slug: 'photoshoot', iaId: 'monster-high_teen-scream-freaky-fab-photo-shoot' },
  { slug: 'monster-freakout', iaId: 'monster-high-monster-freakout' },
  { slug: 'casketball-queen', iaId: 'monster-high-casketball-queen' },
  { slug: 'ghoul-juice', iaId: 'monster-high-ghoul-juice' },
  { slug: 'drivers-dread', iaId: 'draculauras-sweet-1600-drive' },
  { slug: 'catacombs', iaId: 'monster-high-creeptastic-catacomb-adventures' },
  { slug: 'sweet-1600', iaId: 'sweet-1600' },
  { slug: 'scavenger-hunt', iaId: 'monster_high-draculauras-sweet-1600-scavenger-hunt' },
];

const MISSING_QUERIES = [
  { slug: 'skulltastic-survival', q: '"Skulltastic Survival"' },
  { slug: 'food-fright', q: '"Food Fright" "Monster High"' },
  { slug: 'fear-a-mid', q: '"Fear-A-Mid" OR "Fear A Mid"' },
  { slug: 'scary-sun', q: '"Scary Sun" "Monster High"' },
  { slug: 'freaky-footwork', q: '"Freaky Footwork" "Monster High"' },
  { slug: 'monster-mail', q: '"Monster Mail" "Monster High"' },
  { slug: 'cram-fest', q: '"Cram Fest" "Monster High"' },
  { slug: 'pom-pom-panic', q: '"Pom-Pom Panic" OR "Pom Pom Panic"' },
  { slug: 'dawn-of-dance-game', q: '"Dawn of the Dance" "Monster High"' },
  { slug: 'froggie-dash', q: '"Froggie Dash" "Monster High"' },
  { slug: 'student-id', q: '"Student ID" "Monster High"' },
  { slug: 'registration-quiz', q: '"Registration Quiz" "Monster High"' },
  { slug: 'locker-decorator', q: '"Locker Decorator" OR "Decorate Your Locker" "Monster High"' },
  { slug: 'bookmark-maker', q: '"Bookmark Maker" "Monster High"' },
  { slug: 'coffin-cam', q: '"Coffin Cam" "Monster High"' },
  { slug: 'trick-or-trance', q: '"Trick or Trance" "Monster High"' },
];

async function main() {
  console.log('=== 1) Structure des 8 items déjà connus ===');
  for (const g of KNOWN) {
    const res = await fetch(`https://archive.org/metadata/${g.iaId}`, { signal: AbortSignal.timeout(15000) });
    const meta = await res.json();
    const assets = (meta.files || []).filter((f) =>
      /\.(swf|xml|mp3|jpg|jpeg|png|gif|json|flv|txt|html)$/i.test(f.name) &&
      !/_files\.xml$|_meta\.xml$|_meta\.sqlite$|__ia_thumb\.jpg$/i.test(f.name)
    );
    const swfs = assets.filter((f) => /\.swf$/i.test(f.name)).map((f) => `${f.name} (${Math.round(f.size / 1024)}K)`);
    console.log(`- ${g.slug}: ${assets.length} assets | SWFs: ${swfs.slice(0, 6).join(', ')}${swfs.length > 6 ? ` (+${swfs.length - 6})` : ''}`);
  }

  console.log('\n=== 2) Recherche des 16 jeux officiels restants sur tout Archive.org ===');
  for (const m of MISSING_QUERIES) {
    const url = `https://archive.org/advancedsearch.php?q=(${encodeURIComponent(m.q)})+AND+mediatype:software&fl[]=identifier&fl[]=title&rows=5&output=json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const data = await res.json();
    const docs = data.response?.docs || [];
    if (docs.length > 0) {
      console.log(`  [HIT]  ${m.slug}: ${docs.map((d) => `${d.identifier} ("${d.title}")`).join(' | ')}`);
    } else {
      console.log(`  [MISS] ${m.slug}`);
    }
  }
}

main();
