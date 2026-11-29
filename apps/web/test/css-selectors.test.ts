import { expect, test } from "bun:test";
import { rewriteGroupHasSelectors } from "../src/build/css-selectors.ts";

test("rewrites Tailwind v4 group-has :is / -webkit-any / -moz-any rules to ancestor-first form", () => {
  const input = [
    "@layer utilities{",
    ".group-has-data-horizontal\\/field\\:text-balance:is(:where(.group\\/field):has(:where([data-orientation=horizontal])) *){text-wrap:balance}",
    ".group-has-\\[\\:focus-visible\\]\\/field-label\\:not-data-checked\\:border-input:-webkit-any(:where(.group\\/field-label):has(:focus-visible) *):not(:-webkit-any(:where([data-state=checked]),:where([data-checked]:not([data-checked=false])))){border-color:var(--input)}",
    ".group-has-\\[\\:focus-visible\\]\\/field-label\\:not-data-checked\\:border-input:-moz-any(:where(.group\\/field-label):has(:focus-visible) *):not(:-moz-any(:where([data-state=checked]),:where([data-checked]:not([data-checked=false])))){border-color:var(--input)}",
    ".group-has-\\[\\:focus-visible\\]\\/field-label\\:data-checked\\:border-primary:is(:where(.group\\/field-label):has(:focus-visible) *):where([data-state=checked]){border-color:var(--primary)}",
    "}",
  ].join("");

  expect(rewriteGroupHasSelectors(input)).toBe(
    [
      "@layer utilities{",
      ":where(.group\\/field):has(:where([data-orientation=horizontal])) .group-has-data-horizontal\\/field\\:text-balance{text-wrap:balance}",
      ":where(.group\\/field-label):has(:focus-visible) .group-has-\\[\\:focus-visible\\]\\/field-label\\:not-data-checked\\:border-input:not(:-webkit-any(:where([data-state=checked]),:where([data-checked]:not([data-checked=false])))){border-color:var(--input)}",
      ":where(.group\\/field-label):has(:focus-visible) .group-has-\\[\\:focus-visible\\]\\/field-label\\:not-data-checked\\:border-input:not(:-moz-any(:where([data-state=checked]),:where([data-checked]:not([data-checked=false])))){border-color:var(--input)}",
      ":where(.group\\/field-label):has(:focus-visible) .group-has-\\[\\:focus-visible\\]\\/field-label\\:data-checked\\:border-primary:where([data-state=checked]){border-color:var(--primary)}",
      "}",
    ].join(""),
  );
});

test("preserves chained non-has :is(...) inside @media and leaves non-matching rules untouched", () => {
  const input = [
    "@media (min-width:40rem){",
    ".sm\\:col-start-2:is(:where(.group\\/dlg)[data-size=default] *):is(:where(.group\\/dlg):has([data-slot=media]) *){grid-column-start:2}",
    "}",
    ".keep:has(>input){padding:0}",
    ".parent .child:is(:where(.group\\/x):has(a) *){color:red}",
    ".a:is(:where(.g):has(b) *),.c{display:block}",
    ".quoted::after{content:'.x:is(:where(.g):has(a) *){color:blue}'}",
  ].join("");

  expect(rewriteGroupHasSelectors(input)).toBe(
    [
      "@media (min-width:40rem){",
      ":where(.group\\/dlg):has([data-slot=media]) .sm\\:col-start-2:is(:where(.group\\/dlg)[data-size=default] *){grid-column-start:2}",
      "}",
      ".keep:has(>input){padding:0}",
      ".parent .child:is(:where(.group\\/x):has(a) *){color:red}",
      ":where(.g):has(b) .a,.c{display:block}",
      ".quoted::after{content:'.x:is(:where(.g):has(a) *){color:blue}'}",
    ].join(""),
  );
});
