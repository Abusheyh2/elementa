// Font names for canvas text (CSS text uses --font-body / --font-hd from styles.css).
// Silkscreen (--font-hd) has capitals only, so never use it for anything where case carries
// meaning: element symbols (Co vs CO), formulas, ions or units (µm vs µM).
export const FONT_BODY = '"IBM Plex Sans", "Inter Symbols", sans-serif';

// Canvas text does not wait for web fonts, so load them before the first screen mounts.
// The sample text pulls in the subscript, superscript and Greek files too.
export function loadFonts(timeoutMs = 1500) {
  if (!document.fonts?.load) return Promise.resolve();
  const sample = 'Aa1₂⁴⁻θΩ→';
  const all = Promise.all([`400 16px ${FONT_BODY}`, `500 16px ${FONT_BODY}`, '16px Silkscreen'].map((f) => document.fonts.load(f, sample)));
  return Promise.race([all, new Promise((r) => setTimeout(r, timeoutMs))]).catch(() => {});
}
