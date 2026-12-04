// Cổng chào lễ hội đua bò tại vạch xuất phát kiêm vạch đích. Một khung chung cho mọi cảnh (trụ, xà, biển chính, mái
// cong, hai cánh XUẤT PHÁT / VỀ ĐÍCH ở cùng kích thước và chỗ đặt), mỗi cảnh một bộ chất liệu, hoa văn và vật trang trí
// đỉnh mái riêng. Dựng hoàn toàn bằng code, không dùng mô hình tải về.
//
// Toạ độ riêng của cổng: x ngang đường (đường rộng ±halfW), y lên trên, hai mặt cổng nhìn ra ±z. Các mốc cao độ giữ cho
// máy quay vạch đích (đặt 10 m sau cổng, cao 4,2 m) nhìn thấy đàn bò qua khoảng trống dưới biển: mép dưới biển chính
// không thấp hơn 4,45 m.
import * as THREE from 'three';

const SIGN_Y = 5.35, SIGN_H = 1.8, SIGN_W = 11.6;   // biển chính: mép dưới 4,45 m
const ROOF_Y = 6.7;                                 // chân mái chính
const WING_X = 9.3, WING_H = 4.3;                   // cánh hai bên: tâm và chiều cao trụ

// Bộ nhận diện từng cảnh. Màu: đỏ sơn mài, vàng cổ, gỗ nâu, kem ngà, điểm xanh lá; tránh màu neon và nhựa bóng
const STYLES = {
  // Bảy Núi An Giang: cổng đậm chất lễ hội đua bò Bảy Núi nhất, nét Khmer Nam Bộ rõ: mái hai tầng dốc, chóp tháp nhiều
  // tầng, đuôi mái cong vút như rắn thần Naga, hoa văn lửa Khmer trên trụ, mặt trống đồng và đầu bò trên biển
  angiang: {
    sub: 'BẢY NÚI · AN GIANG', pillar: 0x9c1b14, pillarPat: 'khmer', base: 0xb8a888, wood: 0x4a2a18,
    tile: 0xb4452a, tileEdge: 0x2f6b3a, signBg: ['#a31a12', '#6e0d08'], signText: '#ffd76a', medal: 'drum',
    roof: { rise: 2.1, curl: 1.25, depth: 2.5 }, upper: { rise: 1.5, curl: 1.0, depth: 1.6, len: 9.5, y: 1.3 },
    finial: 'naga', crest: 'spire', wingTop: 'buffalo', round: false,
  },
  // Cầu Rồng Đà Nẵng: kiến trúc truyền thống gọn nét hiện đại, mái lưu ly vàng, hai rồng vàng chầu ngọc trên nóc,
  // đầu đao cuộn như đuôi rồng; không chép lại cây cầu
  danang: {
    sub: 'CẦU RỒNG · ĐÀ NẴNG', pillar: 0xa3150f, pillarPat: 'bands', base: 0x8f959c, wood: 0x5a1a12,
    tile: 0xc9962c, tileEdge: 0x8a1a12, signBg: ['#b0170f', '#6a0b07'], signText: '#ffe08a', medal: 'dragon',
    roof: { rise: 1.6, curl: 1.4, depth: 2.4 }, upper: { rise: 1.1, curl: 1.0, depth: 1.5, len: 10.5, y: 1.0 },
    finial: 'swirl', crest: 'dragons', wingTop: 'pearl', round: false,
  },
  // Thung lũng núi (cảnh núi có lâu đài, cầu mây): gỗ tự nhiên trên chân đá, vàng cổ, mái ngói gỗ cong nhẹ, sen và mây
  // cuộn; thanh thoát, không rườm rà
  nui: {
    sub: 'THUNG LŨNG NÚI', pillar: 0x7a4f2c, pillarPat: 'wood', base: 0x9a968c, wood: 0x5c3a22,
    tile: 0x5a3b28, tileEdge: 0xb8913f, signBg: ['#4a2c18', '#2a170b'], signText: '#e8c56a', medal: 'lotus',
    roof: { rise: 1.7, curl: 0.95, depth: 2.6 }, upper: { rise: 1.1, curl: 0.7, depth: 1.5, len: 8.5, y: 1.0 },
    finial: 'cloud', crest: 'lotus', wingTop: 'lotus', round: true,
  },
  // Phố cổ ven biển: trụ tường vàng nghệ kiểu phố Hội, ngói âm dương nâu rêu, biển hoành phi sơn then chữ vàng, đèn lồng
  // lụa treo dưới hai cánh
  bien: {
    sub: 'PHỐ CỔ VEN BIỂN', pillar: 0xd8a940, pillarPat: 'plaster', base: 0x8c7b62, wood: 0x4a2c1a,
    tile: 0x6e4a33, tileEdge: 0x3d5a36, signBg: ['#2a1a10', '#150c06'], signText: '#f2c95a', medal: 'drum',
    roof: { rise: 1.5, curl: 0.8, depth: 2.4 }, upper: null,
    finial: 'cloud', crest: 'gourd', wingTop: 'lantern', round: false,
  },
  // Sài Gòn: trụ đá kem kiểu phố Pháp đỡ mái đỏ truyền thống, đèn ông sao trên hai cánh
  thanhpho: {
    sub: 'SÀI GÒN', pillar: 0xe8dcc2, pillarPat: 'stone', base: 0xb8ad98, wood: 0x6a1c12,
    tile: 0x9a2418, tileEdge: 0xc9962c, signBg: ['#b0170f', '#6a0b07'], signText: '#ffd76a', medal: 'drum',
    roof: { rise: 1.6, curl: 1.0, depth: 2.4 }, upper: null,
    finial: 'swirl', crest: 'gourd', wingTop: 'star', round: false,
  },
};

