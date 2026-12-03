const fs = require('node:fs');
const path = require('node:path');

const C = {
  navy: '14263D', ivory: 'F6F4EE', gold: 'B39458', green: '386D63',
  ink: '344054', line: 'D8D4C7', white: 'FFFFFF', pale: 'E5EBE6', sand: 'EDE5D4',
};
const clean = (s) => s.replace(/\*\*/g, '').replace(/^# /gm, '').replace(/^- /gm, '');
const lines = (s) => clean(s).split('\n');
const photoExists = (name) => fs.existsSync(path.join(__dirname, '..', 'assets', name + '.jpg'));

function layout(slide) {
  const items = [];
  const { n, title, speaker } = slide;
  const b = slide.blocks.map(clean);
  const used = new Set();
  const add = (type, props) => items.push({ type, ...props });
  const text = (value, x, y, w, h, size = 23, options = {}) =>
    add('text', { value, x, y, w, h, size, color: C.ink, ...options });
  const t = (i, ...args) => { used.add(i); text(b[i], ...args); };
  const rect = (x, y, w, h, fill, options = {}) => add('rect', { x, y, w, h, fill, ...options });
  const circle = (x, y, w, h, fill, options = {}) => add('ellipse', { x, y, w, h, fill, ...options });
  const line = (x, y, x2, y2, options = {}) => add('line', { x, y, x2, y2, color: C.gold, ...options });
  const head = (i, x, y, w, h = 34, size = 27, options = {}) =>
    t(i, x, y, w, h, size, { serif: true, bold: true, color: C.navy, ...options });
  const intro = (i, y = 130, h = 75) => t(i, 64, y, 1152, h, 23);
  const closing = (i, y = 585, h = 67, options = {}) => {
    rect(64, y, 1152, h, C.pale);
    rect(64, y, 4, h, C.green);
    t(i, 82, y + 8, 1116, h - 15, 21, { color: C.navy, valign: 'mid', ...options });
  };
  const photo = (name, x, y, w, h, alt, fallback = true) => {
    if (photoExists(name)) add('image', { name, x, y, w, h, alt });
    else if (fallback) {
      rect(x, y, w, h, C.pale);
      for (let i = 0; i < 5; i++) line(x + 12, y + h - 12 - i * 12, x + w - 12, y + 12 + i * 6, { color: C.green, opacity: 32 });
    }
  };
  const icon = (name, x, y, size = 29) => add('image', {
    src: 'assets/iconos/' + name + '.png', x, y, w: size, h: size, alt: '',
  });
  const table = (i, x, y, widths, rowH, size) => {
    used.add(i);
    const rows = lines(b[i]).filter((_, j) => j !== 1)
      .map(row => row.slice(1, -1).split('|').map(cell => cell.trim()));
    add('table', { rows, x, y, widths, rowH, size });
  };
  const pair = (i, x, y, w, size = 26, color = C.navy) => {
    head(i, x, y, w, 36, size, { color });
    t(i + 1, x, y + 40, w, 65, 21);
  };
  const portrait = (name, i, x, y, w, h, details = 1) => {
    const has = photoExists(name);
    if (has) photo(name, x, y, 94, h, b[i]);
    else rect(x, y, 4, h, C.gold);
    const offset = has ? 112 : 18;
    head(i, x + offset, y + 4, w - offset, 34);
    t(i + 1, x + offset, y + 43, w - offset, details === 1 ? h - 43 : 28, 21,
      details === 1 ? {} : { bold: true, color: C.green });
    if (details === 2) t(i + 2, x + offset, y + 74, w - offset, h - 74, 21);
  };
  const grid = (start, count, cols, y, stepY, options = {}) => {
    const w = 1152 / cols;
    for (let j = 0; j < count; j++) {
      const x = 64 + j % cols * w;
      const top = y + Math.floor(j / cols) * stepY;
      line(x, top, x + w - 28, top, { color: C.gold });
      if (options.icons) icon(options.icons[j], x, top + 18, 26);
      const offset = options.icons ? 39 : 0;
      const width = w - 28 - offset;
      const heading = start + j * 2;
      const tall = options.tall ?? false;
      head(heading, x + offset, top + 17, width, tall ? 61 : 36, options.size ?? 26);
      t(heading + 1, x + offset, top + (tall ? 76 : 57), width, tall ? 101 : 72, 21);
    }
  };
  const labelList = (i) => { used.add(i); return lines(b[i]); };
  const dark = [1, 18, 24].includes(n);
  rect(0, 0, 1280, 720, dark ? C.navy : C.ivory);

  if (n > 1) {
    rect(64, 34, 39, 4, C.gold);
    const sentenceCase = title[0] + title.slice(1).toLocaleLowerCase('es');
    const displayTitle = sentenceCase.replace(/^¿(.)/, (_, initial) => '¿' + initial.toUpperCase())
      .replace('denis goulet', 'Denis Goulet');
    text(displayTitle, 64, 53, 1152, 66, title.length > 55 ? 42 : 46,
      { serif: true, color: dark ? C.ivory : C.navy });
  }

  switch (n) {
    case 1: {
      photo('desarrollo_urbano', 762, 0, 518, 665, 'Vista ilustrativa de una ciudad latinoamericana');
      rect(0, 0, 762, 665, C.navy);
      rect(64, 48, 46, 4, C.gold);
      t(0, 64, 71, 650, 30, 21, { color: C.ivory, bold: true });
      t(1, 64, 104, 650, 28, 19, { color: 'DFC38D' });
      t(2, 64, 150, 650, 176, 51, { serif: true, color: C.ivory });
      t(3, 64, 335, 630, 64, 26, { color: 'E6E8E7' });
      t(4, 64, 420, 630, 27, 19, { color: 'DFC38D', bold: true });
      t(5, 64, 452, 630, 133, 21, { color: C.ivory });
      t(6, 64, 610, 630, 31, 20, { color: C.ivory });
      break;
    }
    case 2:
      intro(0);
      ['prosperidad_economica', 'desigualdad_social'].forEach((name, j) => {
        const x = 64 + j * 586;
        photo(name, x, 228, 566, 244, b[1 + j * 2]);
        pair(1 + j * 2, x, 487, 550);
      });
      closing(5);
      break;
    case 3:
      intro(0);
      grid(1, 4, 2, 241, 147, { icons: ['trending-up', 'scale', 'book-open', 'users'] });
      closing(9);
      break;
    case 4:
      intro(0);
      line(75, 284, 1205, 284, { arrow: true });
      for (let j = 0; j < 4; j++) {
        const x = 64 + j * 290;
        circle(x + 8, 274, 20, 20, C.green);
        head(j * 2 + 1, x, 314, 265, 65, 26);
        t(j * 2 + 2, x, 387, 250, 122, 22);
      }
      closing(9);
      break;
    case 5:
      intro(0, 130, 62);
      portrait('amartya_sen', 1, 65, 209, 1140, 126);
      intro(3, 357, 56);
      grid(4, 3, 3, 438, 0, { icons: ['heart-pulse', 'graduation-cap', 'wallet'] });
      closing(10);
      break;
    case 6:
      intro(0);
      intro(1, 216, 45);
      for (let j = 0; j < 3; j++) {
        const x = 64 + j * 387;
        rect(x, 290, 356, 176, [C.sand, C.pale, C.sand][j]);
        icon(['target', 'settings', 'users'][j], x + 16, 306, 25);
        head(2 + j * 3, x + 51, 304, 290);
        t(3 + j * 3, x + 16, 347, 325, 55, 22, { color: C.green, bold: true });
        t(4 + j * 3, x + 16, 408, 325, 55, 20);
      }
      rect(64, 490, 1152, 145, C.navy);
      head(11, 83, 506, 1100, 32, 25, { color: C.ivory });
      t(12, 83, 546, 1100, 78, 22, { color: C.ivory });
      break;
    case 7:
      intro(0);
      ['louis_joseph_lebret', 'denis_goulet', 'david_crocker', 'amartya_sen'].forEach((name, j) =>
        portrait(name, 1 + 2 * j, 64 + (j % 2) * 587, 236 + Math.floor(j / 2) * 161, 555, 134));
      closing(9);
      break;
    case 8: {
      intro(0);
      const positions = [[221, 205], [137, 326], [304, 326]];
      positions.forEach(([x, y], j) => circle(x, y, 219, 219,
        [C.sand, 'D7E1ED', 'D4E3DC'][j], { stroke: [C.gold, C.navy, C.green][j], opacity: 67 }));
      const labels = [[250, 246], [155, 421], [332, 421]];
      labels.forEach(([x, y], j) => {
        const label = 1 + 3 * j;
        used.add(label);
        text(b[label].replace(' ', '\n'), x, y, 160, 54, 21, {
          serif: true, bold: true, color: C.navy, align: 'center',
        });
        t(2 + 3 * j, x, y + 55, 160, 32, 19, { align: 'center' });
        t(3 + 3 * j, 648, 234 + j * 104, 545, 74, 23);
        rect(628, 234 + j * 104, 4, 54, [C.gold, C.navy, C.green][j]);
      });
      rect(254, 365, 153, 37, C.ivory);
      text('Decisión integral', 254, 371, 153, 29, 18, { align: 'center', bold: true, color: C.navy });
      closing(10);
      break;
    }
    case 9:
      intro(0, 130, 64);
      portrait('aristoteles', 1, 64, 204, 550, 164, 2);
      portrait('immanuel_kant', 4, 654, 204, 550, 164, 2);
      line(64, 396, 1216, 396);
      intro(7, 418, 54);
      labelList(8).forEach((value, j) => {
        const x = 64 + j * 387;
        rect(x, 483, 355, 56, C.sand);
        icon(['heart-handshake', 'leaf', 'handshake'][j], x + 18, 498, 26);
        text(value, x + 46, 498, 296, 32, 22, { align: 'center', color: C.navy, bold: true });
      });
      closing(9);
      break;
    case 10:
      intro(0, 130, 60);
      intro(1, 198, 63);
      photo('cultura_organizacional', 835, 277, 381, 276, 'Equipo profesional en reunión');
      rect(64, 282, 710, 98, C.sand);
      pair(2, 79, 291, 670);
      line(90, 380, 90, 445, { arrow: true });
      t(4, 110, 401, 650, 30, 21, { color: C.green, bold: true });
      rect(64, 449, 710, 98, C.pale);
      pair(5, 79, 458, 670);
      closing(7, 578, 76);
      break;
    case 11:
      intro(0);
      grid(1, 6, 3, 230, 153, {
        size: 23, tall: true, icons: ['user', 'banknote', 'shopping-cart', 'scale', 'users', 'trees'],
      });
      closing(13);
      break;
    case 12:
      intro(0, 130, 58);
      intro(1, 192, 63);
      photo('hospital_ilustrativo', 64, 269, 428, 267, 'Ilustración de un hospital inconcluso');
      rect(64, 509, 428, 29, C.navy);
      text('Imagen ilustrativa del ejemplo hipotético', 78, 514, 400, 23, 16, { color: C.ivory });
      [2, 4, 6].forEach((i, j) => {
        const x = 520 + 236 * j;
        rect(x, 348, 222, 104, C.pale);
        icon(['banknote', 'hospital', 'heart-pulse'][j], x + 97, 360, 28);
        head(i, x + 8, 395, 206, 55, 22, { align: 'center' });
        if (j < 2) { used.add(i + 1); line(x + 223, 401, x + 234, 401, { arrow: true }); }
      });
      closing(7);
      break;
    case 13:
      intro(0, 130, 62);
      intro(1, 199, 61);
      for (let j = 0; j < 3; j++) {
        const width = 970 - 174 * j;
        const x = 640 - width / 2;
        const y = 476 - 73 * j;
        rect(x, y, width, 65, [C.navy, '2D526E', C.green][j]);
        head(2 + j * 2, x + 14, y + 7, width - 28, 28, 23, { color: C.ivory, align: 'center' });
        t(3 + j * 2, x + 14, y + 35, width - 28, 26, 20, { color: C.ivory, align: 'center' });
      }
      closing(8);
      break;
    case 14:
      intro(0, 130, 61);
      intro(1, 194, 69);
      table(2, 64, 279, [457, 695], 44, 23);
      closing(3, 573, 70, { bold: true });
      break;
    case 15: {
      intro(0);
      const nodes = [[446, 216], [64, 441], [835, 441]];
      nodes.forEach(([x, y]) => line(x + 190, y + 51, 640, 386));
      nodes.forEach(([x, y], j) => {
        rect(x, y, 380, 104, [C.sand, C.pale, C.pale][j]);
        head(j * 2 + 1, x + 10, y + 10, 360, 36, 27, { align: 'center' });
        t(j * 2 + 2, x + 12, y + 53, 356, 47, 21, { align: 'center' });
      });
      rect(503, 361, 274, 56, C.green);
      text('Desarrollo ético', 515, 374, 250, 35, 25, { serif: true, color: C.ivory, align: 'center' });
      closing(7);
      break;
    }
    case 16:
      intro(0, 130, 62);
      intro(1, 198, 57);
      photo('analista_financiero', 735, 262, 481, 276, 'Profesional examinando información financiera');
      labelList(2).forEach((value, j) => {
        const y = 266 + 53 * j;
        icon(['chart-line', 'file-check', 'scale', 'shield-alert', 'users'][j], 66, y + 4, 24);
        text(value, 103, y + 1, 607, 39, 23);
        line(64, y + 44, 701, y + 44, { color: C.line });
      });
      closing(3, 578, 76);
      break;
    case 17:
      intro(0, 130, 51);
      intro(1, 194, 66);
      ['economica', 'social', 'ambiental'].forEach((name, j) => {
        const x = 64 + j * 388;
        photo('sostenibilidad_' + name, x, 269, 376, 139, b[2 + j * 2]);
        pair(2 + j * 2, x, 419, 366);
      });
      intro(8, 518, 62);
      closing(9, 589, 63, { bold: true });
      break;
    case 18: {
      const light = { color: C.ivory };
      t(0, 64, 130, 1152, 67, 23, light);
      t(1, 64, 199, 1152, 35, 22, light);
      photo('proyecto_industrial', 671, 248, 545, 259, 'Ilustración de una industria próxima a un río y una comunidad');
      rect(671, 479, 545, 28, C.navy);
      text('Imagen ilustrativa del caso hipotético', 681, 483, 525, 24, 16, light);
      for (let j = 0; j < 4; j++) {
        const x = 64 + j % 2 * 301;
        const y = 249 + Math.floor(j / 2) * 133;
        line(x, y, x + 278, y);
        t(2 + j * 2, x, y + 67, 275, 55, 21, light);
        t(3 + j * 2, x, y + 12, 284, 55, 36, { serif: true, color: 'DFC38D' });
      }
      t(10, 64, 528, 1152, 66, 23, light);
      t(11, 64, 614, 1152, 36, 22, { color: 'DFC38D', bold: true });
      break;
    }
    case 19: {
      intro(0, 130, 42);
      intro(1, 179, 65);
      t(3, 64, 242, 520, 31, 20, { bold: true, color: C.green });
      const parties = labelList(4);
      const positions = [[499, 250], [901, 303], [98, 303], [98, 434], [901, 434], [499, 478]];
      positions.forEach(([x, y]) => line(x + 141, y + 22, 640, 385));
      positions.forEach(([x, y], j) => {
        rect(x, y, 282, 44, C.sand);
        text(parties[j], x + 8, y + 9, 266, 32, 21, { align: 'center', color: C.navy });
      });
      rect(471, 356, 338, 58, C.green);
      head(2, 474, 367, 332, 43, 21, { color: C.ivory, align: 'center', valign: 'mid' });
      t(5, 64, 539, 1152, 45, 21);
      closing(6, 590, 65, { bold: true });
      break;
    }
    case 20:
      intro(0);
      for (let j = 0; j < 3; j++) {
        const x = 64 + j * 387;
        rect(x, 239, 365, 310, C.white);
        rect(x, 239, 365, 5, C.gold);
        icon(['circle-check', 'circle-x', 'clipboard-check'][j], x + 16, 262, 26);
        head(1 + 3 * j, x + 16, 298, 330, 59, 26);
        t(2 + 3 * j, x + 16, 366, 330, 66, 22);
        line(x + 16, 437, x + 349, 437, { color: C.line });
        t(3 + 3 * j, x + 16, 449, 330, 89, 22);
      }
      closing(10);
      break;
    case 21:
      intro(0);
      table(1, 64, 219, [130, 399], 62, 21);
      head(2, 628, 219, 588, 60, 27);
      t(3, 628, 282, 588, 58, 22);
      labelList(4).forEach((value, j) => {
        const y = 350 + j * 36;
        text(value, 628, y, 588, j === 4 ? 58 : 35, 21);
      });
      closing(5, 553, 58);
      t(6, 64, 625, 1152, 36, 21, { bold: true, color: C.navy });
      break;
    case 22:
      intro(0, 130, 61);
      intro(1, 197, 62);
      grid(2, 3, 3, 284, 0, { size: 24, tall: true, icons: ['trending-up', 'handshake', 'scale'] });
      rect(64, 480, 1152, 165, C.green);
      t(8, 88, 498, 1104, 130, 34, { serif: true, color: C.ivory, valign: 'mid' });
      break;
    case 23:
      head(0, 64, 160, 1152, 44, 29);
      intro(1, 218, 66);
      t(2, 64, 285, 1152, 38, 21, { color: C.green, hyperlink: b[2] });
      intro(3, 332, 61);
      line(64, 406, 1216, 406);
      head(4, 64, 439, 1152, 44, 29);
      intro(5, 495, 66);
      intro(6, 567, 65);
      break;
    case 24: {
      const light = { color: C.ivory };
      head(0, 64, 139, 1152, 42, 27, { color: 'DFC38D' });
      t(1, 64, 184, 1152, 65, 23, light);
      t(2, 64, 251, 1152, 35, 20, { color: 'DFC38D', hyperlink: b[2] });
      line(64, 304, 1216, 304);
      head(3, 64, 326, 1152, 43, 27, { color: 'DFC38D' });
      t(4, 64, 378, 1152, 80, 23, light);
      t(5, 64, 502, 1152, 90, 60, { serif: true, ...light });
      t(6, 66, 608, 1150, 39, 26, light);
      break;
    }
    default:
      throw new Error('Diapositiva fuera del guion: ' + n);
  }

  const source = b.findIndex(value => /^Fuentes?:/.test(value));
  const footer = dark ? 'C3C9CF' : C.ink;
  line(64, 669, 1216, 669, { color: dark ? C.gold : C.line });
  text(speaker, 64, 681, 390, 25, 16, { color: footer });
  if (source !== -1) t(source, 414, 681, 744, 26, 15, { color: footer, align: 'right' });
  text(String(n).padStart(2, '0') + ' / 24', 1164, 681, 52, 25, 15, { color: footer, align: 'right' });
  if (used.size !== b.length) {
    throw new Error('Bloques sin colocar en la diapositiva ' + n + ': ' +
      b.map((value, index) => used.has(index) ? null : index + ' ' + value).filter(Boolean).join(', '));
  }
  return items;
}

module.exports = { C, layout };
