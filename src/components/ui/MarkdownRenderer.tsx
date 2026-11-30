import React, { useMemo, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { cn } from '../../lib/utils';
import { CheckSquare, Square, Copy, Check } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Normalizes user math notation into standard KaTeX LaTeX.
 * Handles square roots, cube roots, nth roots, ASCII math, and Unicode symbols:
 * - \cbrt{x} or cbrt(x) -> \sqrt[3]{x}
 * - \sqrt{x} or sqrt(x) -> \sqrt{x}
 * - sqrt[3](x) -> \sqrt[3]{x}
 * - ∛x, ∛(x), ∛{x} -> \sqrt[3]{x}
 * - √x, √(x), √{x} -> \sqrt{x}
 */
export function normalizeMath(input: string): string {
  if (!input) return '';
  return input
    // Cube root variations
    .replace(/\\cbrt\s*\{([^}]+)\}/gi, '\\sqrt[3]{$1}')
    .replace(/\\cbrt\s*\(([^)]+)\)/gi, '\\sqrt[3]{$1}')
    .replace(/\\cbrt\s+([a-zA-Z0-9]+)/gi, '\\sqrt[3]{$1}')
    .replace(/(?<!\\)\bcbrt\s*\(([^)]+)\)/gi, '\\sqrt[3]{$1}')
    .replace(/(?<!\\)\bcbrt\s*\{([^}]+)\}/gi, '\\sqrt[3]{$1}')
    .replace(/(?<!\\)\bcbrt\s+([a-zA-Z0-9]+)/gi, '\\sqrt[3]{$1}')
    // Square root variations - only when NOT preceded by a backslash
    .replace(/(?<!\\)\bsqrt\s*\(([^)]+)\)/gi, '\\sqrt{$1}')
    .replace(/(?<!\\)\bsqrt\s*\{([^}]+)\}/gi, '\\sqrt{$1}')
    .replace(/(?<!\\)\bsqrt\s*\[(\d+)\]\s*\((.*?)\)/gi, '\\sqrt[$1]{$2}')
    .replace(/(?<!\\)\bsqrt\s*\[(\d+)\]\s*\{(.*?)\}/gi, '\\sqrt[$1]{$2}')
    .replace(/(?<!\\)\bsqrt\s+([a-zA-Z0-9]+)/gi, '\\sqrt{$1}')
    // Unicode root symbols
    .replace(/∛\s*\{([^}]+)\}/g, '\\sqrt[3]{$1}')
    .replace(/∛\s*\(([^)]+)\)/g, '\\sqrt[3]{$1}')
    .replace(/∛\s*([a-zA-Z0-9]+)/g, '\\sqrt[3]{$1}')
    .replace(/√\s*\{([^}]+)\}/g, '\\sqrt{$1}')
    .replace(/√\s*\(([^)]+)\)/g, '\\sqrt{$1}')
    .replace(/√\s*([a-zA-Z0-9]+)/g, '\\sqrt{$1}')
    // Inequalities & operators
    .replace(/\\le\b/g, '\\leq')
    .replace(/\\ge\b/g, '\\geq');
}

/**
 * Compiles a LaTeX or math string into HTML + MathML using KaTeX.
 */
export const renderMathHtml = (math: string, displayMode: boolean = false): string => {
  const normalized = normalizeMath(math);
  try {
    return katex.renderToString(normalized, {
      displayMode,
      throwOnError: false,
      output: 'htmlAndMathml',
      strict: false
    });
  } catch {
    return '';
  }
};

/**
 * React component for rendering KaTeX mathematical formulas.
 */
