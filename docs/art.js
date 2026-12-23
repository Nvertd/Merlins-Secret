// Original line drawings on a 48 by 48 grid. .f shapes are soft fills behind the lines.
const f = d => `<path class="f" d="${d}"/>`, l = d => `<path d="${d}"/>`;
const g = (name, inside) => `<g class="${name}">${inside}</g>`; // parts that move on the home page
const ART = {
  // Characters
  merlin: g('hat', f('M28 5l9 27H11C16 24 20 12 28 5z') + l('M28 5l9 27H11C16 24 20 12 28 5zM24 17v7M20.5 20.500h7M31 26v.01')) + l('M5 36c8-5 30-5 38 0-9 6-29 6-38 0z') + g('spark', l('M40 10v5M37.500 12.500h5')),
  percival: f('M11 22a13 15 0 0 1 26 0v13l-13 8-13-8z') + l('M11 22a13 15 0 0 1 26 0v13l-13 8-13-8zM11 23h26M24 23v20M16 30h3M29 30h3M16 35h3M29 35h3') + l('M24 7c2-4 7-4 10-2-2 0-4 2-4 4'),
  knight: f('M24 5l16 5v13c0 10-6 16-16 20C14 39 8 33 8 23V10z') + l('M24 5l16 5v13c0 10-6 16-16 20C14 39 8 33 8 23V10z') + l('M14 27l10-9 10 9M14 34l10-9 10 9'),
  assassin: f('M20 18h8l-4 26z') + l('M20 18h8l-4 26zM14 18h20M24 18V8M20.500 6h7') + l('M24 24v8'),
  morgana: f('M10 27l-3-14 9 7 8-13 8 13 9-7-3 14z') + l('M10 27l-3-14 9 7 8-13 8 13 9-7-3 14zM10 32h28') + l('M27 37a4.500 4.500 0 1 0 3 6 4 4 0 0 1-3-6z'),
  mordred: f('M13 20h22v14l-11 9-11-9z') + l('M13 20h22v14l-11 9-11-9zM13 22C6 20 5 12 8 5c1 6 5 9 11 9M35 22c7-2 8-10 5-17-1 6-5 9-11 9M15 20c2-8 16-8 18 0') + l('M17 27l5 2M31 27l-5 2'),
  oberon: f('M16 24h16l-2 12-6 7-6-7z') + l('M16 24h16l-2 12-6 7-6-7zM18 24c0-6-9-5-10-15M12 17H6M32 24c0-6 9-5 10-15M36 17h6M15 20c1-4 0-8-1-12M33 20c-1-4 0-8 1-12') + l('M21 31v.01M27 31v.01'),
  traitor: f('M24 5l16 5v13c0 10-6 16-16 20C14 39 8 33 8 23V10z') + l('M22 6L8 10v13c0 9 5 15 13 19l3-10-5-6 6-8zM28 6l12 4v13c0 9-5 15-13 19l3-10-5-6 6-8z'),
  // The five quests: a ford, a gatehouse, a siege tower, a dark wood, a chapel
  quest0: f('M5 36V26C12 14 36 14 43 26v10h-8a11 11 0 0 0-22 0z') + l('M5 36V26C12 14 36 14 43 26v10h-8a11 11 0 0 0-22 0zM5 42q5-3 9.5 0t9.500 0 9.500 0 9.500 0'),
  quest1: f('M6 41V12h36v29H32V29a8 8 0 0 0-16 0v12z') + l('M6 41V12h36v29H32V29a8 8 0 0 0-16 0v12zM6 19h36M6 12V7h6v5M21 12V7h6v5M36 12V7h6v5'),
  quest2: f('M14 12h20l3 24H11z') + l('M14 12h20l3 24H11zM14 12V6M20.500 12V6M27.500 12V6M34 12V6M13 20h22M12 28h24') + l('M16 37a3.500 3.500 0 1 0 .01 0M32 37a3.500 3.500 0 1 0 .01 0'),
  quest3: f('M18 5l10 14h-5l8 12H5l8-12H8z') + l('M18 5l10 14h-5l8 12H5l8-12H8zM18 31v11M31 14l3-5 9 13h-5l6 10h-9M36 32v10M6 42h36'),
  quest4: f('M13 9h22c0 11-4 17-11 17S13 20 13 9z') + l('M13 9h22c0 11-4 17-11 17S13 20 13 9zM24 26v11M15 42c1-3 5-5 9-5s8 2 9 5zM14 13H7c0 6 4 9 9 9M34 13h7c0 6-4 9-9 9'),
};
export const artSvg = key => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ART[key].replace(/(\.\d)00/g, '$1')}</svg>`;
