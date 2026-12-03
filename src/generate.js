const fs = require('node:fs/promises');
const path = require('node:path');
const PptxGenJS = require('pptxgenjs');
const sharp = require('sharp');
const content = require('./contenido.json');
const notes = require('./notas.json');
const { C, layout } = require('./layout');

const root = path.join(__dirname, '..');
const file = (...parts) => path.join(root, ...parts);
const inch = (px) => px / 96;
const pt = (px) => px * 0.75;
const escape = (value) => String(value).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const geom = (o) => ({
  x: inch(o.x), y: inch(o.y), w: inch(o.w), h: inch(o.h),
});

function renderPpt(pptx, slide, item, media) {
  const o = item;
  if (o.type === 'text') {
    const options = {
      ...geom(o), margin: 0, fontSize: pt(o.size), color: o.color,
      fontFace: o.serif ? 'Georgia' : 'Arial', bold: Boolean(o.bold),
      align: o.align || 'left', valign: o.valign || 'top', lineSpacingMultiple: 1.10,
      breakLine: false, lang: 'es-HN',
    };
    if (o.hyperlink) options.hyperlink = { url: o.hyperlink };
    slide.addText(o.value, options);
  } else if (o.type === 'image') {
    slide.addImage({ ...geom(o), data: media.get(o), altText: o.alt });
  } else if (o.type === 'line') {
    slide.addShape(pptx.ShapeType.line, {
      x: inch(Math.min(o.x, o.x2)), y: inch(Math.min(o.y, o.y2)),
      w: inch(Math.abs(o.x2 - o.x)), h: inch(Math.abs(o.y2 - o.y)),
      flipH: o.x2 < o.x, flipV: o.y2 < o.y,
      line: { color: o.color, width: 1.7, transparency: 100 - (o.opacity ?? 100),
        endArrowType: o.arrow ? 'triangle' : undefined },
    });
  } else if (o.type === 'table') {
    const rows = o.rows.map((row, i) => row.map(text => ({
      text, options: { fill: { color: i === 0 ? C.navy : i % 2 ? C.white : C.pale },
        color: i === 0 ? C.ivory : C.ink, bold: i === 0 },
    })));
    slide.addTable(rows, {
      x: inch(o.x), y: inch(o.y), w: inch(o.widths.reduce((a, b) => a + b, 0)),
      colW: o.widths.map(inch), rowH: inch(o.rowH), fontSize: pt(o.size),
      fontFace: 'Arial', margin: [3, 9, 3, 9], valign: 'mid', border: { type: 'none' },
      autoPage: false,
    });
  } else {
    slide.addShape(o.type === 'ellipse' ? pptx.ShapeType.ellipse : pptx.ShapeType.rect, {
      ...geom(o), fill: { color: o.fill, transparency: 100 - (o.opacity ?? 100) },
      line: o.stroke ? { color: o.stroke, width: 1.3 } : { transparency: 100 },
    });
  }
}

