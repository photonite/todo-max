import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Checkbox } from "./checkbox";
import { Mark } from "./wordmark";

// The CSS shows and hides these parts, so the drawings must keep them when the art is imported again.
test("the checkbox drawing has the parts its checked state shows", () => {
  const html = renderToStaticMarkup(<Checkbox aria-label="done" />);
  for (const part of ["tick", "box", "check-shadow"]) expect(html).toContain(`class="${part}"`);
  expect(html).toContain('type="checkbox"');
});

test("the mark has a smile and a bar to turn into a plus", () => {
  const html = renderToStaticMarkup(<Mark className="size-9" morph plus />);
  expect(html).toContain('class="mark-smile"');
  expect(html).toContain('class="mark-bar"');
  expect(html).toContain('data-plus="true"');
});
