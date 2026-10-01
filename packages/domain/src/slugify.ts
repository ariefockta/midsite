// Modul pure slugify untuk SEO (Requirement 16.5, Property 19).
// Garansi:
//  - Output cocok dengan regex /^[a-z0-9]+(-[a-z0-9]+)*$/
//  - Tidak diawali atau diakhiri tanda hubung
//  - Panjang <= 255
//  - Idempotent: slugify(slugify(s)) === slugify(s)
//
// Untuk input yang seluruhnya non-alfanumerik, mengembalikan string kosong.

const MAX_LEN = 255;

// Huruf yang TIDAK punya dekomposisi kanonik NFKD, jadi harus dipetakan
// eksplisit ke basis ASCII-nya. NFKD tidak akan memecah karakter ini, dan
// beberapa di antaranya berekspansi ke banyak huruf (ß -> ss, æ -> ae).
// Kunci selalu huruf kecil karena dilihat setelah toLowerCase().
const NON_DECOMPOSING_MAP: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  ł: "l",
  đ: "d",
  ð: "d",
  þ: "th",
  ħ: "h",
  ŧ: "t",
  ı: "i",
};

function transliterate(s: string): string {
  let out = "";
  for (const ch of s) {
    const lower = ch.toLowerCase();
    const mapped = NON_DECOMPOSING_MAP[lower];
    if (mapped !== undefined) {
      // Petakan huruf non-dekomposisi lebih dulu; sebagian berekspansi
      // menjadi beberapa huruf ASCII.
      out += mapped;
      continue;
    }
    // NFKD memecah huruf beraksen menjadi basis + tanda gabung (combining
    // mark) U+0300–U+036F, yang lalu dibuang. Ini menangani seluruh rentang
    // Latin-1 Supplement dan Latin Extended-A/B (à é š ž č ć ā ą ę ń ś ż …)
    // dalam satu langkah, tanpa peta yang dipelihara tangan.
    out += lower.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  }
  return out;
}

export function slugify(input: string): string {
  if (typeof input !== "string") return "";
  const ascii = transliterate(input);
  // Replace any non-alphanumeric with hyphen, collapse multiple hyphens,
  // trim leading/trailing hyphens.
  let slug = ascii.replace(/[^a-z0-9]+/g, "-");
  slug = slug.replace(/-+/g, "-");
  slug = slug.replace(/^-+|-+$/g, "");
  if (slug.length > MAX_LEN) slug = slug.slice(0, MAX_LEN).replace(/-+$/g, "");
  return slug;
}
