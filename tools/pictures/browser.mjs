// The browser the tools here and the tests work with: the Chrome installed on this machine (playwright-core brings none
// of its own). CHROME: its path, where it isn't found by itself.
import { chromium } from 'playwright-core';

/** WebGL (scripts/inkdraw.ts) without a graphics card, slowly. */
export const SOFTWARE = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

export const openBrowser = (args = []) =>
  chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    args: ['--hide-scrollbars', ...args],
  });
