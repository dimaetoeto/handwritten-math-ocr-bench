// Draws a few formulas and one plain figure, so that the benchmark can be tried without your own pictures.
// This is a typeface, not handwriting: the scores say nothing about real notes.
import fs from 'node:fs';
import sharp from 'sharp';

const text = (body) => `<text x="20" y="75" font-family="Times New Roman, serif" font-style="italic" font-size="52">${body}</text>`;
const up = (s) => `<tspan dy="-20" font-size="34">${s}</tspan><tspan dy="20" font-size="52">&#8203;</tspan>`;
const items = [
  ['linear.png', 'x + 3 = 7', text('x + 3 = 7')],
  ['power.png', 'x^{2} = 9', text(`x${up('2')} = 9`)],
  ['inequality.png', '2x - 1 > 5', text('2x - 1 &gt; 5')],
  ['triangle.png', null, '<path d="M40 100 L200 20 L330 100 Z" fill="none" stroke="black" stroke-width="4"/>'],
];
fs.mkdirSync('samples', {recursive: true});
for (const [file, , body] of items) await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="380" height="120"><rect width="380" height="120" fill="white"/>${body}</svg>`)).png().toFile(`samples/${file}`);
fs.writeFileSync('samples/manifest.json', JSON.stringify(items.map(([file, latex]) => ({file, latex})), null, 2));
console.log(`${items.length} pictures in samples/`);
