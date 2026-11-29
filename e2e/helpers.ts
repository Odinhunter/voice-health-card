import { expect, type Page } from "@playwright/test";

/** Fails the test on any Content-Security-Policy violation or page error. */
export function watchForErrors(page: Page): () => void {
  const problems: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && /Content Security Policy|Refused to/i.test(msg.text())) problems.push(msg.text());
  });
  page.on("pageerror", (err) => problems.push(err.message));
  return () => expect(problems, problems.join("\n")).toEqual([]);
}