export const MathView: React.FC<{ math: string; displayMode?: boolean; className?: string }> = ({
  math,
  displayMode = false,
  className
}) => {
  const html = useMemo(() => renderMathHtml(math.trim(), displayMode), [math, displayMode]);

  if (!html) {
    return <code className="font-mono text-xs text-foreground/80">{math}</code>;
  }

  return (
    <span
      className={cn(
        displayMode
          ? 'my-3 block overflow-x-auto text-center py-2.5 px-3 rounded-xl bg-purple-500/5 dark:bg-purple-950/20 border border-purple-500/10 text-foreground'
          : 'inline-block px-1 align-baseline text-foreground select-text',
        className
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

const CopyCodeButton: React.FC<{ code: string }> = ({ code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    try {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-white transition-colors cursor-pointer"
      title="Copy code"
    >
      {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
};

// Regex to tokenize inline markdown, math ($...$, \sqrt, roots), formatting, and links
const INLINE_REGEX =
  /(!\[.*?\]\(.*?\)|\$\$[\s\S]*?\$\$|\$[^\$\n]+?\$|\\\([^\)]+?\\\)|\\\[[\s\S]*?\\\]|\\sqrt\[.*?\]\{.*?\}|\\sqrt\{.*?\}|\\sqrt\s+[a-zA-Z0-9]+|\\cbrt\{.*?\}|\\cbrt\([^\)]+\)|\\cbrt\s+[a-zA-Z0-9]+|\\frac\{.*?\}\{.*?\}|\b(?:sqrt|cbrt)\([^)\n]+\)|\b(?:sqrt|cbrt)\{[^}\n]+\}|[√∛∜](?:\{[^}]+\}|\([^)]+\)|[a-zA-Z0-9]+)|\*\*.*?\*\*|\*[^*\n]+?\*|~~.*?~~|==.*?==|`[^`\n]+?`|\[.*?\]\(.*?\)|<kbd>.*?<\/kbd>|<mark>.*?<\/mark>|<br\s*\/?>|\^[^^ \t\n]+?\^|~[^~ \t\n]+?~)/g;

/**
 * Inline parser for math, bold, italic, strikethrough, highlights, code, links, images, and shortcuts.
 */
export const renderInline = (text: string): React.ReactNode[] => {
  if (!text) return [];

  const parts = text.split(INLINE_REGEX);

  return parts.map((part, index) => {
    if (!part) return null;

    // 1. Inline Image: ![alt](url)
    if (part.startsWith('![') && part.includes('](') && part.endsWith(')')) {
      const imgMatch = part.match(/!\[(.*?)\]\((.*?)\)/);
      if (imgMatch) {
        return (
          <span key={index} className="inline-block my-2 max-w-full rounded-lg overflow-hidden border border-border/70 shadow-xs">
            <img src={imgMatch[2]} alt={imgMatch[1]} className="max-h-80 object-contain rounded" />
          </span>
        );
      }
    }

    // 2. Display Math: $$ ... $$
    if (part.startsWith('$$') && part.endsWith('$$') && part.length >= 4) {
      return <MathView key={index} math={part.slice(2, -2)} displayMode={true} />;
    }

    // 3. Inline Math: $ ... $
    if (part.startsWith('$') && part.endsWith('$') && part.length >= 2) {
      return <MathView key={index} math={part.slice(1, -1)} displayMode={false} />;
    }

    // 4. LaTeX parenthesis math: \( ... \) or \[ ... \]
    if (part.startsWith('\\(') && part.endsWith('\\)') && part.length >= 4) {
      return <MathView key={index} math={part.slice(2, -2)} displayMode={false} />;
    }
    if (part.startsWith('\\[') && part.endsWith('\\]') && part.length >= 4) {
      return <MathView key={index} math={part.slice(2, -2)} displayMode={true} />;
    }

    // 5. Bare Math (without dollar signs):
    // \sqrt[3]{...}, \sqrt{...}, \cbrt{...}, \frac{...}{...}, sqrt(...), cbrt(...), √x, ∛x
    if (
      part.startsWith('\\sqrt') ||
      part.startsWith('\\cbrt') ||
      part.startsWith('\\frac') ||
      /^sqrt\(/i.test(part) ||
      /^cbrt\(/i.test(part) ||
      /^[√∛∜]/.test(part)
    ) {
      return <MathView key={index} math={part} displayMode={false} />;
    }

    // 6. Bold: **text**
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={index} className="font-bold text-foreground">
          {renderInline(part.slice(2, -2))}
        </strong>
      );
    }

    // 7. Italic: *text*
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      return (
        <em key={index} className="italic text-foreground/90">
          {renderInline(part.slice(1, -1))}
        </em>
      );
    }

    // 8. Strikethrough: ~~text~~
    if (part.startsWith('~~') && part.endsWith('~~') && part.length >= 4) {
      return (
        <del key={index} className="line-through text-muted-foreground/80">
          {renderInline(part.slice(2, -2))}
        </del>
      );
    }

    // 9. Highlight: ==text==
    if (part.startsWith('==') && part.endsWith('==') && part.length >= 4) {
      return (
        <mark
          key={index}
          className="bg-amber-200/80 dark:bg-amber-900/50 text-foreground px-1 py-0.5 rounded font-medium shadow-2xs"
        >
          {renderInline(part.slice(2, -2))}
        </mark>
      );
    }

    // 10. Inline Code: `code`
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={index}
          className="rounded bg-muted/80 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-purple-700 dark:text-purple-300 border border-border/60"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // 11. Links: [text](url)
    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const match = part.match(/\[(.*?)\]\((.*?)\)/);
      if (match) {
        return (
          <a
            key={index}
            href={match[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-purple-600 dark:text-purple-400 font-semibold underline underline-offset-2 hover:opacity-80 transition-opacity"
          >
            {renderInline(match[1])}
          </a>
        );
      }
    }

    // 12. Keyboard keys: <kbd>Ctrl</kbd>
    if (part.startsWith('<kbd>') && part.endsWith('</kbd>')) {
      return (
        <kbd
          key={index}
          className="px-1.5 py-0.5 text-[10px] font-mono bg-muted border border-border/80 rounded shadow-xs font-semibold text-foreground"
        >
          {part.slice(5, -6)}
        </kbd>
      );
    }

    // 13. HTML Mark: <mark>text</mark>
    if (part.startsWith('<mark>') && part.endsWith('</mark>')) {
      return (
        <mark
          key={index}
          className="bg-amber-200/80 dark:bg-amber-900/50 text-foreground px-1 py-0.5 rounded font-medium"
        >
          {renderInline(part.slice(6, -7))}
        </mark>
      );
    }

    // 14. Superscript: ^text^
    if (part.startsWith('^') && part.endsWith('^') && part.length >= 2) {
      return (
        <sup key={index} className="text-[10px] font-semibold text-foreground/90">
          {renderInline(part.slice(1, -1))}
        </sup>
      );
    }

    // 15. Subscript: ~text~
    if (part.startsWith('~') && part.endsWith('~') && part.length >= 2) {
      return (
        <sub key={index} className="text-[10px] font-semibold text-foreground/90">
          {renderInline(part.slice(1, -1))}
        </sub>
      );
    }

    // 16. HTML Line Break: <br> or <br/>
    if (/^<br\s*\/?>$/i.test(part)) {
      return <br key={index} />;
    }

    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
};

/**
 * Full-featured Markdown and Math renderer.
 * Handles Math equations (KaTeX), code blocks, tables, blockquotes, lists, headings, and images.
 */
export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className }) => {
  if (!content) return null;

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const elements: React.ReactNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Empty line
    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Fenced Code Blocks & Math Blocks (```lang ... ```)
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim().toLowerCase();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i++;
      }
      const codeContent = codeLines.join('\n');

      if (['math', 'latex', 'katex', 'formula', 'equation'].includes(lang)) {
        elements.push(
          <MathView key={`math-block-${i}`} math={codeContent} displayMode={true} />
        );
      } else {
        elements.push(
          <div key={`code-block-${i}`} className="my-3 rounded-xl overflow-hidden border border-border/80 shadow-xs">
            <div className="flex items-center justify-between px-3.5 py-1.5 bg-slate-800 text-slate-300 text-[10px] font-mono border-b border-slate-700">
              <span className="uppercase font-bold tracking-wider">{lang || 'CODE'}</span>
              <CopyCodeButton code={codeContent} />
            </div>
            <pre className="overflow-x-auto p-3.5 text-xs font-mono leading-relaxed bg-slate-900 text-slate-100 dark:bg-black/90">
              <code>{codeContent}</code>
            </pre>
          </div>
        );
      }
      continue;
    }

    // 2. Display Math Block ($$ ... $$)
    if (trimmed.startsWith('$$')) {
      if (trimmed.endsWith('$$') && trimmed.length > 2) {
        // Single-line display math
        const mathText = trimmed.slice(2, -2).trim();
        elements.push(<MathView key={`disp-math-${i}`} math={mathText} displayMode={true} />);
        i++;
        continue;
      } else {
        // Multi-line display math
        const mathLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().endsWith('$$')) {
          mathLines.push(lines[i]);
          i++;
        }
        if (i < lines.length && lines[i].trim().endsWith('$$')) {
          const lastLine = lines[i].trim().slice(0, -2).trim();
          if (lastLine) mathLines.push(lastLine);
          i++;
        }
        elements.push(
          <MathView key={`disp-math-${i}`} math={mathLines.join('\n')} displayMode={true} />
        );
        continue;
      }
    }

    // 3. Display Math Block (\[ ... \])
    if (trimmed.startsWith('\\[')) {
      const mathLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().endsWith('\\]')) {
        mathLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].trim().endsWith('\\]')) {
        const lastLine = lines[i].trim().slice(0, -2).trim();
        if (lastLine) mathLines.push(lastLine);
        i++;
      }
      elements.push(
        <MathView key={`disp-math-bracket-${i}`} math={mathLines.join('\n')} displayMode={true} />
      );
      continue;
    }

    // 4. Standalone Image Block: ![alt](src)
    if (trimmed.startsWith('![') && trimmed.includes('](') && trimmed.endsWith(')')) {
      const match = trimmed.match(/^!\[(.*?)\]\((.*?)\)$/);
      if (match) {
        const alt = match[1];
        const src = match[2];
        elements.push(
          <figure key={`fig-${i}`} className="my-4 overflow-hidden rounded-xl border border-border/80 bg-muted/20 shadow-sm max-w-3xl">
            <img
              src={src}
              alt={alt}
              className="w-full max-h-[500px] object-contain rounded-t-xl bg-black/5 dark:bg-black/40"
              loading="lazy"
            />
            {alt && (
              <figcaption className="text-[11px] text-muted-foreground italic px-3.5 py-2 text-center bg-muted/40 border-t border-border/40 font-medium">
                {alt}
              </figcaption>
            )}
          </figure>
        );
        i++;
        continue;
      }
    }

    // 5. Markdown Tables (| header | header |)
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }

      if (tableLines.length >= 2) {
        const headerCells = tableLines[0]
          .split('|')
          .slice(1, -1)
          .map((c) => c.trim());

        // Parse alignments from separator row (e.g. |:---|:---:|---:|)
        const sepCells = tableLines[1]
          .split('|')
          .slice(1, -1)
          .map((c) => c.trim());

        const alignments = sepCells.map((cell) => {
          if (cell.startsWith(':') && cell.endsWith(':')) return 'text-center';
          if (cell.endsWith(':')) return 'text-right';
          return 'text-left';
        });

        const rowLines = tableLines.slice(2);

        elements.push(
          <div key={`table-${i}`} className="my-4 overflow-x-auto rounded-xl border border-border/80 shadow-sm bg-card">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border/80 bg-muted/60 text-foreground">
                  {headerCells.map((h, hIdx) => {
                    const alignClass = alignments[hIdx] || 'text-left';
                    return (
                      <th key={hIdx} className={cn('px-3.5 py-2.5 font-bold tracking-tight', alignClass)}>
                        {renderInline(h)}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {rowLines.map((r, rIdx) => {
                  const cells = r
                    .split('|')
                    .slice(1, -1)
                    .map((c) => c.trim());
                  return (
                    <tr
                      key={rIdx}
                      className={cn(
                        'transition-colors hover:bg-muted/40',
                        rIdx % 2 === 1 ? 'bg-muted/15' : 'bg-transparent'
                      )}
                    >
                      {cells.map((cell, cIdx) => {
                        const alignClass = alignments[cIdx] || 'text-left';
                        return (
                          <td key={cIdx} className={cn('px-3.5 py-2.5 leading-relaxed text-foreground/90', alignClass)}>
                            {renderInline(cell)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    // 6. Blockquote (> ...)
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s*/, ''));
        i++;
      }
      elements.push(
        <div
          key={`quote-${i}`}
          className="my-3 rounded-r-xl border-l-4 border-purple-500 bg-purple-500/10 px-4 py-3 text-xs leading-relaxed text-foreground shadow-xs"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx} className={qIdx > 0 ? 'mt-1.5' : ''}>
              {renderInline(ql)}
            </p>
          ))}
        </div>
      );
      continue;
    }

    // 7. Task Lists (- [ ] or - [x])
    if (/^[-*+]\s+\[[ xX]\]\s/.test(trimmed)) {
      const taskItems: { checked: boolean; text: string }[] = [];
      while (i < lines.length && /^[-*+]\s+\[[ xX]\]\s/.test(lines[i].trim())) {
        const itemLine = lines[i].trim();
        const isChecked = /^[-*+]\s+\[[xX]\]\s/.test(itemLine);
        const itemText = itemLine.replace(/^[-*+]\s+\[[ xX]\]\s/, '');
        taskItems.push({ checked: isChecked, text: itemText });
        i++;
      }
      elements.push(
        <ul key={`task-list-${i}`} className="my-2.5 space-y-1.5 text-xs text-foreground/90">
          {taskItems.map((task, tIdx) => (
            <li key={tIdx} className="flex items-start gap-2.5 leading-relaxed">
              {task.checked ? (
                <CheckSquare className="h-4 w-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
              ) : (
                <Square className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
              )}
              <div className={cn('flex-1 pt-0.5', task.checked && 'line-through text-muted-foreground/80')}>
                {renderInline(task.text)}
              </div>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // 8. Unordered List (- or *)
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('+ ')) {
      const listItems: string[] = [];
      while (
        i < lines.length &&
        (lines[i].trim().startsWith('- ') || lines[i].trim().startsWith('* ') || lines[i].trim().startsWith('+ '))
      ) {
        listItems.push(lines[i].trim().substring(2).trim());
        i++;
      }
      elements.push(
        <ul key={`ul-${i}`} className="my-2.5 space-y-1.5 text-xs text-foreground/90">
          {listItems.map((item, lIdx) => (
            <li key={lIdx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-purple-600 dark:bg-purple-400" />
              <div className="flex-1">{renderInline(item)}</div>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // 9. Ordered List (1. ...)
    if (/^\d+\.\s/.test(trimmed)) {
      const listItems: { num: string; text: string }[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i].trim())) {
        const match = lines[i].trim().match(/^(\d+)\.\s(.*)/);
        if (match) {
          listItems.push({ num: match[1], text: match[2].trim() });
        }
        i++;
      }
      elements.push(
        <ol key={`ol-${i}`} className="my-2.5 space-y-2 text-xs text-foreground/90">
          {listItems.map((item, oIdx) => (
            <li key={oIdx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-purple-500/15 font-mono text-[10px] font-bold text-purple-700 dark:text-purple-300 border border-purple-500/25">
                {item.num}
              </span>
              <div className="flex-1 pt-0.5">{renderInline(item.text)}</div>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // 10. Headings
    if (trimmed.startsWith('#### ')) {
      elements.push(
        <h4 key={`h4-${i}`} className="mt-3.5 mb-1.5 text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
          {renderInline(trimmed.substring(5))}
        </h4>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      elements.push(
        <h3 key={`h3-${i}`} className="mt-4 mb-2 text-sm font-bold text-foreground flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-purple-600 dark:bg-purple-400" />
          {renderInline(trimmed.substring(4))}
        </h3>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      elements.push(
        <h2 key={`h2-${i}`} className="mt-5 mb-2 text-base font-extrabold text-foreground border-b border-border/60 pb-1.5">
          {renderInline(trimmed.substring(3))}
        </h2>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('# ')) {
      elements.push(
        <h1 key={`h1-${i}`} className="mt-6 mb-3 text-lg font-black text-foreground">
          {renderInline(trimmed.substring(2))}
        </h1>
      );
      i++;
      continue;
    }

    // 11. Horizontal Rule (--- or ***)
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      elements.push(<hr key={`hr-${i}`} className="my-4 border-border/60" />);
      i++;
      continue;
    }

    // 12. Regular Paragraph
    elements.push(
      <p key={`p-${i}`} className="my-1.5 text-xs leading-relaxed text-foreground/90">
        {renderInline(trimmed)}
      </p>
    );
    i++;
  }

  return <div className={cn('markdown-body space-y-1', className)}>{elements}</div>;
};

export default MarkdownRenderer;
