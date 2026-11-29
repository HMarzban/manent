import { paginate, profileFor } from "@manent/pagination";
import type { Pagination } from "@manent/pagination";
import { block } from "@manent/pagination/testing";
import { withDom } from "@manent/testkit/dom";
import { expect, test } from "bun:test";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { PageTiles } from "../src/send/page-tiles.tsx";

withDom();

const SCREENPLAY = profileFor("screenplay");
if (SCREENPLAY === null) throw new TypeError("no screenplay profile");

const twoPages = (): Pagination =>
  paginate(
    [
      block("action", "Page one action."),
      block("page_break", ""),
      block("action", "Page two action."),
    ],
    SCREENPLAY,
  );

test("PageTiles draws custom header and footer furniture on preview sheets", () => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  try {
    act(() => {
      root.render(
        <PageTiles
          p={twoPages()}
          furniture={{
            title: "The Lamp Room",
            header: {
              left: { kind: "none" },
              center: { kind: "title" },
              right: { kind: "page_of_total" },
              firstPage: false,
              rule: false,
            },
          }}
        />,
      );
    });
    const tiles = [...host.querySelectorAll(".mn-tile")];
    expect(tiles).toHaveLength(2);
    expect(tiles[1]?.textContent).toContain("The Lamp Room");
    expect(tiles[1]?.textContent).toContain("2 of 2");
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});
