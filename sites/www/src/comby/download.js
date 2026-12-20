import { illustration } from './render.js';

// Paint just the SVG primitives emitted by geometry.js. Loading the drawing as
// an image would require allowing blob: or data: images in the site's policy.
function paint(context, node) {
  const get = (name) => node.getAttribute(name);
  const n = (name) => Number(get(name));
  const tag = node.localName;
  if (tag === 'clipPath') return;
  context.save();
  const matrix = node.transform.baseVal.consolidate()?.matrix;
  if (matrix) context.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
  if (tag === 'g') {
    if (get('clip-path')) {
      const id = get('clip-path').slice(5, -1);
      const shape = node.ownerDocument.getElementById(id).firstElementChild;
      context.clip(new Path2D(shape.getAttribute('d')));
    }
    for (const child of node.children) paint(context, child);
  } else {
    const path = new Path2D(get('d') ?? '');
    if (tag === 'rect') path.roundRect(n('x'), n('y'), n('width'), n('height'), n('rx'));
    if (tag === 'circle') path.arc(n('cx'), n('cy'), n('r'), 0, Math.PI * 2);
    if (get('fill') !== 'none') {
      context.fillStyle = get('fill');
      context.fill(path, get('fill-rule') ?? 'nonzero');
    }
    if (get('stroke')) {
      context.lineJoin = context.lineCap = 'round';
      context.lineWidth = n('stroke-width');
      context.strokeStyle = get('stroke');
      context.stroke(path);
    }
  }
  context.restore();
}
async function rasterize(svg, size) {
  const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  context.scale(size / 128, size / 128);
  for (const child of root.children) paint(context, child);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed')))),
  );
}
export async function download(look, format, transparent) {
  const svg = illustration(look, 'comby', 1024, transparent);
  const vector = format === 'svg';
  const file = vector
    ? new Blob([svg], { type: 'image/svg+xml' })
    : await rasterize(svg, Number(format));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = vector ? 'comby.svg' : 'comby-' + format + '.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
