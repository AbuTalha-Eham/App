import { Fragment } from "react";

/**
 * Minimal, dependency-free markdown renderer for assistant replies.
 * Supports: **bold**, `code`, "- " bullet lists, and paragraphs.
 * Input is treated as plain text (no raw HTML), so it's safe to render.
 */
export function Markdown({ content }: { content: string }) {
  const lines = content.split("\n");
  const blocks: React.ReactNode[] = [];
  let listBuffer: string[] = [];

  const flushList = (key: string) => {
    if (listBuffer.length === 0) return;
    blocks.push(
      <ul key={key} className="my-1.5 list-disc space-y-1 pl-5">
        {listBuffer.map((item, i) => (
          <li key={i}>{renderInline(item)}</li>
        ))}
      </ul>,
    );
    listBuffer = [];
  };

  lines.forEach((line, i) => {
    const trimmed = line.trimStart();
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      listBuffer.push(trimmed.slice(2));
      return;
    }
    flushList(`ul-${i}`);
    if (trimmed.length === 0) {
      return;
    }
    blocks.push(
      <p key={`p-${i}`} className="my-1.5 leading-relaxed">
        {renderInline(trimmed)}
      </p>,
    );
  });
  flushList("ul-end");

  return <div className="text-sm">{blocks}</div>;
}

/** Render inline **bold** and `code` segments. */
function renderInline(text: string): React.ReactNode {
  // Split on **bold** and `code` while keeping delimiters.
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return tokens.map((token, i) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`")) {
      return (
        <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
          {token.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={i}>{token}</Fragment>;
  });
}
