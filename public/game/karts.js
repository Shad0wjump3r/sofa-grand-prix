// The three karts. Beginner is the measure; the others are faster but need more
// room in bends, slide more and suffer more beside the road.
export const KARTS = [
  { name: 'Beginner', note: 'Easy to steer', top: 1, push: 1, turn: 1, grip: 1, soft: 1 },
  { name: 'Pro', note: 'Faster', top: 1.11, push: 1.1, turn: 1, grip: 0.9, soft: 0.92 },
  { name: 'Expert', note: 'Formula car, fastest', top: 1.23, push: 1.3, turn: 1, grip: 0.8, soft: 0.76 },
];
export const kartOf = (n) => (Number.isInteger(n) && KARTS[n] ? n : 0);
