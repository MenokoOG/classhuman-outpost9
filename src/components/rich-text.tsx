/**
 * Course text rendered at build time by src/content/render-markdown.ts,
 * which escapes raw HTML. Never pass student or file data to these.
 */
export function Prose({ html, className }: { html: string; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function InlineHtml({ html, className }: { html: string; className?: string }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
