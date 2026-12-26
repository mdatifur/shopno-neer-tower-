// Hold the tower and the open plan long enough for direct manipulation.
export function separation(t) {
  return Math.max(0, Math.min(1, (t - 0.15) / 0.32, (0.94 - t) / 0.24));
}
