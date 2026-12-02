import type { ReactNode } from 'react';

/**
 * Safe React-only Markdown/Math text renderer for AI tutor and teacher copilot messages.
 * Supports headings, bullet & numbered lists, bold emphasis, and inline math/code expressions
 * without ever using dangerouslySetInnerHTML.
 */
function renderInlineTokens(text: string): ReactNode[] {
  // Split by **bold** or `code`
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-extrabold text-slate-950 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-200/80 dark:bg-slate-700/80 text-slate-900 dark:text-slate-100 font-mono text-[12px] math-ltr"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function MathMarkdown({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let listItems: { type: 'ul' | 'ol'; items: string[] } | null = null;

  const flushList = (keySeed: number) => {
    if (!listItems) return;
    if (listItems.type === 'ul') {
      blocks.push(
        <ul key={`list-${keySeed}`} className="space-y-1.5 pr-4 list-disc marker:text-slate-400">
          {listItems.items.map((item, i) => (
            <li key={i} className="leading-7">
              {renderInlineTokens(item)}
            </li>
          ))}
        </ul>
      );
    } else {
      blocks.push(
        <ol key={`list-${keySeed}`} className="space-y-1.5 pr-5 list-decimal marker:font-bold marker:text-slate-500">
          {listItems.items.map((item, i) => (
            <li key={i} className="leading-7">
              {renderInlineTokens(item)}
            </li>
          ))}
        </ol>
      );
    }
    listItems = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(index);
      return;
    }

    // Headings
    if (line.startsWith('### ')) {
      flushList(index);
      blocks.push(
        <h4 key={`h4-${index}`} className="text-sm font-extrabold text-slate-950 dark:text-white pt-2">
          {renderInlineTokens(line.slice(4))}
        </h4>
      );
      return;
    }
    if (line.startsWith('## ') || line.startsWith('# ')) {
      flushList(index);
      const clean = line.replace(/^#{1,2}\s+/, '');
      blocks.push(
        <h3
          key={`h3-${index}`}
          className="text-[15px] font-black text-slate-950 dark:text-white pt-2 pb-1 border-b border-slate-200/70 dark:border-slate-700/70"
        >
          {renderInlineTokens(clean)}
        </h3>
      );
      return;
    }

    // Bullet item
    const ulMatch = line.match(/^[-•*]\s+(.*)$/);
    if (ulMatch) {
      if (!listItems || listItems.type !== 'ul') {
        flushList(index);
        listItems = { type: 'ul', items: [] };
      }
      listItems.items.push(ulMatch[1]);
      return;
    }

    // Numbered item (Latin or Persian numerals)
    const olMatch = line.match(/^(?:[0-9۰-۹]+)[.)\-]\s+(.*)$/);
    if (olMatch) {
      if (!listItems || listItems.type !== 'ol') {
        flushList(index);
        listItems = { type: 'ol', items: [] };
      }
      listItems.items.push(olMatch[1]);
      return;
    }

    flushList(index);
    blocks.push(
      <p key={`p-${index}`} className="leading-7">
        {renderInlineTokens(line)}
      </p>
    );
  });

  flushList(lines.length);

  return <div className="space-y-2.5 text-sm text-slate-800 dark:text-slate-100">{blocks}</div>;
}
