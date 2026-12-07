export type UnicodeStyleKey = 'bold' | 'italic' | 'strike' | 'mono';

export interface UnicodeStyleFlags {
  bold: boolean;
  italic: boolean;
  strike: boolean;
  mono: boolean;
}

const STRIKE_CHAR = '\u0336';

// Unicode Mathematical Sans-Serif Bold / Italic / Bold-Italic / Monospace codepoint bases
const UPPER_BOLD = 0x1d5d4; // 𝗔-𝗭
const LOWER_BOLD = 0x1d5ee; // 𝗮-𝘇
const DIGIT_BOLD = 0x1d7ec; // 𝟬-𝟵

const UPPER_ITALIC = 0x1d608; // 𝘈-𝘡
const LOWER_ITALIC = 0x1d622; // 𝘢-𝘻

const UPPER_BOLD_ITALIC = 0x1d63c; // 𝘼-𝙕
const LOWER_BOLD_ITALIC = 0x1d656; // 𝙖-𝙯

const UPPER_MONO = 0x1d670; // 𝙰-𝚉
const LOWER_MONO = 0x1d68a; // 𝚊-𝚣
const DIGIT_MONO = 0x1d7f6; // 𝟶-𝟿

interface DecodedGrapheme {
  base: string; // plain ASCII char or original unicode char
  bold: boolean;
  italic: boolean;
  strike: boolean;
  mono: boolean;
  isStylableAlnum: boolean;
}

function decodeCharToBase(ch: string): Omit<DecodedGrapheme, 'strike'> {
  const cp = ch.codePointAt(0);
  if (cp === undefined) {
    return { base: ch, bold: false, italic: false, mono: false, isStylableAlnum: false };
  }

  // Plain ASCII A-Z, a-z, 0-9
  if ((cp >= 65 && cp <= 90) || (cp >= 97 && cp <= 122) || (cp >= 48 && cp <= 57)) {
    return { base: ch, bold: false, italic: false, mono: false, isStylableAlnum: true };
  }

  // Sans-Serif Bold
  if (cp >= UPPER_BOLD && cp < UPPER_BOLD + 26) {
    return { base: String.fromCharCode(65 + (cp - UPPER_BOLD)), bold: true, italic: false, mono: false, isStylableAlnum: true };
  }
  if (cp >= LOWER_BOLD && cp < LOWER_BOLD + 26) {
    return { base: String.fromCharCode(97 + (cp - LOWER_BOLD)), bold: true, italic: false, mono: false, isStylableAlnum: true };
  }
  if (cp >= DIGIT_BOLD && cp < DIGIT_BOLD + 10) {
    return { base: String.fromCharCode(48 + (cp - DIGIT_BOLD)), bold: true, italic: false, mono: false, isStylableAlnum: true };
  }

  // Sans-Serif Italic
  if (cp >= UPPER_ITALIC && cp < UPPER_ITALIC + 26) {
    return { base: String.fromCharCode(65 + (cp - UPPER_ITALIC)), bold: false, italic: true, mono: false, isStylableAlnum: true };
  }
  if (cp >= LOWER_ITALIC && cp < LOWER_ITALIC + 26) {
    return { base: String.fromCharCode(97 + (cp - LOWER_ITALIC)), bold: false, italic: true, mono: false, isStylableAlnum: true };
  }

  // Sans-Serif Bold Italic
  if (cp >= UPPER_BOLD_ITALIC && cp < UPPER_BOLD_ITALIC + 26) {
    return { base: String.fromCharCode(65 + (cp - UPPER_BOLD_ITALIC)), bold: true, italic: true, mono: false, isStylableAlnum: true };
  }
  if (cp >= LOWER_BOLD_ITALIC && cp < LOWER_BOLD_ITALIC + 26) {
    return { base: String.fromCharCode(97 + (cp - LOWER_BOLD_ITALIC)), bold: true, italic: true, mono: false, isStylableAlnum: true };
  }

  // Monospace
  if (cp >= UPPER_MONO && cp < UPPER_MONO + 26) {
    return { base: String.fromCharCode(65 + (cp - UPPER_MONO)), bold: false, italic: false, mono: true, isStylableAlnum: true };
  }
  if (cp >= LOWER_MONO && cp < LOWER_MONO + 26) {
    return { base: String.fromCharCode(97 + (cp - LOWER_MONO)), bold: false, italic: false, mono: true, isStylableAlnum: true };
  }
  if (cp >= DIGIT_MONO && cp < DIGIT_MONO + 10) {
    return { base: String.fromCharCode(48 + (cp - DIGIT_MONO)), bold: false, italic: false, mono: true, isStylableAlnum: true };
  }

  return { base: ch, bold: false, italic: false, mono: false, isStylableAlnum: false };
}

