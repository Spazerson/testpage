// Shared by the meadow and garden scenes: shapes with a pencil outline, and the paper and pencil texture laid over the whole picture
let n = 21;
const r = () => (n = n * 16807 % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * r();
const K = "#3a3226";
const P = (d, f = "none", w = 3, o = 1, s = K) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" opacity="${o}"/>`;
const L = (d, w = 1.5, o = .5, s = K) => P(d, "none", w, o, s);
const C = (x, y, rx, ry, f, w = 3, o = 1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${K}" stroke-width="${w}" opacity="${o}"/>`;
const at = (x, y, s, rot, art) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${art}</g>`;
// A grass blade from its foot (x, y) to its tip, bending on the way
const blade = (x, y, tx, ty, w, f, line = 2, o = 1) => { const mx = x + (tx - x) * .18, my = y + (ty - y) * .62; return P(`M${x - w} ${y}Q${mx - w * .8} ${my} ${tx} ${ty}Q${mx + w * .9} ${my + 8} ${x + w} ${y}Z`, f, line, o); };
const paint = (o, { paper, defs = "", ink = [.2, .14, .06], glow = [1, .94, .72], blot = [.5, .5, .2] }) => {
  const box = `x="0" y="0" width="100%" height="100%"`;
  const noise = (id, f, oct, seed, [a, b, c], k, off) => `<filter id="${id}" ${box}><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="${oct}" seed="${seed}"/><feColorMatrix values="0 0 0 0 ${a} 0 0 0 0 ${b} 0 0 0 0 ${c} 0 ${k} 0 0 ${off}"/></filter>`;
  document.getElementById("s").innerHTML = `<defs>${defs}
<filter id="wob" ${box}><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
${noise("hatch", ".012 .42", 3, 8, ink, 2.6, -1.15)}${noise("light", ".016 .5", 3, 31, glow, 2.6, -1.25)}${noise("grain", ".7", 2, 2, ink, 1.6, -.62)}${noise("blot", ".006", 4, 5, blot, 1.8, -.72)}</defs>
<rect width="1500" height="1000" fill="${paper}"/><rect width="1500" height="1000" filter="url(#blot)" opacity=".6"/><g filter="url(#wob)">${o}</g>
<g transform="rotate(-38 750 500)" opacity=".36"><rect x="-300" y="-500" width="2100" height="2000" filter="url(#hatch)"/></g>
<g transform="rotate(-38 750 500)" opacity=".34"><rect x="-300" y="-500" width="2100" height="2000" filter="url(#light)"/></g>
<rect width="1500" height="1000" filter="url(#grain)" opacity=".55"/>`;
};
