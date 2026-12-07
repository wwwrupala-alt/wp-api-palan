import React from 'react';

export const WHATSAPP_QUICK_EMOJIS = [
  '🙏', '👋', '✨', '📄', '✅', '📞', '👉', '🔥', '🎉', '💼', '🏢',
  '📍', '⭐', '🤝', '🛒', '📦', '🚚', '💰', '🎁', '❤️', '👍', '😊',
];

/**
 * Smartly wraps or toggles WhatsApp formatting markers (*, _, ~, ```) on a string.
 * - If text is selected (start !== end), toggles/wraps the selection.
 * - If nothing is selected and wrapWholeIfCollapsed is true and value has text,
 *   toggles/wraps the entire trimmed value (super intuitive for single-line variable boxes).
 * - Otherwise inserts `${marker}text${marker}` at cursor.
 */
export function applyWhatsAppFormat(
  value: string,
  start: number,
  end: number,
  marker: string,
  options?: { wrapWholeIfCollapsed?: boolean }
): { nextValue: string; selStart: number; selEnd: number } {
  const cur = value || '';
  const mLen = marker.length;

  // Single-line smart mode: if nothing is selected and there's already content, toggle/wrap the whole text
  if (start === end && options?.wrapWholeIfCollapsed && cur.trim().length > 0) {
    const leadingSpaces = cur.match(/^\s*/)?.[0] || '';
    const trailingSpaces = cur.match(/\s*$/)?.[0] || '';
    const inner = cur.slice(leadingSpaces.length, cur.length - trailingSpaces.length);

    if (inner.length >= mLen * 2 && inner.startsWith(marker) && inner.endsWith(marker)) {
      const unwrapped = inner.slice(mLen, inner.length - mLen);
      const nextValue = `${leadingSpaces}${unwrapped}${trailingSpaces}`;
      return {
        nextValue,
        selStart: leadingSpaces.length,
        selEnd: leadingSpaces.length + unwrapped.length,
      };
    }

    const nextValue = `${leadingSpaces}${marker}${inner}${marker}${trailingSpaces}`;
    return {
      nextValue,
      selStart: leadingSpaces.length + mLen,
      selEnd: leadingSpaces.length + mLen + inner.length,
    };
  }

  if (start !== end) {
    const selected = cur.slice(start, end);

    // Case 1: The selection itself starts & ends with the marker -> toggle off
    if (selected.length >= mLen * 2 && selected.startsWith(marker) && selected.endsWith(marker)) {
      const unwrapped = selected.slice(mLen, selected.length - mLen);
      const nextValue = `${cur.slice(0, start)}${unwrapped}${cur.slice(end)}`;
      return {
        nextValue,
        selStart: start,
        selEnd: start + unwrapped.length,
      };
    }

    // Case 2: Markers sit immediately outside the selection -> toggle off
    if (
      start >= mLen &&
      cur.slice(start - mLen, start) === marker &&
      cur.slice(end, end + mLen) === marker
    ) {
      const nextValue = `${cur.slice(0, start - mLen)}${selected}${cur.slice(end + mLen)}`;
      return {
        nextValue,
        selStart: start - mLen,
        selEnd: start - mLen + selected.length,
      };
    }

    // Case 3: Wrap selection
    const nextValue = `${cur.slice(0, start)}${marker}${selected}${marker}${cur.slice(end)}`;
    return {
      nextValue,
      selStart: start + mLen,
      selEnd: start + mLen + selected.length,
    };
  }

  // Collapsed cursor with no wrapWhole -> insert placeholder
  const placeholder = 'text';
  const nextValue = `${cur.slice(0, start)}${marker}${placeholder}${marker}${cur.slice(end)}`;
  return {
    nextValue,
    selStart: start + mLen,
    selEnd: start + mLen + placeholder.length,
  };
}

/**
 * Returns direct Tailwind style classes for an input box when the entire value
 * is wrapped in one or more WhatsApp markers (e.g. *_Hello_* -> bold + italic).
 */
export function getWholeWrappedInputClasses(value: string): string {
  let s = (value || '').trim();
  if (!s) return '';

  const classes: string[] = [];
  let changed = true;
  let guard = 0;

  while (changed && guard < 5) {
    changed = false;
    guard++;
    if (s.length > 6 && s.startsWith('```') && s.endsWith('```')) {
      classes.push('font-mono');
      s = s.slice(3, -3).trim();
      changed = true;
    } else if (s.length > 2 && s.startsWith('`') && s.endsWith('`')) {
      classes.push('font-mono');
      s = s.slice(1, -1).trim();
      changed = true;
    } else if (s.length > 2 && s.startsWith('*') && s.endsWith('*')) {
      classes.push('font-bold');
      s = s.slice(1, -1).trim();
      changed = true;
    } else if (s.length > 2 && s.startsWith('_') && s.endsWith('_')) {
      classes.push('italic');
      s = s.slice(1, -1).trim();
      changed = true;
    } else if (s.length > 2 && s.startsWith('~') && s.endsWith('~')) {
      classes.push('line-through');
      s = s.slice(1, -1).trim();
      changed = true;
    }
  }

  return Array.from(new Set(classes)).join(' ');
}

/**
 * Checks whether a text string contains any valid WhatsApp formatting markers.
 * Avoids false positives on snake_case tokens like {{current_date}}.
 */