function splitGraphemes(text: string): DecodedGrapheme[] {
  const codePoints = Array.from(text || '');
  const out: DecodedGrapheme[] = [];
  for (let i = 0; i < codePoints.length; i++) {
    const ch = codePoints[i];
    if (ch === STRIKE_CHAR) {
      if (out.length > 0) {
        out[out.length - 1].strike = true;
      }
      continue;
    }
    const decoded = decodeCharToBase(ch);
    out.push({ ...decoded, strike: false });
  }
  return out;
}

function encodeGrapheme(g: DecodedGrapheme): string {
  let outChar = g.base;
  const cp = g.base.codePointAt(0);

  if (cp !== undefined && g.isStylableAlnum) {
    const isUpper = cp >= 65 && cp <= 90;
    const isLower = cp >= 97 && cp <= 122;
    const isDigit = cp >= 48 && cp <= 57;

    if (g.mono) {
      if (isUpper) outChar = String.fromCodePoint(UPPER_MONO + (cp - 65));
      else if (isLower) outChar = String.fromCodePoint(LOWER_MONO + (cp - 97));
      else if (isDigit) outChar = String.fromCodePoint(DIGIT_MONO + (cp - 48));
    } else if (g.bold && g.italic) {
      if (isUpper) outChar = String.fromCodePoint(UPPER_BOLD_ITALIC + (cp - 65));
      else if (isLower) outChar = String.fromCodePoint(LOWER_BOLD_ITALIC + (cp - 97));
      else if (isDigit) outChar = String.fromCodePoint(DIGIT_BOLD + (cp - 48));
    } else if (g.bold) {
      if (isUpper) outChar = String.fromCodePoint(UPPER_BOLD + (cp - 65));
      else if (isLower) outChar = String.fromCodePoint(LOWER_BOLD + (cp - 97));
      else if (isDigit) outChar = String.fromCodePoint(DIGIT_BOLD + (cp - 48));
    } else if (g.italic) {
      if (isUpper) outChar = String.fromCodePoint(UPPER_ITALIC + (cp - 65));
      else if (isLower) outChar = String.fromCodePoint(LOWER_ITALIC + (cp - 97));
    }
  }

  if (g.strike && !/\s/.test(g.base) && g.base !== '{' && g.base !== '}') {
    return `${outChar}${STRIKE_CHAR}`;
  }
  return outChar;
}

/**
 * Strips all Unicode mathematical styles & combining strikethrough back to plain text.
 */
export function stripUnicodeStyle(text: string): string {
  if (!text) return '';
  return splitGraphemes(text)
    .map((g) => g.base)
    .join('');
}

/**
 * Detects whether a token/text segment has Unicode bold/italic/strike/mono styling.
 */
export function detectUnicodeStyleFlags(text: string): UnicodeStyleFlags {
  const graphemes = splitGraphemes(text || '');
  const alnum = graphemes.filter((g) => g.isStylableAlnum);
  const nonSpace = graphemes.filter((g) => !/\s/.test(g.base) && g.base !== '{' && g.base !== '}');

  return {
    bold: alnum.length > 0 && alnum.every((g) => g.bold),
    italic: alnum.length > 0 && alnum.every((g) => g.italic),
    mono: alnum.length > 0 && alnum.every((g) => g.mono),
    strike: nonSpace.length > 0 && nonSpace.every((g) => g.strike),
  };
}

