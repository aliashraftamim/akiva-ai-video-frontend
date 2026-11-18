import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// A small markdown renderer that builds React elements and never injects HTML,
// so pasted content cannot run scripts. Supports headings (#–###), paragraphs,
// bullet and numbered lists, block quotes, fenced code, **bold**, *italic*,
// `code` and [links](https://…). Links that are not http(s) render as text.

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const token = match[0];
    const index = match.index ?? 0;
    if (index > last) nodes.push(text.slice(last, index));
    const key = `${index}-${token}`;
    if (token.startsWith("**")) nodes.push(<strong key={key}>{token.slice(2, -2)}</strong>);
    else if (token.startsWith("`")) nodes.push(<code key={key} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]">{token.slice(1, -1)}</code>);
    else if (token.startsWith("[")) {
      const [, label, href] = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/) ?? [];
      nodes.push(
        /^https?:\/\//i.test(href ?? "") ? (
          <a key={key} href={href} target="_blank" rel="noopener nofollow" className="font-medium underline underline-offset-3 hover:text-brand">
            {label}
          </a>
        ) : (
          <Fragment key={key}>{label}</Fragment>
        ),
      );
    } else nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    last = index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function MarkdownView({ source, className }: { source: string; className?: string }) {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const key = `b${i}`;

    if (!line.trim()) {
      i += 1;
    } else if (line.startsWith("```")) {
      const code: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
      i += 1;
      blocks.push(
        <pre key={key} className="overflow-x-auto rounded-xl bg-muted p-4 font-mono text-sm">
          <code>{code.join("\n")}</code>
        </pre>,
      );
    } else if (/^#{1,3}\s/.test(line)) {
      const level = line.match(/^#+/)![0].length;
      const text = renderInline(line.slice(level + 1).trim());
      const Tag = (["h2", "h3", "h4"] as const)[level - 1];
      blocks.push(
        <Tag key={key} className={cn("font-heading font-semibold tracking-tight", level === 1 ? "text-2xl" : level === 2 ? "text-xl" : "text-lg")}>
          {text}
        </Tag>,
      );
      i += 1;
    } else if (/^\s*([-*]|\d+\.)\s/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s/, ""));
        i += 1;
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(
        <List key={key} className={cn("space-y-1.5 pl-6", ordered ? "list-decimal" : "list-disc")}>
          {items.map((item, index) => (
            <li key={index}>{renderInline(item)}</li>
          ))}
        </List>,
      );
    } else if (line.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) quote.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push(
        <blockquote key={key} className="border-l-4 border-brand/40 pl-4 text-muted-foreground">
          {renderInline(quote.join(" "))}
        </blockquote>,
      );
    } else {
      const paragraph: string[] = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|>|\s*([-*]|\d+\.)\s)/.test(lines[i])) {
        paragraph.push(lines[i++].trim());
      }
      blocks.push(<p key={key}>{renderInline(paragraph.join(" "))}</p>);
    }
  }

  return <div className={cn("space-y-5 leading-[1.75]", className)}>{blocks}</div>;
}
