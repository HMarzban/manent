// The styles of a script without pages (Ink): plain source in the script face, every ligature off so "->" stays as
// typed, and a gutter numbering every line, drawn from a counter and never stored.

/** The class the plain view's own element carries. */
export const PLAIN_VIEW_CLASS = "mn-plain";

// the sections carry no containment here: style containment would start the count again in each one
export const PLAIN_CSS = `
.mn-plain {
  direction: ltr;
  unicode-bidi: isolate;
  font: 12pt/1.5 "Courier Prime", "Geeza Pro", "Noto Sans Arabic", "Courier", monospace;
  font-synthesis: none;
  font-kerning: none;
  font-variant-ligatures: none;
  white-space: pre-wrap;
  color: var(--page-ink);
  counter-reset: mn-line;
  padding-left: 6ch;
  outline: none;
}
:lang(fa) .mn-plain {
  font-family: "Courier Prime", "Vazirmatn Variable", "Geeza Pro", "Noto Sans Arabic", "Courier", monospace;
  font-variant-ligatures: normal;
  font-feature-settings: "kern" 0, "liga" 1, "clig" 1, "calt" 1;
  line-height: 1.75;
}
:lang(ar) .mn-plain {
  font-family: "Courier Prime", "IBM Plex Sans Arabic", "Geeza Pro", "Noto Sans Arabic", "Courier", monospace;
  font-variant-ligatures: normal;
  font-feature-settings: "kern" 0, "liga" 1, "clig" 1, "calt" 1;
  line-height: 1.75;
}
.mn-plain .el {
  position: relative;
  margin: 0;
  counter-increment: mn-line;
}
.mn-plain .el::after {
  content: counter(mn-line);
  position: absolute;
  top: 0;
  right: calc(100% + 1ch);
  color: var(--page-ink-muted);
  font-style: normal;
  font-weight: normal;
  user-select: none;
}
`;
