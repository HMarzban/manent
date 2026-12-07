// RTL and bidirectional page rules appended to PAGE_CSS and REFLOW_CSS while preserving single-rule selectors in page-css.ts.

export const RTL_PAGE_CSS = `
.mn-page-view p.el:dir(rtl),
.mn-page-view mn-offfont {
  font-variant-ligatures: normal;
  font-feature-settings: "kern" 0, "liga" 1, "clig" 1, "calt" 1;
}
.mn-pages[data-script-dir="rtl"] mn-offfont {
  text-decoration: none;
}
p.el.el-body[data-first-line="drop_cap"]:dir(rtl)::first-letter,
p.el.el-body[data-first-line="raised_cap"]:dir(rtl)::first-letter {
  float: none;
  font-size: inherit;
  line-height: inherit;
  padding: 0;
  margin: 0;
  font-weight: inherit;
}
.mn-page-view p.el.el-action:dir(rtl),
.mn-page-view p.el.el-body:dir(rtl),
.mn-page-view p.el.el-dialogue:dir(rtl),
.mn-page-view p.el.el-quote:dir(rtl),
.mn-page-view p.el.el-subheading:dir(rtl),
.mn-page-view p.el.el-scene_heading:dir(rtl),
.mn-page-view p.el.el-general:dir(rtl),
.mn-page-view p.el.el-character:dir(rtl),
.mn-page-view p.el.el-parenthetical:dir(rtl),
.mn-page-view p.el.el-shot:dir(rtl),
.mn-page-view p.el.el-slug:dir(rtl),
.mn-page-view p.el.el-graphic:dir(rtl) {
  text-align: right;
}
.mn-page-view p.el.el-epigraph:dir(rtl),
.mn-page-view p.el.el-transition:dir(rtl) {
  text-align: left;
}
`;

export const RTL_REFLOW_CSS = `
.mn-reflow .mn-pages[data-script-dir="rtl"] p.el:not(.dual-l, .dual-r, .el-group),
.mn-reflow .mn-pages[data-script-dir="rtl"] del.el {
  margin-left: 0;
  margin-right: calc((var(--el-indent) - var(--el-slack-left)) * var(--geo-cell));
}
.mn-reflow .mn-pages[data-script-dir="rtl"] .mn-page-view {
  font-family: "Courier Prime", "Geeza Pro", "Noto Sans Arabic", "Arial", sans-serif;
  line-height: 1.75;
}
:lang(fa) .mn-reflow .mn-pages[data-script-dir="rtl"] .mn-page-view {
  font-family: "Courier Prime", "Vazirmatn Variable", "Geeza Pro", "Noto Sans Arabic", "Arial", sans-serif;
}
.mn-reflow .mn-pages[data-script-dir="rtl"][data-typography="book_serif"] .mn-page-view {
  font-family: "Source Serif 4", "Amiri", "Geeza Pro", "Traditional Arabic", serif;
  line-height: 1.75;
}
`;
