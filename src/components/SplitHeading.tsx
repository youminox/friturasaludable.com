"use client";

import { useEffect, useState } from "react";

export default function SplitHeading({
  text,
  as = "h1",
  className = "",
}: {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const Tag = as;
  const words = text.split(" ");

  return (
    <Tag className={`${className} ${ready ? "split-heading-ready" : ""}`}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="split-word"
          style={{ transitionDelay: `${Math.min(idx * 35, 320)}ms`, marginRight: "0.28em" }}
        >
          {word}
        </span>
      ))}
    </Tag>
  );
}
