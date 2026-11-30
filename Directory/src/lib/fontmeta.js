// Reads the name and the foundry (manufacturer / designer) from a font file.
// Supports TrueType/OpenType (.ttf/.otf) and WOFF. WOFF2 is Brotli-compressed
// and can't be decoded in the browser without extra code, so for those the
// name falls back to the file name.

async function inflate(bytes) {
  const ds = new DecompressionStream('deflate');
  const out = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
  return new DataView(out);
}

/** Return a DataView of the 'name' table, or null. */
async function nameTable(buf) {
  const v = new DataView(buf);
  const tag = v.getUint32(0);
  if (tag === 0x00010000 || tag === 0x4f54544f /* OTTO */ || tag === 0x74727565 /* true */) {
    const n = v.getUint16(4);
    for (let i = 0; i < n; i++) {
      const r = 12 + i * 16;
      if (v.getUint32(r) === 0x6e616d65 /* name */) return new DataView(buf, v.getUint32(r + 8), v.getUint32(r + 12));
    }
  } else if (tag === 0x774f4646 /* wOFF */) {
    const n = v.getUint16(12);
    for (let i = 0; i < n; i++) {
      const r = 44 + i * 20;
      if (v.getUint32(r) === 0x6e616d65) {
        const off = v.getUint32(r + 4), comp = v.getUint32(r + 8), orig = v.getUint32(r + 12);
        const bytes = new Uint8Array(buf, off, comp);
        return comp < orig ? inflate(bytes) : new DataView(buf, off, comp);
      }
    }
  }
  return null;
}

function readNames(t) {
  const count = t.getUint16(2), strOff = t.getUint16(4);
  const best = {};
  for (let i = 0; i < count; i++) {
    const r = 6 + i * 12;
    const platform = t.getUint16(r), lang = t.getUint16(r + 4), id = t.getUint16(r + 6);
    const len = t.getUint16(r + 8), off = strOff + t.getUint16(r + 10);
    let s = '';
    if (platform === 3 || platform === 0) { for (let j = 0; j < len; j += 2) s += String.fromCharCode(t.getUint16(off + j)); }
    else if (platform === 1) { for (let j = 0; j < len; j++) s += String.fromCharCode(t.getUint8(off + j)); }
    else continue;
    const score = (platform === 3 ? 2 : 1) + (lang === 0x409 || lang === 0 ? 1 : 0);
    if (s.trim() && (!best[id] || best[id].score < score)) best[id] = { s: s.trim(), score };
  }
  return Object.fromEntries(Object.entries(best).map(([k, x]) => [k, x.s]));
}

/** { name, foundry } — foundry is null when the file doesn't say. */
export async function fontMeta(buf, fileName = '') {
  const fallback = fileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() || 'Custom font';
  try {
    const t = await nameTable(buf);
    if (!t) return { name: fallback, foundry: null };
    const n = readNames(t);
    const family = n[16] || n[1];
    const style = n[17] || n[2];
    const name = n[4] || [family, style && !/^regular$/i.test(style) ? style : ''].filter(Boolean).join(' ') || fallback;
    return { name, foundry: n[8] || n[9] || null };
  } catch {
    return { name: fallback, foundry: null };
  }
}

export const DEFAULT_FONT = { name: 'ABC Areal Medium', foundry: 'Dinamo Typefaces GmbH' };
