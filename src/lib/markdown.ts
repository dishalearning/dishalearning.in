import DOMPurify from 'dompurify';
import katex from 'katex';
import { marked } from 'marked';

const LATEX_N_CMD_SRC =
  '(?:u|eq|e|abla|otin|i|ot|sim|mid|parallel|cong|less|gtr|leq|geq|vdash|vDash|leftarrow|rightarrow|Leftarrow|Rightarrow|leftrightarrow|Leftrightarrow|atural|ewline)(?![A-Za-z])';
const LATEX_N_CMD_RE = new RegExp(`\\n(?=${LATEX_N_CMD_SRC})`, 'g');
const LATEX_T_GLOBAL_RE =
  /\t(?=(?:ext|imes|heta|au|frac|riangle|herefore|extstyle)(?![A-Za-z]))/g;
const LATEX_MATH_REPAIR_RE = new RegExp(
  `(\\$\\$[\\s\\S]+?\\$\\$|\\\\\\[[\\s\\S]+?\\\\\\]|\\\\\\([\\s\\S]+?\\\\\\)|\\$(?:[^\\n$]|\\n(?=${LATEX_N_CMD_SRC}))+?\\$)`,
  'g'
);

interface MathToken {
  expr: string;
  displayMode: boolean;
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function repairBrokenLatexControlChars(text: string): string {
  let cleaned = String(text || '')
    .replace(/\x00/g, '')
    .replace(/\r\n/g, '\n');
  cleaned = cleaned.replace(/\x0c(?=[A-Za-z])/g, '\\f').replace(/\x0c/g, '');
  cleaned = cleaned.replace(/\x08(?=[A-Za-z])/g, '\\b').replace(/\x08/g, '');
  cleaned = cleaned.replace(/\r\{l\}ambda/g, '\\lambda');
  cleaned = cleaned.replace(/\r(?=[A-Za-z])/g, '\\r').replace(/\r/g, ' ');
  cleaned = cleaned.replace(LATEX_T_GLOBAL_RE, '\\t');
  cleaned = cleaned.replace(LATEX_MATH_REPAIR_RE, (span) =>
    span.replace(/\t(?=[A-Za-z])/g, '\\t').replace(LATEX_N_CMD_RE, '\\n')
  );
  return cleaned;
}

function protectMathExpressions(text: string): {
  output: string;
  tokens: MathToken[];
} {
  const repaired = repairBrokenLatexControlChars(text);
  const tokens: MathToken[] = [];
  const pattern =
    /(```[\s\S]*?```|`[^`\n]+`|\\\$|\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)([^\n$]+?)\$)/g;

  const output = repaired.replace(pattern, (match) => {
    if (match.startsWith('`') || match === '\\$') {
      return match;
    }
    let displayMode = false;
    let expr = match;
    if (match.startsWith('$$') && match.endsWith('$$')) {
      displayMode = true;
      expr = match.slice(2, -2);
    } else if (match.startsWith('\\[') && match.endsWith('\\]')) {
      displayMode = true;
      expr = match.slice(2, -2);
    } else if (match.startsWith('\\(') && match.endsWith('\\)')) {
      expr = match.slice(2, -2);
    } else if (match.startsWith('$') && match.endsWith('$')) {
      expr = match.slice(1, -1);
    }
    const idx = tokens.length;
    tokens.push({ expr: expr.trim(), displayMode });
    return `@@KBMATH_${idx}@@`;
  });

  return { output, tokens };
}

function restoreMathExpressions(html: string, tokens: MathToken[]): string {
  if (!tokens.length) return html;
  return String(html).replace(/@@KBMATH_(\d+)@@/g, (_, idxStr: string) => {
    const item = tokens[Number(idxStr)];
    if (!item) return '';
    try {
      return katex.renderToString(item.expr, {
        displayMode: item.displayMode,
        throwOnError: false,
        trust: false,
      });
    } catch {
      return item.displayMode
        ? `<div class="math-fallback-block">${escapeHtml(item.expr)}</div>`
        : `<span class="math-fallback">${escapeHtml(item.expr)}</span>`;
    }
  });
}

function sanitizeHtml(rawHtml: string): string {
  if (typeof window !== 'undefined' && typeof DOMPurify.sanitize === 'function') {
    return DOMPurify.sanitize(rawHtml, {
      USE_PROFILES: { html: true },
      ADD_ATTR: ['target', 'rel', 'loading'],
    });
  }
  return rawHtml;
}

export function renderMarkdownHtml(text: string): string {
  const { output, tokens } = protectMathExpressions(text);
  const cleanedOutput = output.replace(
    /\\text\{([^{}]*)\}/g,
    (_, inner: string) => inner
  );
  let html = marked.parse(cleanedOutput, {
    gfm: true,
    breaks: true,
    async: false,
  });
  html = sanitizeHtml(html);
  html = html.replace(
    /<table([\s\S]*?)<\/table>/g,
    '<div class="md-table-wrap"><table$1</table></div>'
  );
  return restoreMathExpressions(html, tokens);
}

export function renderInlineMarkdownHtml(text: string): string {
  const { output, tokens } = protectMathExpressions(text);
  const cleanedOutput = output.replace(
    /\\text\{([^{}]*)\}/g,
    (_, inner: string) => inner
  );
  let html = marked.parseInline(cleanedOutput, {
    gfm: true,
    async: false,
  });
  html = sanitizeHtml(html);
  return restoreMathExpressions(html, tokens);
}
