/** Las copias entre sets conservan la identidad del clip efectivo. */
export function claveClip(clip: string): string {
  return clip.replace(/^.*#/, "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^CELEBRATION3$/, "CHEER");
}
