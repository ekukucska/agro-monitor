"use client";

import { useId, useRef } from "react";
import { terms, type Term } from "@/lib/terms";

const WIDTH = 288;
const MARGIN = 16; // smallest distance to the edge of the screen
const GAP = 4;

// A small ⓘ button that explains a term. The browser's own popover opens it
// and closes it on Escape or a click elsewhere.
export default function InfoButton({ term }: { term: Term }) {
  const id = useId();
  const popoverRef = useRef<HTMLSpanElement>(null);
  const { name, meaning } = terms[term];

  // Runs just before the browser opens the popover. Puts it under the button,
  // or above it in the lower half of the screen, and never past the edges.
  function placePopover(button: HTMLButtonElement) {
    const box = button.getBoundingClientRect();
    const screenWidth = document.documentElement.clientWidth;
    const width = Math.min(WIDTH, screenWidth - 2 * MARGIN);
    const left = Math.min(box.left, screenWidth - MARGIN - width);
    const above = box.top > window.innerHeight / 2;

    const { style } = popoverRef.current!;
    style.width = `${width}px`;
    style.left = `${Math.max(MARGIN, left) + window.scrollX}px`;
    style.top = `${(above ? box.top - GAP : box.bottom + GAP) + window.scrollY}px`;
    style.transform = above ? "translateY(-100%)" : "none";
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        onClick={(event) => placePopover(event.currentTarget)}
        aria-label={`What does ${name} mean?`}
        className="-my-1 inline-flex size-6 cursor-pointer items-center justify-center rounded-full align-middle text-base font-normal text-green-800 hover:bg-green-100"
      >
        <span aria-hidden="true">ⓘ</span>
      </button>
      {/* Spans, because this also sits inside headings of tables and lists. */}
      <span
        id={id}
        ref={popoverRef}
        popover="auto"
        className="absolute right-auto bottom-auto rounded border border-gray-400 bg-white p-3 text-left text-sm font-normal text-gray-900 shadow-lg"
      >
        <strong className="block">{name}</strong>
        {meaning}
      </span>
    </>
  );
}