function canvasTexture(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { tex: t, redraw: () => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; } };
}

// ---------- Hoa văn vẽ bằng canvas ----------
// Mặt trống đồng Đông Sơn: ngôi sao nhiều cánh giữa, các vành tròn đồng tâm xen vành răng cưa tam giác
function drawDrum(g, cx, cy, r, gold, dark) {
  g.save(); g.translate(cx, cy);
  g.fillStyle = dark; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = gold; g.fillStyle = gold;
  const ring = (rr, lw) => { g.lineWidth = lw; g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke(); };
  ring(r * 0.96, r * 0.06); ring(r * 0.78, r * 0.03); ring(r * 0.52, r * 0.03);
  // vành răng cưa giữa hai vành
  const teeth = 28;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2, b = ((i + 0.5) / teeth) * Math.PI * 2;
    g.beginPath(); g.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); g.lineTo(Math.cos(b) * r * 0.75, Math.sin(b) * r * 0.75);
    g.lineTo(Math.cos(a + (Math.PI * 2) / teeth) * r * 0.55, Math.sin(a + (Math.PI * 2) / teeth) * r * 0.55); g.fill();
  }
  // chim lạc cách điệu: các vạch chéo ở vành ngoài
  g.lineWidth = r * 0.025;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); g.lineTo(Math.cos(a + 0.12) * r * 0.93, Math.sin(a + 0.12) * r * 0.93); g.stroke(); }
  // ngôi sao 12 cánh
  g.beginPath();
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.16 : r * 0.46; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); g.fill();
  g.restore();
}
// Đầu bò cách điệu (mặt trước): mặt hình khiên, sừng trâu cong lưỡi liềm, mõm tròn
function drawBuffalo(g, cx, cy, r, gold, dark) {
  g.save(); g.translate(cx, cy); g.fillStyle = gold; g.strokeStyle = gold;
  g.lineWidth = r * 0.16; g.lineCap = 'round';
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.25, -r * 0.35); g.quadraticCurveTo(s * r * 1.05, -r * 0.55, s * r * 0.85, -r * 1.0); g.stroke(); }
  g.beginPath(); g.moveTo(-r * 0.42, -r * 0.45); g.quadraticCurveTo(0, -r * 0.62, r * 0.42, -r * 0.45); g.lineTo(r * 0.3, r * 0.35);
  g.quadraticCurveTo(0, r * 0.62, -r * 0.3, r * 0.35); g.closePath(); g.fill();
  g.fillStyle = dark;
  for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * 0.2, -r * 0.18, r * 0.07, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(s * r * 0.11, r * 0.32, r * 0.05, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
// Hoa sen nở nhìn nghiêng: cánh nhọn xếp quạt
function drawLotus(g, cx, cy, r, gold) {
  g.save(); g.translate(cx, cy); g.fillStyle = gold;
  for (const [a, k] of [[-1.15, 0.7], [-0.6, 0.88], [0, 1], [0.6, 0.88], [1.15, 0.7]]) {
    g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, r * 0.35); g.quadraticCurveTo(r * 0.32 * k, -r * 0.2, 0, -r * 0.85 * k);
    g.quadraticCurveTo(-r * 0.32 * k, -r * 0.2, 0, r * 0.35); g.fill(); g.restore();
  }
  g.fillRect(-r * 0.6, r * 0.38, r * 1.2, r * 0.1);
  g.restore();
}
// Rồng cuộn tròn cách điệu: thân xoắn ốc có vảy, đầu ở giữa
function drawDragon(g, cx, cy, r, gold, dark) {
  g.save(); g.translate(cx, cy);
  g.fillStyle = dark; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = gold; g.lineCap = 'round';
  g.lineWidth = r * 0.05; g.beginPath(); g.arc(0, 0, r * 0.95, 0, Math.PI * 2); g.stroke();
  g.lineWidth = r * 0.14; g.beginPath();
  for (let t = 0; t <= 1; t += 0.01) { const a = t * Math.PI * 3.2, rr = r * (0.78 - 0.55 * t); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.stroke();
  g.fillStyle = gold; g.beginPath(); g.arc(0, 0, r * 0.18, 0, Math.PI * 2); g.fill();
  g.restore();
}

// Biển chính: nền sơn mài chuyển màu, viền vàng kép có góc chạm, hai đầu là huy hiệu theo cảnh, tên lễ hội to chữ có
// chân kiểu hoành phi, dòng nhỏ tên vùng
function drawSign(st) {
  const W = 2048, H = Math.round((2048 * SIGN_H) / SIGN_W);
  // Vẽ theo khung 2048 nhưng canvas gấp đôi: biển rộng gần 12 m, máy quay đuổi sau đàn bò lướt sát dưới cổng nên chữ
  // phóng to trên màn hình, ảnh 2048 bị nhoè
  return canvasTexture(W * 2, H * 2, (g) => {
    g.setTransform(2, 0, 0, 2, 0, 0);
    const gold = '#e8bf55', dark = st.signBg[1];
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, st.signBg[0]); bg.addColorStop(1, st.signBg[1]);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = gold; g.lineWidth = 16; g.strokeRect(10, 10, W - 20, H - 20);
    g.lineWidth = 4; g.strokeRect(34, 34, W - 68, H - 68);
    // dải hoa văn răng cưa (trống đồng) chạy dọc mép trên và dưới
    g.fillStyle = gold;
    for (let x = 60; x < W - 60; x += 26) { g.beginPath(); g.moveTo(x, 34); g.lineTo(x + 13, 48); g.lineTo(x + 26, 34); g.fill(); g.beginPath(); g.moveTo(x, H - 34); g.lineTo(x + 13, H - 48); g.lineTo(x + 26, H - 34); g.fill(); }
    // huy hiệu hai đầu
    const mr = H * 0.34, mx = H * 0.62;
    for (const cx of [mx, W - mx]) {
      if (st.medal === 'drum') { drawDrum(g, cx, H / 2, mr, gold, dark); }
      else if (st.medal === 'dragon') { drawDragon(g, cx, H / 2, mr, gold, dark); }
      else { g.fillStyle = dark; g.beginPath(); g.arc(cx, H / 2, mr, 0, Math.PI * 2); g.fill(); g.strokeStyle = gold; g.lineWidth = 6; g.stroke(); drawLotus(g, cx, H / 2 + mr * 0.1, mr * 0.8, gold); }
    }
    // đầu bò nhỏ cạnh huy hiệu: dấu hiệu lễ hội đua bò trên mọi cổng
    for (const cx of [mx + mr + 70, W - mx - mr - 70]) drawBuffalo(g, cx, H / 2 + 10, 42, gold, dark);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const title = 'LỄ HỘI ĐUA BÒ';
    // Chữ in hoa có dấu (Ễ, Ộ, Ò) cao hơn chữ thường: đặt theo chân chữ (alphabetic) và tính khoảng dấu, kẻo dấu chạm
    // viền trên như bản đầu (chủ kênh thấy chữ lệch lên cao)
    // Chữ vừa phải, chừa khoảng thở trên dưới: chữ to kín biển nhìn từ xa thành một mảng nhoè
    const size = H * 0.3;
    g.font = `900 ${size}px "Playfair Display", "Noto Serif", Georgia, serif`;
    const fit = Math.min(1, (W - 2 * (mx + mr + 140)) / g.measureText(title).width);
    g.font = `900 ${size * fit}px "Playfair Display", "Noto Serif", Georgia, serif`;
    g.textBaseline = 'alphabetic';
    const base = H * 0.6;
    // Viền tối quanh chữ và màu vàng sáng gần như đặc: chuyển màu đậm nhạt trong nét chữ nhìn xa thành mờ
    g.lineJoin = 'round'; g.lineWidth = size * 0.09; g.strokeStyle = 'rgba(40, 12, 4, .85)';
    g.strokeText(title, W / 2, base);
    const tg = g.createLinearGradient(0, base - size * 0.75, 0, base); tg.addColorStop(0, '#fff6cc'); tg.addColorStop(1, st.signText);
    g.fillStyle = tg; g.fillText(title, W / 2, base);
    g.textBaseline = 'middle';
    const subSize = H * 0.12;
    g.font = `800 ${subSize}px "Be Vietnam Pro", sans-serif`;
    g.lineWidth = subSize * 0.18; g.strokeStyle = 'rgba(40, 12, 4, .7)';
    g.strokeText(st.sub, W / 2, H * 0.79);
    g.fillStyle = '#fff4d6'; g.fillText(st.sub, W / 2, H * 0.79);
  });
}
function drawSmallSign(text, st) {
  return canvasTexture(512, 176, (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, st.signBg[0]); bg.addColorStop(1, st.signBg[1]);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#e8bf55'; g.lineWidth = 10; g.strokeRect(6, 6, W - 12, H - 12);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = st.signText;
    g.font = `900 ${H * 0.44}px "Be Vietnam Pro", sans-serif`;
    const fit = Math.min(1, (W * 0.86) / g.measureText(text).width);
    g.font = `900 ${H * 0.44 * fit}px "Be Vietnam Pro", sans-serif`;
    g.fillText(text, W / 2, H / 2 + 4);
  });
}
// Mặt trụ: dải hoa văn chạy dọc trụ theo cảnh
function pillarTexture(st) {
  const col = '#' + new THREE.Color(st.pillar).getHexString();
  return canvasTexture(128, 256, (g, W, H) => {
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    const gold = '#d9ad48';
    if (st.pillarPat === 'khmer') {
      // ngọn lửa Khmer: hình thoi nhọn đầu xếp dọc, viền vàng hai bên
      g.fillStyle = gold; g.fillRect(8, 0, 6, H); g.fillRect(W - 14, 0, 6, H);
      for (let y = 0; y < H; y += 64) {
        g.beginPath(); g.moveTo(W / 2, y + 4); g.quadraticCurveTo(W * 0.78, y + 34, W / 2, y + 60); g.quadraticCurveTo(W * 0.22, y + 34, W / 2, y + 4); g.fill();
        g.fillStyle = col; g.beginPath(); g.arc(W / 2, y + 36, 8, 0, Math.PI * 2); g.fill(); g.fillStyle = gold;
      }
    } else if (st.pillarPat === 'bands') {
      g.fillStyle = gold; for (let y = 0; y < H; y += 128) { g.fillRect(0, y, W, 6); g.fillRect(0, y + 14, W, 3); }
    } else if (st.pillarPat === 'wood') {
      for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(40, 20, 8, ${0.12 + Math.random() * 0.15})`; g.lineWidth = 1 + Math.random() * 2; const x = Math.random() * W; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, H / 3, x - 6, (2 * H) / 3, x + 3, H); g.stroke(); }
    } else if (st.pillarPat === 'plaster') {
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120, 80, 20, ${Math.random() * 0.1})`; g.fillRect(Math.random() * W, Math.random() * H, 6 + Math.random() * 14, 4 + Math.random() * 10); }
    } else {
      g.strokeStyle = 'rgba(90, 80, 60, .35)'; g.lineWidth = 2; for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    }
  }, true).tex;
}
// Diềm cổ mái giữa hai tầng: nền màu trụ, viền vàng trên dưới, dãy vòm nhọn (kiểu cửa Khmer) xen mặt trống đồng nhỏ
function friezeTexture(st) {
  const col = '#' + new THREE.Color(st.pillarPat === 'wood' ? st.wood : st.pillar).getHexString();
  return canvasTexture(256, 128, (g, W, H) => {
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    const gold = '#d9ad48';
    g.fillStyle = gold; g.fillRect(0, 6, W, 8); g.fillRect(0, H - 14, W, 8);
    g.strokeStyle = gold; g.lineWidth = 5;
    for (const cx of [W * 0.25, W * 0.75]) {
      g.beginPath(); g.moveTo(cx - 40, H - 20); g.lineTo(cx - 40, 62); g.quadraticCurveTo(cx - 36, 30, cx, 20); g.quadraticCurveTo(cx + 36, 30, cx + 40, 62); g.lineTo(cx + 40, H - 20); g.stroke();
    }
    drawDrum(g, W / 2, H / 2 + 4, 34, gold, 'rgba(0,0,0,.25)');
    drawDrum(g, 0, H / 2 + 4, 34, gold, 'rgba(0,0,0,.25)'); drawDrum(g, W, H / 2 + 4, 34, gold, 'rgba(0,0,0,.25)');
    drawLotus(g, W * 0.25, H / 2 + 8, 30, gold); drawLotus(g, W * 0.75, H / 2 + 8, 30, gold);
  }, true).tex;
}
// Ngói: hàng ngói chạy ngang, rãnh dọc giữa các hàng ống ngói
function tileTexture(st) {
  const base = new THREE.Color(st.tile);
  return canvasTexture(128, 128, (g, W, H) => {
    g.fillStyle = '#' + base.getHexString(); g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 32) {
      const lg = g.createLinearGradient(x, 0, x + 32, 0);
      lg.addColorStop(0, 'rgba(0,0,0,.28)'); lg.addColorStop(0.5, 'rgba(255,255,255,.12)'); lg.addColorStop(1, 'rgba(0,0,0,.28)');
      g.fillStyle = lg; g.fillRect(x, 0, 32, H);
    }
    g.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < H; y += 32) g.fillRect(0, y, W, 4);
  }, true).tex;
}

