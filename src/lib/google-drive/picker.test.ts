import { expect, test } from "vitest";
import { readPickerData } from "./picker";

test.each([
  [{ action: "loaded" }, null],
  [{ action: "cancel" }, []],
  [{ action: "picked" }, []],
  [{ action: "picked", docs: [{ name: "Budget", url: "https://docs.google.com/x" }, { name: "no url" }] }, [{ name: "Budget", url: "https://docs.google.com/x" }]],
])("%j", (data, expected) => expect(readPickerData(data)).toEqual(expected));
