/* Draws a certificate from its picture and its record, and writes PDFs. Used by the portal and by the public page. No library. */
(function (root) {
  'use strict';
  var ready = null;
  function fonts() { return ready || (ready = Promise.all(['great-vibes', 'playfair-display', 'manrope'].map(function (f) { return new Promise(function (ok) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/npm/@fontsource/' + f + '/400.css'; l.onload = l.onerror = ok; document.head.appendChild(l); }); }))); }
  function image(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error('The picture could not be opened.')); }; i.src = src; }); }
  function wait(ms, p) { return Promise.race([p, new Promise(function (r) { setTimeout(r, ms); })]); }
  /** d: { w, h, boxes, img }, c: { id, name, type, program, role, issueDate, url } */
  function draw(cv, d, c, width) {
    var W = width || d.w, H = Math.round(W * d.h / d.w), B = d.boxes, need = ['name', 'number', 'text', 'date'].filter(function (k) { return B[k]; }).map(function (k) { return '20px "' + B[k].font + '"'; });
    return wait(4000, fonts().then(function () { return Promise.all(need.map(function (f) { return document.fonts.load(f, c.name || 'A').catch(function () {}); })); })).then(function () {
      cv.width = W; cv.height = H; var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(d.img, 0, 0, W, H);
      function put(k, t) { var b = B[k]; if (!b || !t) return; var s = b.size * W, room = (b.align === 'center' ? 2 * Math.min(b.x, 1 - b.x) : b.align === 'right' ? b.x : 1 - b.x) * W * .94; g.fillStyle = b.color; g.textAlign = b.align; g.textBaseline = 'middle'; do { g.font = s + 'px "' + b.font + '", Georgia, serif'; s *= .96; } while (g.measureText(t).width > room && s > 8); g.fillText(t, b.x * W, b.y * H); }
      put('name', c.name); put('text', [c.role, c.program].filter(Boolean).join(', ')); put('date', c.issueDate); put('number', c.id);
      if (B.qr) { var m = root.AuraQR.matrix(c.url || c.id), n = m.length + 6, z = Math.max(1, Math.floor(B.qr.size * W / n)), o = n * z, x = Math.round(B.qr.x * W - o / 2), y = Math.round(B.qr.y * H - o / 2); g.fillStyle = '#fff'; g.fillRect(x, y, o, o); g.fillStyle = '#000'; m.forEach(function (r, i) { r.forEach(function (v, j) { if (v) g.fillRect(x + (j + 3) * z, y + (i + 3) * z, z, z); }); }); }
      return cv; });
  }
  function bytes(cv) { var s = atob(cv.toDataURL('image/jpeg', .92).split(',')[1]), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return { jpg: a, w: cv.width, h: cv.height }; }
  /** A PDF with one picture on each page, A4 on its long or short side. */
  function pdf(pages) {
    var e = new TextEncoder(), out = [], at = [], len = 0; function add(x) { x = typeof x === 'string' ? e.encode(x) : x; out.push(x); len += x.length; } function obj(n, x) { at[n] = len; add(n + ' 0 obj\n' + x); }
    add('%PDF-1.4\n%\u00e2\u00e3\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>\nendobj\n'); obj(2, '<</Type/Pages/Count ' + pages.length + '/Kids[' + pages.map(function (p, i) { return (3 + i * 3) + ' 0 R'; }).join(' ') + ']>>\nendobj\n');
    pages.forEach(function (p, i) { var n = 3 + i * 3, w = p.w >= p.h ? 841.89 : 595.28, h = w * p.h / p.w, s = 'q ' + w.toFixed(2) + ' 0 0 ' + h.toFixed(2) + ' 0 0 cm /I Do Q'; obj(n, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + w.toFixed(2) + ' ' + h.toFixed(2) + ']/Resources<</XObject<</I ' + (n + 1) + ' 0 R>>>>/Contents ' + (n + 2) + ' 0 R>>\nendobj\n'); obj(n + 1, '<</Type/XObject/Subtype/Image/Width ' + p.w + '/Height ' + p.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + p.jpg.length + '>>\nstream\n'); add(p.jpg); add('\nendstream\nendobj\n'); obj(n + 2, '<</Length ' + s.length + '>>\nstream\n' + s + '\nendstream\nendobj\n'); });
    var x = len, N = 3 + pages.length * 3; add('xref\n0 ' + N + '\n0000000000 65535 f \n'); for (var i = 1; i < N; i++) add(('0000000000' + at[i]).slice(-10) + ' 00000 n \n'); add('trailer\n<</Size ' + N + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF'); return new Blob(out, { type: 'application/pdf' });
  }
  function save(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 30000); }
  /** A square picture for a digital badge. */
  function badge(c, logo) {
    var cv = document.createElement('canvas'), g = cv.getContext('2d'), y = 0; cv.width = cv.height = 800; g.fillStyle = '#fff'; g.fillRect(0, 0, 800, 800); g.fillStyle = '#0D6B4F'; g.fillRect(0, 0, 800, 18); g.fillRect(0, 782, 800, 18); g.strokeStyle = '#D3A129'; g.lineWidth = 4; g.strokeRect(34, 50, 732, 700); g.textAlign = 'center'; g.textBaseline = 'middle';
    function lines(t, size, font, max) { do { g.font = font.replace('$', size); var w = String(t).split(/\s+/), L = [''], i; for (i = 0; i < w.length; i++) { var x = (L[L.length - 1] + ' ' + w[i]).trim(); if (g.measureText(x).width > 640 && L[L.length - 1]) L.push(w[i]); else L[L.length - 1] = x; } size -= 2; } while (size > 14 && (L.length > max || L.some(function (l) { return g.measureText(l).width > 640; }))); return { L: L, h: size * 1.35 }; }
    function put(t, size, font, max, color, at) { if (!t) return; var r = lines(t, size, font, max); g.fillStyle = color; y = at - (r.L.length - 1) * r.h / 2; r.L.forEach(function (l) { g.fillText(l, 400, y); y += r.h; }); }
    if (logo) { var k = Math.min(420 / logo.width, 130 / logo.height); g.drawImage(logo, 400 - logo.width * k / 2, 150 - logo.height * k / 2, logo.width * k, logo.height * k); }
    put(c.type, 44, '700 $px Georgia, serif', 2, '#0D6B4F', 300); put(c.name, 58, '700 $px Georgia, serif', 2, '#11241C', 430); put((String(c.program || '').indexOf(c.role) === 0 ? [c.program] : [c.role, c.program]).filter(Boolean).join(', '), 30, '400 $px Georgia, serif', 3, '#44574F', 560); put([c.issueDate, c.id].filter(Boolean).join(' \u00b7 '), 24, '400 $px Georgia, serif', 1, '#44574F', 695); return cv;
  }
  function crc(a) { var c = -1, i, k; for (i = 0; i < a.length; i++) { c ^= a[i]; for (k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; } return (c ^ -1) >>> 0; }
  /** Puts the signed record into a PNG: a text part (iTXt) named "openbadgecredential", right after the first part (IHDR, always 33 bytes from the start). */
  function bake(png, jws) {
    var e = new TextEncoder(), body = e.encode('iTXtopenbadgecredential\0\0\0\0\0' + jws), out = new Uint8Array(png.length + body.length + 8), v = new DataView(out.buffer); if (png[1] !== 80 || png[2] !== 78 || png[3] !== 71) throw new Error('This is not a PNG.');
    out.set(png.subarray(0, 33)); v.setUint32(33, body.length - 4); out.set(body, 37); v.setUint32(37 + body.length, crc(body)); out.set(png.subarray(33), 41 + body.length); return out;
  }
  function pngOf(cv) { var s = atob(cv.toDataURL('image/png').split(',')[1]), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  root.AuraCert = { badge: badge, bake: bake, pngOf: pngOf, draw: draw, image: image, bytes: bytes, pdf: pdf, save: save, fonts: fonts };
})(window);