// ---------- Khối hình ----------
// Mái cong: hai mặt mái lõm, chân mái dài hơn nóc, bốn góc đao cong vút. Trả về lưới và các đường mép để viền vàng
function roofGeometry({ len, depth, rise, curl }, seg = 36, rows = 8) {
  const pos = [], uv = [], idx = [];
  const yAt = (u, v) => rise * Math.pow(1 - v, 1.6) + curl * Math.pow(Math.abs(u), 6) * (0.2 + 0.8 * v);
  const xAt = (u, v) => (u * len) / 2 * (1 + 0.1 * v);
  for (const s of [1, -1]) {
    const base = pos.length / 3;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      for (let i = 0; i <= seg; i++) {
        const u = (i / seg) * 2 - 1, x = xAt(u, v);
        pos.push(x, yAt(u, v), s * depth * v); uv.push(x / 1.1, (v * depth) / 0.6);
      }
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
      const a = base + j * (seg + 1) + i, b = a + seg + 1;
      if (s > 0) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const line = (v, s) => { const pts = []; for (let i = 0; i <= seg; i++) { const u = (i / seg) * 2 - 1; pts.push(new THREE.Vector3(xAt(u, v), yAt(u, v), s * depth * v)); } return pts; };
  return { geo, eave: (s) => line(1, s), ridge: line(0, 1), corner: (sx, s) => new THREE.Vector3(xAt(sx, 1), yAt(sx, 1), s * depth) };
}
const tube = (pts, r, m, closed = false) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 3), r, 8, closed), m);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Đầu bò 3D: mặt khối thuôn, mõm tròn, sừng trâu cong lưỡi liềm vươn ra hai bên rồi ngược lên
function buffaloHead(m) {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), m); head.scale.set(1, 1.25, 0.85); g.add(head);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), m); muzzle.scale.set(1.15, 0.8, 0.9); muzzle.position.set(0, -0.32, 0.12); g.add(muzzle);
  for (const s of [-1, 1]) {
    g.add(tube([V(s * 0.18, 0.22, -0.02), V(s * 0.55, 0.32, -0.12), V(s * 0.85, 0.3, -0.18), V(s * 0.95, 0.62, -0.15)], 0.065, m));
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), m); ear.scale.set(1.6, 0.6, 0.5); ear.position.set(s * 0.36, 0.08, -0.05); g.add(ear);
  }
  return g;
}

