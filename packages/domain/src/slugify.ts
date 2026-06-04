// Modul pure slugify untuk SEO (Requirement 16.5, Property 19).
// Garansi:
//  - Output cocok dengan regex /^[a-z0-9]+(-[a-z0-9]+)*$/
//  - Tidak diawali atau diakhiri tanda hubung
//  - Panjang <= 255
//  - Idempotent: slugify(slugify(s)) === slugify(s)
//
// Untuk input yang seluruhnya non-alfanumerik, mengembalikan string kosong.

const MAX_LEN = 255;

const ACCENTED_MAP: Record<string, string> = {
  // Sederhana: huruf beraksen umum dipetakan ke ASCII. Bisa diperluas saat
  // dibutuhkan (mis. transliterasi penuh memakai unorm).
  à: "a", á: "a", â: "a", ã: "a", ä: "a", å: "a",
  è: "e", é: "e", ê: "e", ë: "e",
  ì: "i", í: "i", î: "i", ï: "i",
  ò: "o", ó: "o", ô: "o", õ: "o", ö: "o",
  ù: "u", ú: "u", û: "u", ü: "u",
  ý: "y", ÿ: "y",
  ñ: "n",
  ç: "c",
  ß: "ss",
};

function transliterate(s: string): string {
  let out = "";
  for (const ch of s) {
    const lower = ch.toLowerCase();
    out += ACCENTED_MAP[lower] ?? lower;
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
