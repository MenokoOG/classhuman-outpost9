/**
 * The hero illustration for each track, ported from the course artifact.
 * Returns the inner markup of a 1200 by 300 SVG. Every value is a constant
 * or a number computed here, so the markup holds no outside input.
 */
const A = "var(--f1)";
const B = "var(--f2)";
const C = "var(--f3)";

const alternate = (index: number): string => (index % 2 ? C : B);

function robots(): string {
  return [700, 850, 1000]
    .map((x, i) => {
      const top = 120 + i * 8;
      return (
        `<g><rect x="${x}" y="${top}" width="80" height="80" rx="16" fill="${alternate(i)}"/>` +
        `<circle cx="${x + 26}" cy="${top + 35}" r="9" fill="${A}"/><circle cx="${x + 54}" cy="${top + 35}" r="9" fill="${A}"/>` +
        `<path d="M${x + 40} ${top}v-26M${x + 14} ${top + 80}v26M${x + 66} ${top + 80}v26" stroke="${B}" stroke-width="8"/></g>`
      );
    })
    .join("");
}

function chart(): string {
  const bars = [60, 110, 85, 150, 125, 180]
    .map((h, i) => `<rect x="${660 + i * 70}" y="${240 - h}" width="48" height="${h}" rx="6" fill="${alternate(i)}"/>`)
    .join("");
  return `${bars}<path d="M684 160l70-50 70 25 70-65 70 25 70-65" stroke="${C}" stroke-width="7" fill="none"/>`;
}

function network(): string {
  const nodes: [number, number][] = [[700, 70], [700, 130], [700, 190], [850, 50], [850, 110], [850, 170], [850, 220], [1000, 100], [1000, 170]];
  const input = nodes.slice(0, 3);
  const hidden = nodes.slice(3, 7);
  const output = nodes.slice(7);
  const links = [...input.flatMap((a) => hidden.map((b) => [a, b])), ...hidden.flatMap((a) => output.map((b) => [a, b]))]
    .map(([a, b]) => `<path d="M${a}L${b}" stroke="${B}" stroke-width="3"/>`)
    .join("");
  return links + nodes.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="17" fill="${alternate(i)}"/>`).join("");
}

function towers(): string {
  const spots: [number, number][] = [[650, 90], [740, 140], [830, 60], [930, 120], [1030, 80]];
  return spots
    .map(([x, y], i) => {
      const windows = [0, 1, 2, 3].map((n) => `<rect x="${x + 12}" y="${y + 16 + n * 30}" width="42" height="12" fill="${A}"/>`).join("");
      return `<rect x="${x}" y="${y}" width="66" height="200" fill="${alternate(i)}"/>${windows}`;
    })
    .join("");
}

function swarm(): string {
  const drones: [number, number][] = [[680, 70], [800, 120], [900, 50], [1010, 110], [1100, 60]];
  const bodies = drones
    .map(([x, y]) => `<path d="M${x - 34} ${y}h68M${x - 34} ${y - 9}v18M${x + 34} ${y - 9}v18" stroke="${B}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="15" fill="${C}"/>`)
    .join("");
  return `${bodies}<path d="M680 70L800 120L900 50L1010 110L1100 60" stroke="${C}" stroke-width="3" stroke-dasharray="6 8" fill="none"/>`;
}

const PROPS: Readonly<Record<string, () => string>> = {
  pcep: () =>
    `<path d="M860 190l30-90h40l30 90zM880 190l-30 40M940 190l30 40" fill="${B}" stroke="${B}" stroke-width="8"/>` +
    `<circle cx="910" cy="140" r="14" fill="${C}"/><path d="M890 100q20-50 40 0z" fill="${C}"/>`,
  pcap: () =>
    `<path d="M640 230a90 90 0 0 1 180 0zM840 230a130 130 0 0 1 260 0z" fill="${B}"/>` +
    `<path d="M730 140v90M970 100v130M880 150h180" stroke="${C}" stroke-width="7" fill="none"/>` +
    `<path d="M590 230V70h120M650 70v40" stroke="${C}" stroke-width="9" fill="none"/>`,
  pcat: () =>
    `<path d="M900 230l-50-110h100z" fill="${B}"/><path d="M830 60a75 75 0 0 0 130 70z" fill="${C}"/>` +
    `<g fill="none" stroke="${B}" stroke-width="7"><path d="M960 40a60 60 0 0 1 40 60M975 10a95 95 0 0 1 60 90"/></g>` +
    `<path d="M640 170l25 28 50-62" stroke="${C}" stroke-width="16" fill="none"/>`,
  pcea: robots,
  pcad: chart,
  pcei: network,
  pcpp1: towers,
  pcpp2: swarm,
  cap: () =>
    `<circle cx="900" cy="120" r="86" fill="${B}"/><circle cx="900" cy="120" r="50" fill="${C}"/><circle cx="900" cy="120" r="20" fill="${B}"/>` +
    `<path d="M780 120h-70M1020 120h70M900 10v-10M820 40l-34-30M980 40l34-30" stroke="${B}" stroke-width="9"/>`,
};

/**
 * @param trackId a module ID
 * @param variant shifts the sun and the ground line, so lessons in a track differ
 * @throws RangeError for a track with no illustration
 */
export function sceneMarkup(trackId: string, variant: number): string {
  const prop = PROPS[trackId];
  if (!prop) throw new RangeError(`No scene for track "${trackId}"`);
  const i = Math.max(0, Math.floor(variant));
  return (
    `<circle cx="${430 + i * 40}" cy="${90 + (i % 3) * 22}" r="${Math.max(12, 44 - i * 2)}" fill="${C}"/>` +
    prop() +
    `<path d="M0 ${232 - i * 3}Q170 ${170 + i * 6} 380 226T760 222T1200 ${206 + i * 4}V300H0z" fill="color-mix(in srgb,var(--f1) 62%,var(--i1))"/>` +
    `<path d="M0 268Q260 226 560 262T1200 250V300H0z" fill="var(--bg)"/>`
  );
}

export const SCENE_TRACKS: readonly string[] = Object.keys(PROPS);