export function hasWhatsAppFormatting(text: string): boolean {
  if (!text) return false;
  // Strip {{...}} variable tokens before testing underscore italics
  const withoutVars = text.replace(/\{\{[^}]+\}\}/g, '');
  if (/```[\s\S]+?```/.test(withoutVars)) return true;
  if (/`[^`\n]+`/.test(withoutVars)) return true;
  if (/\*[^\s*](?:[^*\n]*?[^\s*])?\*/.test(withoutVars)) return true;
  if (/(?:^|[^\p{L}\p{N}_])_[^\s_](?:[^_\n]*?[^\s_])?_(?=$|[^\p{L}\p{N}_])/u.test(withoutVars)) return true;
  if (/~[^\s~](?:[^~\n]*?[^\s~])?~/.test(withoutVars)) return true;
  return false;
}

const isWordChar = (ch: string | undefined): boolean => {
  if (!ch) return false;
  return /[\p{L}\p{N}]/u.test(ch);
};

/**
 * Safely parses WhatsApp rich-text formatting into React elements (no raw HTML injection):
 * - ```text``` / `text` -> Monospace code
 * - *text* -> Bold
 * - _text_ -> Italic (ignores snake_case like {{current_date}} or foo_bar)
 * - ~text~ -> Strikethrough
 * Supports nested styles such as *_bold italic_*.
 */
function parseInline(text: string, keyPrefix: string, depth: number): React.ReactNode[] {
  if (!text || depth > 4) return [text];

  const nodes: React.ReactNode[] = [];
  let buffer = '';
  let i = 0;
  let k = 0;

  const flushBuffer = () => {
    if (buffer) {
      nodes.push(buffer);
      buffer = '';
    }
  };

  while (i < text.length) {
    // Preserve {{variable_name}} tokens verbatim so underscores inside them don't trigger italic
    if (text[i] === '{' && text[i + 1] === '{') {
      const closeVar = text.indexOf('}}', i + 2);
      if (closeVar !== -1) {
        buffer += text.slice(i, closeVar + 2);
        i = closeVar + 2;
        continue;
      }
    }

    // 1. Triple backtick monospace: ```...```
    if (text.startsWith('```', i)) {
      const closeIdx = text.indexOf('```', i + 3);
      if (closeIdx !== -1 && closeIdx > i + 3) {
        flushBuffer();
        const inner = text.slice(i + 3, closeIdx);
        nodes.push(
          <code
            key={`${keyPrefix}_mc_${k++}`}
            className="font-mono text-[0.92em] px-1 py-0.5 rounded bg-neutral-200/70 dark:bg-neutral-700/70 text-neutral-900 dark:text-neutral-100"
          >
            {inner}
          </code>
        );
        i = closeIdx + 3;
        continue;
      }
    }

    // 2. Inline single backtick code: `...`
    if (text[i] === '`') {
      const closeIdx = text.indexOf('`', i + 1);
      if (closeIdx !== -1 && closeIdx > i + 1 && !text.slice(i + 1, closeIdx).includes('\n')) {
        flushBuffer();
        const inner = text.slice(i + 1, closeIdx);
        nodes.push(
          <code
            key={`${keyPrefix}_ic_${k++}`}
            className="font-mono text-[0.92em] px-1 py-0.5 rounded bg-neutral-200/70 dark:bg-neutral-700/70 text-neutral-900 dark:text-neutral-100"
          >
            {inner}
          </code>
        );
        i = closeIdx + 1;
        continue;
      }
    }

    // 3. Bold (*), Italic (_), Strikethrough (~)
    const ch = text[i];
    if (ch === '*' || ch === '_' || ch === '~') {
      const prevChar = i > 0 ? text[i - 1] : undefined;
      const nextChar = text[i + 1];

      // For italic (_), avoid matching inside words (e.g. order_notice_4179)
      const validOpenBoundary =
        ch === '_' ? !isWordChar(prevChar) && prevChar !== '_' : true;

      if (validOpenBoundary && nextChar && !/\s/.test(nextChar) && nextChar !== ch) {
        // Find matching closing marker on same line (not preceded by whitespace)
        let searchFrom = i + 1;
        let closeIdx = -1;
        while (searchFrom < text.length) {
          const nlIdx = text.indexOf('\n', searchFrom);
          const candidate = text.indexOf(ch, searchFrom);
          if (candidate === -1 || (nlIdx !== -1 && candidate > nlIdx)) break;

          const beforeClose = text[candidate - 1];
          const afterClose = text[candidate + 1];
          const validCloseBoundary =
            ch === '_' ? !isWordChar(afterClose) && afterClose !== '_' : true;

          if (beforeClose && !/\s/.test(beforeClose) && validCloseBoundary) {
            closeIdx = candidate;
            break;
          }
          searchFrom = candidate + 1;
        }

        if (closeIdx !== -1 && closeIdx > i + 1) {
          flushBuffer();
          const inner = text.slice(i + 1, closeIdx);
          const childNodes = parseInline(inner, `${keyPrefix}_${k}`, depth + 1);
          if (ch === '*') {
            nodes.push(
              <strong key={`${keyPrefix}_b_${k++}`} className="font-bold">
                {childNodes}
              </strong>
            );
          } else if (ch === '_') {
            nodes.push(
              <em key={`${keyPrefix}_i_${k++}`} className="italic">
                {childNodes}
              </em>
            );
          } else {
            nodes.push(
              <del key={`${keyPrefix}_s_${k++}`} className="line-through opacity-85">
                {childNodes}
              </del>
            );
          }
          i = closeIdx + 1;
          continue;
        }
      }
    }

    buffer += text[i];
    i++;
  }

  flushBuffer();
  return nodes;
}

export function renderWhatsAppText(text: string | undefined | null): React.ReactNode {
  if (!text) return null;
  const parsed = parseInline(text, 'wa', 0);
  return <>{parsed}</>;
}