const position = ({ x, y, w, h }) => 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;';
function renderHtml(o) {
  if (o.type === 'text') {
    const styles = position(o) + 'font-size:' + o.size + 'px;color:#' + o.color + ';text-align:' + (o.align || 'left');
    const classes = ['text', o.serif && 'serif', o.bold && 'bold', o.valign === 'mid' && 'middle'].filter(Boolean).join(' ');
    const text = escape(o.value);
    const inner = o.hyperlink ? '<a href="' + escape(o.hyperlink) + '">' + text + '</a>' : text;
    return '<div class="' + classes + '" style="' + styles + '"><span>' + inner + '</span></div>';
  }
  if (o.type === 'image') {
    const src = o.src || 'assets/' + o.name + '.jpg';
    return '<img src="' + src + '" alt="' + escape(o.alt) + '" style="' + position(o) + '">';
  }
  if (o.type === 'line') {
    const length = Math.hypot(o.x2 - o.x, o.y2 - o.y);
    const degrees = Math.atan2(o.y2 - o.y, o.x2 - o.x) * 180 / Math.PI;
    return '<div aria-hidden="true" class="line' + (o.arrow ? ' arrow' : '') + '" style="' +
      position({ ...o, w: length, h: 2 }) + 'color:#' + o.color + ';opacity:' +
      (o.opacity ?? 100) / 100 + ';transform:rotate(' + degrees + 'deg)"></div>';
  }
  if (o.type === 'table') {
    const cols = o.widths.map(w => '<col style="width:' + w + 'px">').join('');
    const row = (cells, tag) => '<tr>' + cells.map(cell => '<' + tag + '>' + escape(cell) + '</' + tag + '>').join('') + '</tr>';
    return '<table style="' + position({ ...o, w: o.widths.reduce((a, b) => a + b, 0), h: o.rows.length * o.rowH }) +
      'font-size:' + o.size + 'px"><colgroup>' + cols + '</colgroup><thead>' + row(o.rows[0], 'th') +
      '</thead><tbody>' + o.rows.slice(1).map(cells => row(cells, 'td')).join('') + '</tbody></table>';
  }
  return '<div aria-hidden="true" class="shape ' + o.type + '" style="' + position(o) +
    'background:#' + o.fill + ';opacity:' + (o.opacity ?? 100) / 100 +
    (o.stroke ? ';border:2px solid #' + o.stroke : '') + '"></div>';
}

async function generate() {
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'ACADEMICA', width: inch(1280), height: inch(720) });
  pptx.layout = 'ACADEMICA';
  pptx.title = 'El problema del desarrollo y de la cultura ética';
  pptx.subject = 'Ética Profesional · Maestría en Economía y Finanzas';
  pptx.author = [...new Set(content.map(s => s.speaker))].join('; ');
  pptx.lang = 'es-HN';
  const sections = [];
  const media = new Map();

  for (const [index, data] of content.entries()) {
    const slide = pptx.addSlide();
    const items = layout(data);
    for (const item of items) {
      if (item.type === 'image') {
        const input = file(item.src || ('assets/' + item.name + '.jpg'));
        if (item.src) {
          const icon = path.basename(item.src, '.png');
          await fs.mkdir(path.dirname(input), { recursive: true });
          const svg = await fs.readFile(file('node_modules', 'lucide-static', 'icons', icon + '.svg'), 'utf8');
          await sharp(Buffer.from(svg.replaceAll('currentColor', '#' + C.green)))
            .resize(96, 96).png().toFile(input);
        }
        const rendered = await sharp(input).resize(Math.round(item.w * 1.35), Math.round(item.h * 1.35), {
          fit: 'cover', position: 'centre',
        }).png().toBuffer();
        media.set(item, 'image/png;base64,' + rendered.toString('base64'));
      }
      renderPpt(pptx, slide, item, media);
      media.delete(item);
    }
    const citation = data.blocks.find(block => /^\*\*Fuentes?:/.test(block))?.replace(/\*\*/g, '');
    slide.addNotes([
      data.speaker + ' · ' + data.time,
      notes[index],
      citation || (data.n === 1 ? 'Apertura del equipo.' :
        data.n >= 23 ? 'Referencias visibles en la diapositiva.' : 'Análisis del caso hipotético del grupo.'),
    ].join('\n'));
    sections.push('<section class="slide" id="diapositiva-' + data.n + '" aria-label="' +
      data.n + '. ' + escape(data.title) + '" hidden>' + items.map(renderHtml).join('\n') + '</section>');
  }

  await pptx.writeFile({ fileName: file('Presentacion_Etica.pptx'), compression: true });
  const pdf = '<a href="Presentacion_Etica.pdf" download>Descargar PDF</a>';
  const hasPdf = await fs.access(file('Presentacion_Etica.pdf')).then(() => true, () => false);
  const template = await fs.readFile(file('src', 'plantilla.html'), 'utf8');
  await fs.writeFile(file('index.html'), template.replace('<!-- SLIDES -->', sections.join('\n'))
    .replace('<!-- PDF -->', hasPdf ? pdf : '<!-- PDF -->'));
}

generate().catch(error => { console.error(error); process.exitCode = 1; });