/**
 * Applies explicit Unicode style flags to a text string (used when rendering resolved
 * dynamic variables like {{𝗽𝗿𝗼𝗳𝗶𝗹𝗲𝗻𝗮𝗺𝗲}} -> 𝗩𝗶𝗷𝗮𝘆 𝗣𝗮𝘁𝗲𝗹).
 */
export function applyUnicodeStyleFlags(text: string, flags: Partial<UnicodeStyleFlags>): string {
  if (!text) return '';
  if (!flags.bold && !flags.italic && !flags.strike && !flags.mono) return text;
  const graphemes = splitGraphemes(text);
  return graphemes
    .map((g) => {
      const next: DecodedGrapheme = {
        ...g,
        bold: flags.mono ? false : Boolean(flags.bold ?? g.bold),
        italic: flags.mono ? false : Boolean(flags.italic ?? g.italic),
        mono: Boolean(flags.mono ?? g.mono),
        strike: Boolean(flags.strike ?? g.strike),
      };
      return encodeGrapheme(next);
    })
    .join('');
}

/**
 * Toggles a Unicode style (bold/italic/strike/mono) directly on the selected text
 * (or the entire non-empty value when wrapWholeIfCollapsed is true) WITHOUT adding any
 * raw *, _, ~, or ``` symbols!
 *
 * Works seamlessly on both plain text ("VIJAY" <-> "𝗩𝗜𝗝𝗔𝗬") and dynamic tokens
 * ("{{profilename}}" <-> "{{𝗽𝗿𝗼𝗳𝗶𝗹𝗲𝗻𝗮𝗺𝗲}}").
 */
export function toggleUnicodeStyleOnSelection(
  value: string,
  start: number,
  end: number,
  styleKey: UnicodeStyleKey,
  options?: { wrapWholeIfCollapsed?: boolean }
): { nextValue: string; selStart: number; selEnd: number } {
  const cur = value || '';

  let rangeStart = start;
  let rangeEnd = end;

  if (rangeStart === rangeEnd) {
    if (options?.wrapWholeIfCollapsed && cur.trim().length > 0) {
      const lead = cur.match(/^\s*/)?.[0].length || 0;
      const trail = cur.match(/\s*$/)?.[0].length || 0;
      rangeStart = lead;
      rangeEnd = Math.max(lead, cur.length - trail);
    } else {
      return { nextValue: cur, selStart: start, selEnd: end };
    }
  }

  // First, gracefully clean any legacy * / _ / ~ / ``` wrapping around the selected slice
  const rawSlice = cur.slice(rangeStart, rangeEnd);
  const cleanedSlice = convertMarkdownToUnicodeStyles(rawSlice);
  const graphemes = splitGraphemes(cleanedSlice);

  const targets =
    styleKey === 'strike'
      ? graphemes.filter((g) => !/\s/.test(g.base) && g.base !== '{' && g.base !== '}')
      : graphemes.filter((g) => g.isStylableAlnum);

  const alreadyActive = targets.length > 0 && targets.every((g) => g[styleKey]);
  const enable = !alreadyActive;

  const styledSlice = graphemes
    .map((g) => {
      const next: DecodedGrapheme = { ...g };
      if (styleKey === 'bold') {
        next.bold = enable;
        if (enable) next.mono = false;
      } else if (styleKey === 'italic') {
        next.italic = enable;
        if (enable) next.mono = false;
      } else if (styleKey === 'mono') {
        next.mono = enable;
        if (enable) {
          next.bold = false;
          next.italic = false;
        }
      } else if (styleKey === 'strike') {
        next.strike = enable;
      }
      return encodeGrapheme(next);
    })
    .join('');

  const nextValue = `${cur.slice(0, rangeStart)}${styledSlice}${cur.slice(rangeEnd)}`;
  return {
    nextValue,
    selStart: rangeStart,
    selEnd: rangeStart + styledSlice.length,
  };
}

