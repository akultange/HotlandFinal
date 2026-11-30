/** The 18+ door as a place: see scene.js. run: comes alive, from the poster's own moment; open: "yes" (resolves once
 *  the picture has gone); stop: takes it away. */
export const ready: Promise<{ run(): void; open(): Promise<void>; stop(): void }>;
