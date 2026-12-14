// Pix "copia e cola" (BR Code estático, padrão do Banco Central) e QR Code — sem integração externa.
const Pix = (() => {
  const limpa = (s, n) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 .\-@+_/]/g, '').trim().slice(0, n);
  const f = (id, v) => id + String(v.length).padStart(2, '0') + v;
  function crc16(s) {
    let c = 0xffff;
    for (let i = 0; i < s.length; i++) {
      c ^= s.charCodeAt(i) << 8;
      for (let k = 0; k < 8; k++) c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1;
      c &= 0xffff;
    }
    return c.toString(16).toUpperCase().padStart(4, '0');
  }
  function payload({ chave, nome, cidade, valor, txid, info }) {
    if (!chave) return '';
    let conta = f('00', 'br.gov.bcb.pix') + f('01', String(chave).trim());
    if (info) conta += f('02', limpa(info, 40));
    let p = f('00', '01') + f('26', conta) + f('52', '0000') + f('53', '986');
    if (+valor > 0) p += f('54', (+valor).toFixed(2));
    p += f('58', 'BR') + f('59', limpa(nome || 'RECEBEDOR', 25).toUpperCase()) + f('60', limpa(cidade || 'BRASIL', 15).toUpperCase());
    p += f('62', f('05', (limpa(txid, 25).replace(/[^A-Za-z0-9]/g, '') || '***')));
    p += '6304';
    return p + crc16(p);
  }
  function qrSVG(texto, px = 220) {
    if (!window.qrcode || !texto) return '';
    const q = window.qrcode(0, 'M'); q.addData(texto); q.make();
    const n = q.getModuleCount(), m = 2;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
    return `<svg viewBox="0 0 ${n + m * 2} ${n + m * 2}" width="${px}" height="${px}" role="img" aria-label="QR Code Pix" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  return { payload, qrSVG };
})();
window.Pix = Pix;