const isWordChar = (ch: string | undefined): boolean => {
  if (!ch) return false;
  return /[\p{L}\p{N}]/u.test(ch);
};

/**
 * Converts legacy WhatsApp markdown (*bold*, _italic_, ~strike~, ```mono```, `code`)
 * into real Unicode styled text and strips the markdown symbols.
 * Essential for Meta WhatsApp Template parameters ({{1}}, {{2}}), because WhatsApp
 * does NOT parse markdown inside template parameters and renders raw * literally.
 */
export function convertMarkdownToUnicodeStyles(input: string): string {
  if (!input) return '';
  if (!/[*_~`]/.test(input)) return input;

  const transform = (text: string, inherited: UnicodeStyleFlags, depth: number): string => {
    if (!text || depth > 4) return applyUnicodeStyleFlags(text, inherited);

    let out = '';
    let i = 0;

    while (i < text.length) {
      // Keep {{token}} intact (while inheriting any surrounding style!)
      if (text[i] === '{' && text[i + 1] === '{') {
        const closeVar = text.indexOf('}}', i + 2);
        if (closeVar !== -1) {
          const innerTok = text.slice(i + 2, closeVar);
          out += `{{${applyUnicodeStyleFlags(innerTok, inherited)}}}`;
          i = closeVar + 2;
          continue;
        }
      }

      // ```mono```
      if (text.startsWith('```', i)) {
        const closeIdx = text.indexOf('```', i + 3);
        if (closeIdx !== -1 && closeIdx > i + 3) {
          const inner = text.slice(i + 3, closeIdx);
          out += applyUnicodeStyleFlags(inner, { ...inherited, mono: true, bold: false, italic: false });
          i = closeIdx + 3;
          continue;
        }
      }

      // `inline code`
      if (text[i] === '`') {
        const closeIdx = text.indexOf('`', i + 1);
        if (closeIdx !== -1 && closeIdx > i + 1 && !text.slice(i + 1, closeIdx).includes('\n')) {
          const inner = text.slice(i + 1, closeIdx);
          out += applyUnicodeStyleFlags(inner, { ...inherited, mono: true, bold: false, italic: false });
          i = closeIdx + 1;
          continue;
        }
      }

      const ch = text[i];
      if (ch === '*' || ch === '_' || ch === '~') {
        const prevChar = i > 0 ? text[i - 1] : undefined;
        const nextChar = text[i + 1];
        const validOpen = ch === '_' ? !isWordChar(prevChar) && prevChar !== '_' : true;

        if (validOpen && nextChar && !/\s/.test(nextChar) && nextChar !== ch) {
          let searchFrom = i + 1;
          let closeIdx = -1;
          while (searchFrom < text.length) {
            const nlIdx = text.indexOf('\n', searchFrom);
            const candidate = text.indexOf(ch, searchFrom);
            if (candidate === -1 || (nlIdx !== -1 && candidate > nlIdx)) break;
            const beforeClose = text[candidate - 1];
            const afterClose = text[candidate + 1];
            const validClose = ch === '_' ? !isWordChar(afterClose) && afterClose !== '_' : true;
            if (beforeClose && !/\s/.test(beforeClose) && validClose) {
              closeIdx = candidate;
              break;
            }
            searchFrom = candidate + 1;
          }

          if (closeIdx !== -1 && closeIdx > i + 1) {
            const inner = text.slice(i + 1, closeIdx);
            const nextFlags: UnicodeStyleFlags = {
              ...inherited,
              bold: ch === '*' ? true : inherited.bold,
              italic: ch === '_' ? true : inherited.italic,
              strike: ch === '~' ? true : inherited.strike,
            };
            out += transform(inner, nextFlags, depth + 1);
            i = closeIdx + 1;
            continue;
          }
        }
      }

      out += applyUnicodeStyleFlags(text[i], inherited);
      i++;
    }

    return out;
  };

  return transform(input, { bold: false, italic: false, strike: false, mono: false }, 0);
}
