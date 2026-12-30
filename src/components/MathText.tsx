
import React from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

interface MathTextProps {
  children: string | null | undefined;
  className?: string;
}

export default function MathText({
  children,
  className = "",
}: MathTextProps) {
  const source = children ?? "";

  const pattern =
    /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\))/g;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <React.Fragment key={key++}>
          {source.slice(lastIndex, match.index)}
        </React.Fragment>
      );
    }

    const token = match[0];

    const displayMode =
      token.startsWith("$$") || token.startsWith("\\[");

    const expression = token.startsWith("$$")
      ? token.slice(2, -2)
      : token.startsWith("\\[") || token.startsWith("\\(")
        ? token.slice(2, -2)
        : token.slice(1, -1);

    try {
      const html = katex.renderToString(expression.trim(), {
        displayMode,
        throwOnError: false,
        strict: "ignore",
      });

      parts.push(
        <span
          key={key++}
          className={
            displayMode
              ? "my-2 block max-w-full overflow-x-auto"
              : "inline"
          }
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } catch {
      parts.push(
        <React.Fragment key={key++}>
          {token}
        </React.Fragment>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < source.length) {
    parts.push(
      <React.Fragment key={key++}>
        {source.slice(lastIndex)}
      </React.Fragment>
    );
  }

  return <span className={className}>{parts}</span>;
}