/**
 * Dựng cổng cho một cảnh. opts: { halfW, envMap } — envMap là ảnh môi trường chung cho kim loại vàng (có thể gắn sau
 * bằng setEnv). Trả về { group (gốc ở mặt đất tâm đường), redraw (vẽ lại chữ khi phông chữ có chân tải xong), setEnv }.
 */
export function buildFestivalGate(themeId, { halfW = 6, envMap = null } = {}) {
  const st = STYLES[themeId] || STYLES.angiang;
  const group = new THREE.Group();
  const add = (o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); o.castShadow = true; group.add(o); return o; };
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a437, metalness: 0.75, roughness: 0.32, envMap, envMapIntensity: 1.1, emissive: 0x2a1a00 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, metalness: 0.6, roughness: 0.45, envMap, envMapIntensity: 0.8 });
  const stone = new THREE.MeshStandardMaterial({ color: st.base, roughness: 0.9 });
  const wood = new THREE.MeshStandardMaterial({ color: st.wood, roughness: 0.7 });
  const pillarM = new THREE.MeshStandardMaterial({ map: pillarTexture(st), roughness: st.pillarPat === 'bands' ? 0.4 : 0.75 });
  const tileT = tileTexture(st);
  const tileM = new THREE.MeshStandardMaterial({ map: tileT, roughness: 0.65, side: THREE.DoubleSide });
  const edgeM = new THREE.MeshStandardMaterial({ color: st.tileEdge, roughness: 0.5 });
  const px = halfW + 1.5;   // trụ chính đứng ngoài mép đường

  // --- Trụ chính: chân đá hai bậc có dải chạm, thân trụ sơn hoa văn, đầu trụ loe và đấu củng đỡ xà
  const pillar = (x, h, r, main) => {
    add(new THREE.Mesh(new THREE.BoxGeometry(r * 3.4, 0.45, r * 3.4), stone), x, 0.225);
    add(new THREE.Mesh(new THREE.BoxGeometry(r * 2.8, 0.55, r * 2.8), stone), x, 0.72);
    add(new THREE.Mesh(new THREE.BoxGeometry(r * 2.9, 0.08, r * 2.9), main ? gold : bronze), x, 1.02);
    const shaft = st.round ? new THREE.CylinderGeometry(r, r * 1.08, h - 1.05, 16) : new THREE.BoxGeometry(r * 2, h - 1.05, r * 2);
    add(new THREE.Mesh(shaft, pillarM), x, 1.05 + (h - 1.05) / 2);
    // đầu trụ: khối loe hình đài sen, viền vàng
    add(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.55, r * 1.05, 0.38, st.round ? 16 : 4, 1).rotateY(st.round ? 0 : Math.PI / 4), main ? gold : bronze), x, h + 0.19);
    add(new THREE.Mesh(new THREE.BoxGeometry(r * 2.6, 0.16, r * 2.6), wood), x, h + 0.46);
    // vòng vàng giữa thân và gần chân
    for (const yy of [1.35, h - 0.3]) add(new THREE.Mesh(new THREE.BoxGeometry(r * 2.12, 0.1, r * 2.12), gold), x, yy);
  };
  const ph = ROOF_Y - 0.55;
  for (const s of [-1, 1]) pillar(s * px, ph, 0.5, true);

  // --- Xà trên đỡ mái, xà dưới viền biển; biển chính treo giữa hai trụ, hai mặt
  add(new THREE.Mesh(new THREE.BoxGeometry(px * 2 + 1.6, 0.42, 0.7), wood), 0, ROOF_Y - 0.12);
  add(new THREE.Mesh(new THREE.BoxGeometry(px * 2 + 1.0, 0.1, 0.74), gold), 0, ROOF_Y - 0.36);
  add(new THREE.Mesh(new THREE.BoxGeometry(SIGN_W + 0.5, SIGN_H + 0.4, 0.34), gold), 0, SIGN_Y);
  const sign = drawSign(st);
  for (const face of [1, -1]) {
    // Không qua tone mapping và sương mù: biển là chữ phải đọc được, sương xa làm chữ bạc màu
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(SIGN_W, SIGN_H), new THREE.MeshBasicMaterial({ map: sign.tex, toneMapped: false, fog: false }));
    pl.position.set(0, SIGN_Y, face * 0.18); if (face < 0) pl.rotation.y = Math.PI; group.add(pl);
  }
  // đầu bò vàng gắn hai bên biển, cả hai mặt
  for (const s of [-1, 1]) for (const face of [1, -1]) {
    const b = buffaloHead(gold); b.scale.setScalar(0.75); b.position.set(s * (SIGN_W / 2 + 0.2), SIGN_Y + 0.05, face * 0.3);
    if (face < 0) b.rotation.y = Math.PI; b.traverse((o) => { o.castShadow = true; }); group.add(b);
  }
  // giá đỡ chéo hai bên biển (thanh chống kiểu đầu dư), có đầu cuộn
  for (const s of [-1, 1]) add(tube([V(s * px, ROOF_Y - 1.3, 0), V(s * (px - 0.6), ROOF_Y - 0.55, 0), V(s * (px - 1.4), ROOF_Y - 0.4, 0)], 0.09, gold));

  // --- Mái chính (và mái tầng trên): ngói, viền mép vàng, nóc mái, đầu đao theo cảnh
  const roof = (spec, y0, len, x0 = 0) => {
    const r = roofGeometry({ ...spec, len });
    const m = new THREE.Mesh(r.geo, tileM); add(m, x0, y0);
    for (const s of [1, -1]) { const e = tube(r.eave(s), 0.09, edgeM); add(e, x0, y0); const e2 = tube(r.eave(s), 0.05, gold); add(e2, x0, y0 + 0.07); }
    const ridge = tube(r.ridge, len > 6 ? 0.16 : 0.1, gold); add(ridge, x0, y0 + 0.05);
    // đầu đao bốn góc
    for (const sx of [-1, 1]) for (const s of [1, -1]) {
      const c = r.corner(sx, s); const o = new THREE.Group(); o.position.set(x0 + c.x, y0 + c.y, c.z); if (len < 6) o.scale.setScalar(0.6); group.add(o);
      if (st.finial === 'naga') {
        // rắn thần Naga: thân cong vút lên rồi gập đầu ra ngoài, mào răng cưa
        o.add(tube([V(0, 0, 0), V(sx * 0.3, 0.5, s * 0.15), V(sx * 0.35, 1.15, s * 0.25), V(sx * 0.7, 1.45, s * 0.35)], 0.09, gold));
        for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 6), gold); sp.position.set(sx * (0.1 + k * 0.08), 0.35 + k * 0.28, s * 0.1); sp.rotation.z = -sx * 0.6; o.add(sp); }
        const hd = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), gold); hd.scale.set(1.5, 0.8, 0.9); hd.position.set(sx * 0.78, 1.47, s * 0.36); o.add(hd);
      } else if (st.finial === 'swirl') {
        // đao cuộn tròn như đuôi rồng
        const pts = []; for (let t = 0; t <= 1; t += 0.08) { const a = t * Math.PI * 1.6; pts.push(V(sx * (0.15 + 0.4 * t + 0.25 * Math.sin(a)), 0.25 + 0.55 * t + 0.25 * (1 - Math.cos(a)), s * 0.1 * t)); }
        o.add(tube(pts, 0.08, gold));
      } else {
        // mây cuộn: một vòng xoắn nhỏ vươn lên
        const pts = []; for (let t = 0; t <= 1; t += 0.07) { const a = t * Math.PI * 2.2, rr = 0.32 * (1 - 0.6 * t); pts.push(V(sx * (0.25 + rr * Math.sin(a)), 0.35 + rr * (1 - Math.cos(a)), 0)); }
        o.add(tube(pts, 0.07, gold));
      }
    }
    return r;
  };
  const mainLen = px * 2 + 3.2;
  roof(st.roof, ROOF_Y, mainLen);
  let topY = ROOF_Y + st.roof.rise;
  if (st.upper) {
    // tầng mái trên: thân cổ diêm gỗ ngắn rồi mái nhỏ chồng lên
    const fw = st.upper.len - 1.2, fh = st.upper.y + 0.1;
    const ft = friezeTexture(st); ft.repeat.set(Math.round(fw / 2.2), 1);
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.9), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: ft, roughness: 0.6 }), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.6 })]);
    add(frieze, 0, topY - 0.3 + fh / 2);
    roof(st.upper, topY + st.upper.y - 0.25, st.upper.len);
    topY = topY + st.upper.y - 0.25 + st.upper.rise;
  }

  // --- Vật trang trí giữa nóc
  if (st.crest === 'spire') {
    // chóp tháp Khmer nhiều tầng thắt lại, đỉnh nhọn vàng
    let y = topY;
    for (const [r, h] of [[0.6, 0.35], [0.48, 0.3], [0.38, 0.28], [0.3, 0.25], [0.22, 0.22]]) {
      add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, h, 12), gold), 0, y + h / 2); y += h;
      add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.75, 12, 8), gold), 0, y + r * 0.2); y += r * 0.35;
    }
    add(new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.1, 12), gold), 0, y + 0.55);
  } else if (st.crest === 'dragons') {
    // lưỡng long chầu ngọc: hai rồng vàng thân uốn sóng chầu viên ngọc lửa giữa nóc
    const D = 1.35;   // cỡ rồng
    const pearlY = topY + 1.35;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xff7a1a, emissiveIntensity: 0.6, metalness: 0.3, roughness: 0.3 }));
    add(pearl, 0, pearlY);
    for (let k = 0; k < 8; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 6), gold); const a = (k / 8) * Math.PI * 2; f.position.set(Math.cos(a) * 0.55, pearlY + Math.sin(a) * 0.55, 0); f.rotation.z = a - Math.PI / 2; group.add(f); }
    for (const s of [-1, 1]) {
      // thân uốn ba vồng từ sau đầu ra tới đuôi, cao dần về phía đầu
      const bodyAt = (t) => V(s * (1.0 + 4.3 * t), topY + 0.35 + (0.75 * Math.sin(t * Math.PI * 3 + 0.3) * (1 - 0.45 * t) + 0.5 * (1 - t)) * D * 0.75, 0);
      const pts = []; for (let t = 0; t <= 1; t += 0.04) pts.push(bodyAt(t));
      add(tube(pts, 0.2, gold));
      for (let t = 0.08; t < 0.95; t += 0.07) { const p = bodyAt(t); const f = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 5), gold); f.position.set(p.x, p.y + 0.24, 0); f.rotation.z = -s * 0.35; group.add(f); }
      // chân rồng: móng vuốt bám nóc ở hai vồng thấp
      for (const t of [0.22, 0.6]) { const p = bodyAt(t); add(tube([V(p.x, p.y, 0.1), V(p.x - s * 0.15, topY + 0.2, 0.3), V(p.x - s * 0.3, topY + 0.05, 0.35)], 0.05, gold)); }
      const hd = new THREE.Group(); const hp = bodyAt(0); hd.position.set(s * 0.95, hp.y + 0.15, 0); hd.scale.setScalar(D); group.add(hd);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), gold); skull.scale.set(1.5, 0.95, 0.9); hd.add(skull);
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), gold); snout.scale.set(1.5, 0.75, 0.85); snout.position.set(-s * 0.3, -0.02, 0); hd.add(snout);
      const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), gold); jaw.scale.set(1.6, 0.5, 0.75); jaw.position.set(-s * 0.22, -0.22, 0); hd.add(jaw);
      for (const zz of [-0.12, 0.12]) {
        hd.add(tube([V(s * 0.1, 0.15, zz), V(s * 0.38, 0.5, zz * 1.5), V(s * 0.7, 0.62, zz * 2)], 0.045, gold));   // sừng
        hd.add(tube([V(-s * 0.42, -0.02, zz), V(-s * 0.5, -0.3, zz * 2.2), V(-s * 0.3, -0.6, zz * 2.6)], 0.025, gold));   // râu
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8a1a10 })); eye.position.set(-s * 0.12, 0.1, zz * 1.7); hd.add(eye);
      }
      // bờm lửa sau đầu
      for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 5), gold); f.position.set(s * (0.25 + k * 0.05), 0.1 + k * 0.06, 0); f.rotation.z = -s * (0.9 + k * 0.15); hd.add(f); }
      hd.traverse((o) => { o.castShadow = true; });
      // đuôi rồng xoè lửa ở cuối thân
      const tp = bodyAt(1);
      for (const a of [-0.5, 0, 0.5]) { const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.75, 6), gold); tail.position.set(tp.x + s * 0.25, tp.y + 0.25, 0); tail.rotation.z = -s * (0.6 + a); group.add(tail); }
    }
  } else if (st.crest === 'lotus') {
    // búp sen trên đế đài sen
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.3, 16), gold), 0, topY + 0.15);
    for (let k = 0; k < 10; k++) { const pe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), gold); pe.scale.set(0.6, 1.4, 0.35); const a = (k / 10) * Math.PI * 2; pe.position.set(Math.cos(a) * 0.35, topY + 0.55, Math.sin(a) * 0.35); pe.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); group.add(pe); }
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), gold); bud.scale.set(1, 1.6, 1); add(bud, 0, topY + 0.85);
  } else {
    // bầu hồ lô trên nóc
    add(new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 10), gold), 0, topY + 0.38);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), gold), 0, topY + 0.92);
    add(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 8), gold), 0, topY + 1.3);
  }

  // --- Hai cánh XUẤT PHÁT / VỀ ĐÍCH: trụ nhỏ, mái nhỏ, biển nhỏ hai mặt
  const wingSigns = { start: drawSmallSign('XUẤT PHÁT', st), end: drawSmallSign('VỀ ĐÍCH', st) };
  for (const s of [-1, 1]) {
    const wx = s * WING_X, outer = s * (WING_X + 1.45);
    pillar(outer, WING_H, 0.3, false);
    add(new THREE.Mesh(new THREE.BoxGeometry(Math.abs(outer - s * px) + 0.6, 0.3, 0.5), wood), (outer + s * px) / 2, WING_H + 0.35);
    roof({ rise: 0.75, curl: 0.45, depth: 1.25 }, WING_H + 0.5, 3.6, wx);
    for (const face of [1, -1]) {
      // người nhìn từ mỗi mặt thấy XUẤT PHÁT bên trái, VỀ ĐÍCH bên phải
      const isStart = face * s < 0;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.8), new THREE.MeshBasicMaterial({ map: (isStart ? wingSigns.start : wingSigns.end).tex }));
      pl.position.set(wx, WING_H - 0.55, face * 0.13); if (face < 0) pl.rotation.y = Math.PI; group.add(pl);
    }
    add(new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.0, 0.2), gold), wx, WING_H - 0.55);
    // trên mái cánh: vật trang trí theo cảnh
    const topWing = WING_H + 0.5 + 0.75;
    if (st.wingTop === 'buffalo') { const b = buffaloHead(gold); b.position.set(wx, topWing + 0.45, 0); b.traverse((o) => { o.castShadow = true; }); group.add(b); }
    else if (st.wingTop === 'pearl') add(new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), gold), wx, topWing + 0.3);
    else if (st.wingTop === 'lotus') { const bud = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), gold); bud.scale.set(1, 1.6, 1); add(bud, wx, topWing + 0.35); }
    else if (st.wingTop === 'lantern' || st.wingTop === 'star') {
      // đèn lồng lụa (phố Hội) hoặc đèn ông sao (Sài Gòn) treo dưới mái cánh, ngoài lòng đường
      const glow = new THREE.MeshStandardMaterial({ color: st.wingTop === 'star' ? 0xffcc33 : 0xd8261c, emissive: st.wingTop === 'star' ? 0xff9a1a : 0xc01a10, emissiveIntensity: 0.55, roughness: 0.6 });
      // treo ngoài trụ cánh, dưới đầu mái: không che chữ biển cánh
      for (const dz of [-0.55, 0.55]) {
        const lx = outer + s * 0.62;
        add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 4), wood), lx, WING_H + 0.2, dz);
        if (st.wingTop === 'star') {
          const shape = new THREE.Shape();
          for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.16 : 0.38; const p = [Math.cos(a) * rr, Math.sin(a) * rr]; i ? shape.lineTo(...p) : shape.moveTo(...p); }
          const star = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }).center(), glow); star.rotation.y = Math.PI / 2; add(star, lx, WING_H - 0.4, dz);
        } else {
          const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), glow); l.scale.set(1, 1.25, 1); add(l, lx, WING_H - 0.4, dz);
          for (const dy of [-0.38, 0.38]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10), gold), lx, WING_H - 0.4 + dy, dz);
        }
      }
    }
  }
  // Ảnh môi trường cho kim loại gắn sau: cổng của cảnh đầu tiên dựng trước khi game tạo xong ảnh môi trường
  const setEnv = (env) => { for (const m of [gold, bronze]) { m.envMap = env; m.needsUpdate = true; } };
  return { group, redraw: () => { sign.redraw(); }, setEnv };
}
