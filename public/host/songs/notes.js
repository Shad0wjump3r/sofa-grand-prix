// Lead notes are written as "note:length", 0 is a rest.
export const notes = (text) => text.trim().split(/\s+/).flatMap((t) => {
  const [n, len = 1] = t.split(':').map(Number);
  return [[n, len], ...Array(len - 1).fill(null)];
});
