// Turn arrows, drawn as lines so they stay sharp at any size.
const wrap = d => `<svg viewBox="0 0 48 48" fill="none" stroke="#eafaff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const flip = d => `<g transform="matrix(-1 0 0 1 48 0)">${d}</g>`;
const right = '<path d="M16 42V25a7 7 0 0 1 7-7h16"/><path d="M31 9l9 9-9 9"/>';
const slight = '<path d="M18 42V29c0-3 1-5 3-7L34 9"/><path d="M22 8h13v13"/>';
const sharp = '<path d="M14 42V13c0-3 3-4 5-2l17 19"/><path d="M37 16v15H22"/>';
const uturn = '<path d="M35 42V18a10.500 10.500 0 0 0-21 0v14"/><path d="M5 24l9 9 9-9"/>';
export const TURN = {
  straight: wrap('<path d="M24 42V8"/><path d="M12 19L24 7l12 12"/>'),
  right: wrap(right), left: wrap(flip(right)), 'slight right': wrap(slight), 'slight left': wrap(flip(slight)),
  'sharp right': wrap(sharp), 'sharp left': wrap(flip(sharp)), uturn: wrap(uturn),
  round: wrap('<circle cx="24" cy="19" r="9"/><path d="M24 43V28"/><path d="M33 19h9"/><path d="M38 13l5 6-5 6"/>'),
  arrive: wrap('<path d="M24 44S9 30 9 19a15 15 0 0 1 30 0c0 11-15 25-15 25z"/><circle cx="24" cy="19" r="4.500"/>'),
};
