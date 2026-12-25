import axe from 'axe-core';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** For whole pages: axe walks every node, and a busy machine or CI needs more than Vitest's 5 s. */
export const AXE_PAGE_TIMEOUT = 30_000;

/**
 * Runs axe on a rendered host and returns "rule: selector" for every WCAG 2.2 AA
 * violation, so a failing test names the element. Tests only.
 *
 * jsdom has no layout and no colours, so two rules are off: contrast is checked
 * by scripts/check-contrast.mjs, target size by hand in a browser.
 */
export async function axeViolations(host: HTMLElement): Promise<string[]> {
  const { violations } = await axe.run(host, {
    runOnly: { type: 'tag', values: WCAG_22_AA },
    rules: { 'color-contrast': { enabled: false }, 'target-size': { enabled: false } }
  });

  return violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target.join(' ')}`));
}
