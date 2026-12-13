/** The 18+ door as a place: see scene.js. run: comes alive, from the poster's own moment; fly: the flight in to the door
 *  after the key (resolves as the camera comes to rest before it); open: the door opens (resolves once the picture has
 *  gone); stop: takes it away. */
export const ready: Promise<{ run(): void; fly(kind?: 'straight' | 'crane', seconds?: number): Promise<void>; open(): Promise<void>; stop(): void }>;
