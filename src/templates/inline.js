import { Marked } from 'marked';

export const esc = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const LINK_CLASS =
  'font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-900 focus-visible:ring-3 focus-visible:ring-brand-600 focus-visible:outline-hidden dark:text-brand-300 dark:hover:text-brand-100';

// Returns a function that renders inline Markdown (bold, italic, links) to HTML.
// Problems throw a plain Error; the parser adds file and line.
export function createInline() {
  const marked = new Marked({
    gfm: true,
    renderer: {
      html({ text }) {
        return esc(text);
      },
      image() {
        throw new Error('images are not supported in workouts');
      },
      link({ href, tokens }) {
        const text = this.parser.parseInline(tokens);
        if (/^https:\/\//i.test(href)) {
          return `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="${LINK_CLASS}">${text}</a>`;
        }
        if (/^http:\/\//i.test(href)) throw new Error(`insecure link "${href}"; use https`);
        if (href.startsWith('#')) return `<a href="${esc(href)}" class="${LINK_CLASS}">${text}</a>`;
        throw new Error(`unsupported link "${href}"`);
      },
    },
  });
  return (text) => marked.parseInline(text);
}
