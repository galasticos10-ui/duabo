import { stringLights } from './lights.js';
import { makeBirds } from './birds.js';

// Cảnh Sài Gòn: đường đua bùn chạy vòng quanh mấy khối phố hình chữ L, có một cầu vượt.
// Phía ngoài là dãy nhà ống nhiều màu, sau nữa là chung cư và cao ốc kính; lòng vòng đua là quảng trường
// có tháp đồng hồ, đài phun nước, cây xanh. Mô hình ở models/theme_thanhpho.glb (blender/build_theme_thanhpho.py).
// Nhà thờ Đức Bà (giữa lòng vòng, thay tháp đồng hồ) và xe bánh mì sát hàng rào: models/saigon_props.glb
// (blender/build_props.py), mô hình tải về, CC BY 4.0.

// Khoảng cách tính từ tim đường (m). Mặt tiền nhà lùi sâu để mái hiên, cột điện, đèn đường vẫn cách tim đường ≥ HALF_W + 14.
const ROW1_FRONT = 24.5;   // dãy nhà ống mặt tiền nhìn ra đường đua
const ROW2_FRONT = 50;     // bên kia con phố sau lưng dãy nhà đầu
const BACK_ST = (ROW1_FRONT + 12 + ROW2_FRONT) / 2;   // tim con phố chạy sau lưng dãy nhà đầu (xe cộ chạy ở đây)
const CROSS_W = 10;        // bề rộng phố ngang chia dãy mặt tiền thành từng khối
const POLE_LAT = 21.2;     // cột điện, trụ đèn trên vỉa hè
const TREE_LAT = 22.3;

const PAINTS = [0xf6d77a, 0x9ad8bd, 0xf4a9b4, 0x92c4ee, 0xc7b0ea, 0xf7c08e, 0xf1eee6, 0xcfe385, 0xf29a84, 0xa8e0e4, 0xffe2a8];
// Mỗi khối phố một bộ ba màu hài hoà (hai màu chính + một màu kem): nhìn ra từng khối, không loè loẹt như rải ngẫu nhiên
const BLOCK_PALETTES = [[0xf6d77a, 0xf7c08e, 0xf4efe2], [0x9ad8bd, 0xa8e0e4, 0xf4efe2], [0xf4a9b4, 0xffe2a8, 0xf4efe2],
  [0x92c4ee, 0xc7b0ea, 0xf4efe2], [0xcfe385, 0xf6d77a, 0xf4efe2], [0xf29a84, 0xf7c08e, 0xffe2a8]];
const OFFICE_TINTS = [0xdfe4ea, 0xc9d3dc, 0xe8e2d6, 0xd6dccf];
const CAR_TINTS = [0xf2c21c, 0xf2c21c, 0xd6372a, 0x2a6fd6, 0xf2f2f2, 0x2b2b2b, 0x3a9a5a, 0x9a9aa2];   // vàng là taxi
// Bóng đèn dây hai bên đường đua: vàng ấm là chính, xen bóng màu cho không khí lễ hội
const BULB_TINTS = [0xffd27a, 0xffd27a, 0xff6a5c, 0xffd27a, 0x7ee0a0, 0xffd27a, 0x7ab8ff, 0xffd27a, 0xff9ad0];
const FLAG_TINTS = [0xd6372a, 0xf2b61c, 0x2a6fd6, 0x2e9a50, 0xe8641a, 0xffffff];
const MALL_NAMES = [['TTTM PHỐ BÒ', '#c0321e', '#ffffff'], ['SIÊU THỊ BÙN VÀNG', '#1f5fbf', '#ffd34d']];
const HOTEL_NAMES = [['KS SAO MAI', '#2e8a4a', '#ffffff'], ['KS ÁNH DƯƠNG', '#7a35b5', '#ffffff'], ['KS ĐỒNG XANH', '#e8641a', '#ffffff']];
const SIGN_TINTS = [0xd6372a, 0x2a6fd6, 0xf2b61c, 0x2e9a50, 0xe86a1e, 0x8a3fc2];
const BIKE_TINTS = [0xd6372a, 0x2a6fd6, 0x222222, 0xf2f2f2, 0xf2b61c, 0x3a9a5a, 0x9a9aa2];
const STOOL_TINTS = [0xe03a2c, 0x2c6fe0, 0x2ea84e, 0xf0c020];
const SHOPS = ['PHỞ BÒ', 'CƠM TẤM', 'BÁNH MÌ', 'CÀ PHÊ', 'TẠP HÓA', 'SỬA XE', 'TIỆM VÀNG', 'NHÀ THUỐC', 'TRÀ SỮA',
  'BÚN BÒ', 'HỦ TIẾU', 'ĐIỆN THOẠI', 'MAY ĐO', 'HỚT TÓC', 'NHÀ SÁCH', 'GẠO NGON', 'BÚN CHẢ', 'CHÈ BA MIỀN',
  'GIẢI KHÁT', 'PHOTO', 'VẢI SỢI', 'BÁNH XÈO', 'XE ĐẠP', 'KEM TƯƠI'];
const BILLBOARDS = [['ĐUA BÒ SÀI GÒN', '#c0321e', '#ffd34d'], ['CỔ VŨ HẾT MÌNH!', '#1f5fbf', '#ffffff'],
  ['THẢ TIM ĐI BÀ CON', '#e0457b', '#ffffff'], ['BÒ NÀO CŨNG LÌ', '#2e8a4a', '#fff3b0']];

export default {
  name: 'Sài Gòn',
  icon: '',
  groundTint: 0x8f8f8c,
  skirtTint: 0xc8c6c0,      // dốc là cầu vượt: bờ dốc màu bê tông
  ground: 'clay',           // đất đỏ sân đua có dấu móng
  obstacle: 'cone',         // nón giao thông và thanh chắn sọc đỏ trắng
  track: {
    // Vòng chữ L kiểu đi quanh khối phố: hai góc vuông bo tròn, một góc lõm ở khúc 380–470 m
    shape: [[55, 40], [55, 5], [55, -30], [55, -62], [10, -62], [-30, -62], [-68, -62], [-68, -25], [-68, 8],
      [-35, 8], [-5, 8], [-5, 40], [-5, 72], [25, 72], [55, 72]],
    hills: [[205, 38, 4]],   // cầu vượt giữa đoạn thẳng dài phía xa
  },

  async build(ctx) {
    const { THREE, rand, pick, groundY, distToTrack, HALF_W, LAP, root } = ctx;
    const props = await ctx.loadProps('models/theme_thanhpho.glb');
    // Thiếu file riêng của Sài Gòn thì cảnh vẫn dựng như cũ, chỉ không có nhà thờ và xe bánh mì
    Object.assign(props, await ctx.loadProps('models/saigon_props.glb').catch(() => ({})));
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    let tris = 0;

    // ---- Tim đường lấy mẫu mỗi mét, dùng cho khoảng cách xa (> 50 m) và phép thử trong/ngoài vòng ----
    const path = [];
    for (let s = 0; s < LAP; s += 1) { const p = ctx.pathAt(s); path.push({ s, x: p.x, z: p.z, nx: p.nx, nz: p.nz }); }
    const farDist = (x, z) => { let d = 1e9; for (const p of path) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); };
    const inside = (x, z) => {
      let c = false;
      for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
        const a = path[i], b = path[j];
        if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c;
      }
      return c;
    };

    // ---- Lưới chiếm chỗ 0,5 m: nhà, cây, cột không chồng lên nhau, kể cả ở góc lõm nơi các dãy nhà giáp nhau ----
    const B = { minX: ctx.bounds.minX - 60, maxX: ctx.bounds.maxX + 60, minZ: ctx.bounds.minZ - 60, maxZ: ctx.bounds.maxZ + 60 };
    const CELL = 0.5, GW = Math.ceil((B.maxX - B.minX) / CELL), GH = Math.ceil((B.maxZ - B.minZ) / CELL);
    const occ = new Uint8Array(GW * GH);
    const cellOf = (x, z) => {
      const i = Math.floor((x - B.minX) / CELL), j = Math.floor((z - B.minZ) / CELL);
      return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i;
    };
    // Gốc của vật ở giữa mép trước; thân lùi về phía -Z cục bộ một khoảng `depth`
    const rectPoints = (x, z, yaw, w, depth) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), out = [];
      for (let lx = -w / 2; lx <= w / 2 + 1e-6; lx += Math.min(0.4, w / 2)) {
        for (let lz = -depth; lz <= 1e-6; lz += Math.min(0.4, depth)) out.push([x + lx * c + lz * s, z - lx * s + lz * c]);
      }
      return out;
    };
    const tryClaim = (pts, minDist) => {
      for (const [x, z] of pts) { const k = cellOf(x, z); if ((k >= 0 && occ[k]) || distToTrack(x, z) < minDist) return false; }
      for (const [x, z] of pts) { const k = cellOf(x, z); if (k >= 0) occ[k] = 1; }
      return true;
    };
    const claimCircle = (x, z, r, minDist = 0) => {
      const pts = [];
      for (let a = -r; a <= r; a += 0.5) for (let b = -r; b <= r; b += 0.5) if (a * a + b * b <= r * r) pts.push([x + a, z + b]);
      return tryClaim(pts, minDist);
    };

    // ---- Vẽ hàng loạt; mỗi phần tử {x, z, r, sx, sy, sz, y, c} ----
    const draw = (name, list, { material, colors, extra = false, shadow = false } = {}) => {
      const prop = props[name];
      if (!prop || !list.length) return null;
      const im = new THREE.InstancedMesh(prop.geometry, material || prop.material, list.length);
      list.forEach((it, i) => {
        dummy.position.set(it.x, (it.y || 0) + groundY(it.x, it.z), it.z);
        dummy.rotation.set(0, it.r || 0, 0);
        dummy.scale.set(it.sx || 1, it.sy || it.sx || 1, it.sz || it.sx || 1);
        dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
        if (colors) im.setColorAt(i, col.setHex(colors(it, i)));
      });
      im.castShadow = shadow; im.receiveShadow = true;
      root.add(im);
      if (extra) ctx.extra(im);
      tris += (prop.geometry.index ? prop.geometry.index.count : prop.geometry.attributes.position.count) / 3 * list.length;
      return im;
    };

    // Vật liệu riêng cho phần phát sáng buổi tối; màu đỉnh vẫn giữ nên ban ngày trông như cũ
    const glowMat = (name, emissive) => {
      const m = props[name].material.clone();
      m.emissive = new THREE.Color(emissive); m.emissiveIntensity = 0;
      return m;
    };
    const houseLit = glowMat('HouseA_Glass', 0xffc870);
    const towerLit = glowMat('TowerA_Glass', 0xa8d4ff);
    const lampLit = glowMat('StreetLamp_Head', 0xfff0c8);
    const clockLit = glowMat('ClockTower_Face', 0xfff4d0);
    const fountainLit = glowMat('Fountain_Water', 0x4aa8e0);
    const signalLit = glowMat('TrafficLight_Bulbs', 0xffffff);

    // ---- Mặt đất phố: vỉa hè lát gạch, phố nhựa, bãi cỏ và lối đi trong quảng trường ----
    const W_M = B.maxX - B.minX, H_M = B.maxZ - B.minZ;
    const PX = 2048 / Math.max(W_M, H_M);
    const plaza = [];          // các khoảng sân trống trong lòng vòng: tháp đồng hồ, đài phun nước
    let plane = null;          // máy bay Vietnam Airlines đậu trên bãi cỏ trống cạnh nhà thờ
    {
      // Tìm hai chỗ rộng nhất trong lòng vòng chữ L cho hai công trình giữa quảng trường
      const cands = [];
      for (let x = ctx.TRACK_PATH.minX; x <= ctx.TRACK_PATH.maxX; x += 4) {
        for (let z = ctx.TRACK_PATH.minZ; z <= ctx.TRACK_PATH.maxZ; z += 4) if (inside(x, z)) cands.push([x, z, farDist(x, z)]);
      }
      cands.sort((a, b) => b[2] - a[2]);
      // Nhà thờ Đức Bà đứng giữa lòng vòng đua thay tháp đồng hồ: đua tới đâu cũng nhìn thấy. Thử các chỗ rộng nhất và
      // các hướng xoay, chọn chỗ mà cả khối nhà thờ (dài ~56 m, sâu ~25 m) nằm trong vòng và cách đường đua xa nhất.
      // Lòng vòng hẹp quá thì thu nhỏ nhà thờ
      const cathedralSpot = () => {
        if (!props.Cathedral) return null;
        const fit = (x, z, yaw, sc) => {
          const c = Math.cos(yaw), sn = Math.sin(yaw), hl = 28 * sc + 3, hd = 12.5 * sc + 3;
          let m = 1e9;
          for (let lx = -hl; lx <= hl; lx += hl / 6) for (let lz = -hd; lz <= hd; lz += hd / 3) {
            const px = x + lx * c + lz * sn, pz = z - lx * sn + lz * c;
            if (!inside(px, pz)) return -1;
            m = Math.min(m, distToTrack(px, pz));
          }
          return m;
        };
        for (const sc of [1, 0.85, 0.72]) {
          let best = null;
          for (const [x, z] of cands.slice(0, 80)) for (let k = 0; k < 12; k++) {
            const yaw = k * Math.PI / 12, m = fit(x, z, yaw, sc);
            if (m >= HALF_W + 8 && (!best || m > best.m)) best = { x, z, yaw, sc, m };
          }
          if (best) return best;
        }
        return null;
      };
      const cath = cathedralSpot();
      // Máy bay A321 cỡ thật (dài ~43 m, sải cánh ~36 m) đậu ở khoảng cỏ trống còn lại trong lòng vòng, tránh khối nhà
      // thờ. Chọn chỗ và hướng mà thân máy bay cách đường đua xa nhất; cánh được chìa ra trên vỉa hè lát đá
      const planeSpot = () => {
        if (!props.Plane_Body) return null;
        const offCath = (px, pz) => {
          if (!cath) return true;
          const dx = px - cath.x, dz = pz - cath.z, c = Math.cos(cath.yaw), sn = Math.sin(cath.yaw);
          return Math.abs(dx * c - dz * sn) > 28 * cath.sc + 8 || Math.abs(dx * sn + dz * c) > 12.5 * cath.sc + 8;
        };
        const fit = (x, z, yaw, sc) => {
          const c = Math.cos(yaw), sn = Math.sin(yaw), hl = 21.5 * sc, hw = 18 * sc;
          let m = 1e9;
          for (let lx = -hl; lx <= hl + 1e-6; lx += hl / 5) for (let lz = -hw; lz <= hw + 1e-6; lz += hw / 3) {
            const px = x + lx * c + lz * sn, pz = z - lx * sn + lz * c;
            if (!inside(px, pz) || !offCath(px, pz)) return -1;
            m = Math.min(m, distToTrack(px, pz));
          }
          return m;
        };
        for (const sc of [1, 0.85, 0.72]) {
          let best = null;
          for (const [x, z, d] of cands) {
            if (d < 15 * sc) continue;
            for (let k = 0; k < 12; k++) {
              const yaw = k * Math.PI / 12, m = fit(x, z, yaw, sc);
              if (m >= HALF_W + 2 && (!best || m > best.m)) best = { x, z, yaw, sc, m };
            }
          }
          if (best) return best;
        }
        return null;
      };
      plane = planeSpot();
      const first = cath ? [cath.x, cath.z] : cands[0];
      const away = cath ? 28 * cath.sc + 26 : 60;
      const clearOfPlane = (x, z) => !plane || Math.hypot(x - plane.x, z - plane.z) > 30 * plane.sc + 14;
      const second = cands.find(([x, z]) => Math.hypot(x - first[0], z - first[1]) > away && clearOfPlane(x, z))
        || cands.find(([x, z]) => clearOfPlane(x, z)) || cands[Math.min(5, cands.length - 1)];
      plaza.push(cath ? { x: cath.x, z: cath.z, r: 12.5 * cath.sc + 4, kind: 'cathedral', yaw: cath.yaw, sc: cath.sc }
        : { x: first[0], z: first[1], r: 13, kind: 'clock' }, { x: second[0], z: second[1], r: 12, kind: 'fountain' });
    }
    // ---- Khối phố: chia dãy mặt tiền bằng các phố ngang cách nhau 42–62 m, tránh khúc cua gắt ----
    const crossings = [];
    {
      const curvy = (s0) => { for (let d = -10; d <= 10; d += 2) if (Math.abs(ctx.pathAt((s0 + d + LAP) % LAP).k) > 0.02) return true; return false; };
      for (let s0 = rand(10, 25); s0 < LAP - 25; s0 += rand(42, 62)) {
        let s1 = Math.floor(s0);
        while (curvy(s1) && s1 < s0 + 15) s1 += 2;
        if (!curvy(s1)) crossings.push({ s: s1 % path.length });
      }
    }
    // Khối phố của một điểm trên đường: số phố ngang đã đi qua (mỗi khối có bộ màu và công trình điểm nhấn riêng)
    const blockOf = (s0) => crossings.filter((c) => c.s <= s0).length % Math.max(1, crossings.length);
    const blockPal = crossings.map(() => pick(BLOCK_PALETTES)).concat([pick(BLOCK_PALETTES)]);
    // Mẫu gạch ô 0,5 m vẽ thẳng theo mét thế giới (canvas đã co giãn theo mét nên mẫu phải co lại tương ứng)
    const tiles = (g, base, joint) => {
      const c = document.createElement('canvas'); c.width = c.height = 32;
      const t = c.getContext('2d');
      t.fillStyle = base; t.fillRect(0, 0, 32, 32);
      t.fillStyle = joint; t.fillRect(0, 0, 32, 2); t.fillRect(0, 0, 2, 32);
      const pat = g.createPattern(c, 'repeat');
      pat.setTransform(new DOMMatrix().scale(1 / 64));
      return pat;
    };
    const ground = (() => {
      const tex = ctx.canvasTex(Math.round(W_M * PX), Math.round(H_M * PX), (g) => {
        g.setTransform(PX, 0, 0, PX, -B.minX * PX, -B.minZ * PX);
        g.lineJoin = 'round'; g.lineCap = 'round';
        const loop = (lat) => { g.beginPath(); path.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x + p.nx * lat, p.z + p.nz * lat)); g.closePath(); };
        // Nền: phố nhựa
        g.fillStyle = '#5d6066'; g.fillRect(B.minX, B.minZ, W_M, H_M);
        // Vạch giữa đường của con phố chạy sau lưng dãy nhà đầu
        g.strokeStyle = '#d8d4c8'; g.lineWidth = 0.25; g.setLineDash([3, 3]); loop(BACK_ST); g.stroke(); g.setLineDash([]);
        // Lòng vòng đua: bãi cỏ quảng trường
        loop(0); g.fillStyle = '#6fa64e'; g.fill();
        // Dãy nhà và vỉa hè sát đường đua (đè lên cả hai phía tim đường)
        loop(0); g.strokeStyle = '#a9a49a'; g.lineWidth = 2 * (ROW1_FRONT + 12); g.stroke();
        loop(0); g.strokeStyle = tiles(g, '#b8694f', '#8e4a36'); g.lineWidth = 2 * (ROW1_FRONT + 0.5); g.stroke();   // gạch đỏ lát vỉa hè
        // Lòng vòng đua lại có cỏ, chừa vỉa hè 15 m quanh đường
        g.save(); loop(0); g.clip();
        g.fillStyle = '#6fa64e'; g.fillRect(B.minX, B.minZ, W_M, H_M);
        loop(0); g.strokeStyle = tiles(g, '#cbc1b0', '#a89c88'); g.lineWidth = 2 * (HALF_W + 15); g.stroke();
        // Lối đi lát đá nối hai sân, vòng sân quanh tháp và đài phun nước
        const [a, b] = plaza;
        g.strokeStyle = '#d9cfbd'; g.lineWidth = 5; g.beginPath(); g.moveTo(a.x, a.z); g.lineTo(b.x, b.z); g.stroke();
        for (const q of plaza) {
          if (q.kind === 'cathedral') {   // sân lát đá bao quanh nhà thờ, rộng hơn khối nhà mỗi bên ~6 m
            g.save(); g.translate(q.x, q.z); g.rotate(-q.yaw);
            g.fillStyle = '#ddd3c0'; g.fillRect(-(28 * q.sc + 6), -(12.5 * q.sc + 6), 2 * (28 * q.sc + 6), 2 * (12.5 * q.sc + 6));
            g.restore();
            continue;
          }
          g.fillStyle = '#ddd3c0'; g.beginPath(); g.arc(q.x, q.z, q.r, 0, Math.PI * 2); g.fill();
          g.strokeStyle = '#b8694f'; g.lineWidth = 0.6; g.beginPath(); g.arc(q.x, q.z, q.r - 1.2, 0, Math.PI * 2); g.stroke();
          g.beginPath(); g.arc(q.x, q.z, q.r * 0.55, 0, Math.PI * 2); g.stroke();
          for (let k = 0; k < 4; k++) {   // lối đi tỏa ra bốn phía sân
            const ang = k * Math.PI / 2 + 0.4;
            g.strokeStyle = '#d9cfbd'; g.lineWidth = 3.5; g.beginPath();
            g.moveTo(q.x + Math.cos(ang) * q.r, q.z + Math.sin(ang) * q.r); g.lineTo(q.x + Math.cos(ang) * (q.r + 30), q.z + Math.sin(ang) * (q.r + 30)); g.stroke();
          }
        }
        if (plane) {   // sân đỗ bê tông dưới máy bay, vạch vàng dẫn đường dọc thân
          g.save(); g.translate(plane.x, plane.z); g.rotate(-plane.yaw);
          const hl = 24 * plane.sc, hw = 8 * plane.sc;
          g.fillStyle = '#b9b7b0'; g.fillRect(-hl, -hw, 2 * hl, 2 * hw);
          g.strokeStyle = '#e8c33a'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(-hl + 1, 0); g.lineTo(hl - 1, 0); g.stroke();
          g.restore();
        }
        g.restore();
        // Bó vỉa trắng đỏ ở mép ngoài khoảng gạch, sát chân nhà
        g.strokeStyle = '#e8e4da'; g.lineWidth = 0.35; loop(ROW1_FRONT + 12.3); g.stroke();
        // Phố ngang cắt qua dãy nhà mặt tiền, nối vỉa hè với con phố phía sau; vạch qua đường ở miệng phố
        for (const c of crossings) {
          const p = path[c.s], tx = -p.nz, tz = p.nx;   // hướng dọc đường đua
          const at = (lat, along) => [p.x + p.nx * lat + tx * along, p.z + p.nz * lat + tz * along];
          g.fillStyle = '#5d6066'; g.beginPath();
          for (const [lat, al] of [[ROW1_FRONT - 3, -CROSS_W / 2], [ROW1_FRONT - 3, CROSS_W / 2], [ROW2_FRONT, CROSS_W / 2], [ROW2_FRONT, -CROSS_W / 2]]) g.lineTo(...at(lat, al));
          g.closePath(); g.fill();
          g.fillStyle = '#eeeae0';
          for (let k = -CROSS_W / 2 + 0.6; k < CROSS_W / 2 - 0.4; k += 1.1) {
            g.beginPath();
            for (const [lat, al] of [[ROW1_FRONT - 2.6, k], [ROW1_FRONT - 2.6, k + 0.55], [ROW1_FRONT + 0.4, k + 0.55], [ROW1_FRONT + 0.4, k]]) g.lineTo(...at(lat, al));
            g.closePath(); g.fill();
          }
        }
      }, false);
      tex.anisotropy = 8;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(W_M, H_M), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
      m.rotation.x = -Math.PI / 2; m.position.set((B.minX + B.maxX) / 2, 0.022, (B.minZ + B.maxZ) / 2);
      m.receiveShadow = true;
      // Ngoài vùng vẽ chi tiết vẫn là phố nhựa, kẻo lộ ruộng của cảnh chung
      const far = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x5d6066, roughness: 0.95 }));
      far.rotation.x = -Math.PI / 2; far.position.set(m.position.x, 0.012, m.position.z);
      root.add(far, m);
      return m;
    })();

    // ---- Dãy nhà: phố ngang giữ chỗ trước, rồi mỗi khối một công trình điểm nhấn, còn lại xếp nhà phố ----
    const KINDS = { HouseA: { w: 4.0, d: 12 }, HouseB: { w: 4.0, d: 12 }, HouseC: { w: 4.5, d: 12 }, HouseD: { w: 6.5, d: 12 },
      Mall: { w: 30, d: 12 }, Hotel: { w: 10, d: 12 }, Apartment: { w: 24, d: 12 }, Office: { w: 18, d: 14 } };
    const placed = { HouseA: [], HouseB: [], HouseC: [], HouseD: [], Mall: [], Hotel: [], Apartment: [], Office: [] };
    const frameAt = (s0, lat) => {
      const p = ctx.pathAt(s0 % LAP);
      return { x: p.x + p.nx * lat, z: p.z + p.nz * lat, yaw: Math.atan2(-p.nx, -p.nz) };
    };
    // Phố ngang: đánh dấu chiếm chỗ cả dải từ vỉa hè tới hết dãy sau để không nhà, cột, cây nào mọc giữa phố
    for (const c of crossings) {
      // Gốc ở mép vỉa hè, thân dải kéo ngược ra xa đường đua (phía -Z cục bộ) tới hết dãy sau
      const f = frameAt(c.s, ROW1_FRONT - 4);
      const pts = rectPoints(f.x, f.z, f.yaw, CROSS_W, ROW2_FRONT + 16 - (ROW1_FRONT - 4));
      for (const [x, z] of pts) { const k = cellOf(x, z); if (k >= 0) occ[k] = 1; }
    }
    // Công trình điểm nhấn giữa khối: TTTM (khối dài) hoặc khách sạn
    const anchors = [];
    crossings.forEach((c, i) => {
      const next = crossings[i + 1] ? crossings[i + 1].s : crossings[0].s + LAP;
      const len = next - c.s - CROSS_W;
      if (len < 24) return;
      const kind = len > 48 && Math.random() < 0.55 ? 'Mall' : Math.random() < 0.6 ? 'Hotel' : null;
      if (!kind) return;
      const mid = c.s + CROSS_W / 2 + len * rand(0.4, 0.6);
      const f = frameAt(mid, ROW1_FRONT), k = KINDS[kind];
      if (!tryClaim(rectPoints(f.x, f.z, f.yaw, k.w, k.d), HALF_W + 16)) return;
      const it = { x: f.x, z: f.z, r: f.yaw, sx: 1, sy: kind === 'Hotel' ? rand(0.9, 1.15) : 1, sz: kind === 'Mall' ? 12 / 18 : 1,
        row: 1, kind, c: blockPal[blockOf(mid)][2] };
      placed[kind].push(it); anchors.push(it);
    });
    // Nhà phố: cùng khối thì cùng bộ màu và chiều cao gần nhau; thỉnh thoảng một căn rộng (HouseD)
    {
      let next = 'HouseA', sx = 1;
      const choose = () => pick(['HouseA', 'HouseA', 'HouseB', 'HouseB', 'HouseC', 'HouseD']);
      for (let s0 = 0; s0 < LAP; s0 += 0.5) {
        const f = frameAt(s0, ROW1_FRONT), k = KINDS[next];
        if (!tryClaim(rectPoints(f.x, f.z, f.yaw, k.w * sx - 0.3, k.d), HALF_W + 16)) continue;
        const b = blockOf(s0), pal = blockPal[b];
        placed[next].push({ x: f.x, z: f.z, r: f.yaw, sx, sy: rand(0.95, 1.12), sz: 1, row: 1, kind: next, s: s0, c: pal[Math.floor(Math.random() * 3)] });
        next = choose(); sx = rand(0.97, 1.04);
      }
    }
    // Dãy sau: toà văn phòng và chung cư đứng thưa, chừa khoảng trồng cây, nhìn ra chân trời thoáng hơn
    for (let s0 = rand(0, 20); s0 < LAP; s0 += 1) {
      const kind = Math.random() < 0.6 ? 'Office' : 'Apartment', k = KINDS[kind];
      const f = frameAt(s0, ROW2_FRONT);
      if (!tryClaim(rectPoints(f.x, f.z, f.yaw, k.w, k.d), ROW2_FRONT - 4)) continue;
      placed[kind].push({ x: f.x, z: f.z, r: f.yaw, sx: 1, sy: kind === 'Office' ? rand(0.8, 1.35) : rand(0.85, 1.15), sz: 1, row: 2, kind,
        c: kind === 'Office' ? pick(OFFICE_TINTS) : pick(PAINTS) });
      s0 += k.w + rand(8, 18);
    }

    for (const kind of ['HouseA', 'HouseB', 'HouseC', 'HouseD', 'Hotel', 'Mall']) {
      const list = placed[kind];
      if (!list.length) continue;
      draw(`${kind}_Wall`, list, { colors: (it) => it.c });
      draw(`${kind}_Trim`, list);
      draw(`${kind}_Sign`, list, { colors: () => pick(SIGN_TINTS) });
      // Ban đêm chỉ khoảng 2/3 số nhà sáng đèn, nhìn mới giống phố thật
      const lit = list.filter(() => Math.random() < 0.68);
      draw(`${kind}_Glass`, lit, { material: houseLit });
      draw(`${kind}_Glass`, list.filter((it) => !lit.includes(it)));
    }
    // Tên TTTM và khách sạn trên bảng hiệu lớn
    for (const it of anchors) {
      const [text, bg, fg] = it.kind === 'Mall' ? pick(MALL_NAMES) : pick(HOTEL_NAMES);
      const w = it.kind === 'Mall' ? 19 : 7.2, h = it.kind === 'Mall' ? 1.9 : 0.8;
      const y = it.kind === 'Mall' ? 13.8 : 9 * 3.2 * it.sy + 0.6;
      const board = ctx.textPlane(text, w, h, bg, fg);
      board.position.set(it.x + Math.sin(it.r) * 0.55, groundY(it.x, it.z) + y, it.z + Math.cos(it.r) * 0.55);
      board.rotation.y = it.r;
      root.add(board);
    }
    for (const kind of ['Office', 'Apartment']) {
      const list = placed[kind];
      draw(`${kind}_Wall`, list, { colors: (it) => it.c });
      draw(`${kind}_Trim`, list);
      draw(`${kind}_Glass`, list, { material: kind === 'Office' ? towerLit : houseLit });
    }
    {
      // Bảng quảng cáo trên nóc vài chung cư, toà văn phòng dãy sau
      const near = placed.Apartment.concat(placed.Office);
      near.slice().sort(() => Math.random() - 0.5).slice(0, BILLBOARDS.length).forEach((it, i) => {
        const [text, bg, fg] = BILLBOARDS[i];
        const board = ctx.textPlane(text, 13, 3.2, bg, fg);
        const h = it.kind === 'Office' ? 8 * 3.6 * it.sy : 6 * 3.1 * it.sy + 0.8;
        const g = new THREE.Group();
        g.position.set(it.x - Math.sin(it.r) * 6, groundY(it.x, it.z) + h, it.z - Math.cos(it.r) * 6);   // giữa nóc
        g.rotation.y = it.r;
        board.position.y = 3.4; g.add(board);
        for (const sx of [-5, 5]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2, 0.25), ctx.mat(0x444a50)); post.position.set(sx, 1, -0.1); g.add(post);
        }
        root.add(g);
      });
    }

    // ---- Bảng hiệu có chữ cho dãy nhà đầu: gộp vào một lưới, một ảnh ghép, một lần vẽ ----
    {
      const COLS = 2, ROWS = Math.ceil(SHOPS.length / COLS), CW = 512, CH = 96;
      const atlas = ctx.canvasTex(CW * COLS, CH * ROWS, (g) => {
        SHOPS.forEach((text, i) => {
          const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH;
          const bg = ['#c62f22', '#1f5fbf', '#f2b61c', '#2e8a4a', '#e8641a', '#7a35b5', '#f4f1e8'][i % 7];
          const fg = bg === '#f2b61c' || bg === '#f4f1e8' ? '#b01e14' : '#ffffff';
          g.fillStyle = bg; g.fillRect(x, y, CW, CH);
          g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(x + 6, y + 6, CW - 12, CH - 12);
          g.fillStyle = fg; g.font = `900 ${CH * 0.56}px "Be Vietnam Pro", sans-serif`;
          const fit = (CW * 0.88) / Math.max(1, g.measureText(text).width);
          if (fit < 1) g.font = `900 ${CH * 0.56 * fit}px "Be Vietnam Pro", sans-serif`;
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + CW / 2, y + CH / 2 + 3);
        });
      }, false);
      const pos = [], uv = [], idx = [];
      const row1 = ['HouseA', 'HouseB', 'HouseC', 'HouseD'].flatMap((k) => placed[k].filter((it) => it.row === 1));
      row1.forEach((it) => {
        const w = (KINDS[it.kind].w - 0.25) * it.sx, h = 0.66 * it.sy, yc = 3.25 * it.sy + groundY(it.x, it.z), zf = 0.27;
        const c = Math.cos(it.r), s = Math.sin(it.r);
        const i = Math.floor(Math.random() * SHOPS.length), u0 = (i % COLS) / COLS, v0 = 1 - (Math.floor(i / COLS) + 1) / ROWS;
        const base = pos.length / 3;
        for (const [lx, ly, u, v] of [[-w / 2, yc - h / 2, u0, v0], [w / 2, yc - h / 2, u0 + 1 / COLS, v0], [w / 2, yc + h / 2, u0 + 1 / COLS, v0 + 1 / ROWS], [-w / 2, yc + h / 2, u0, v0 + 1 / ROWS]]) {
          pos.push(it.x + lx * c + zf * s, ly, it.z - lx * s + zf * c); uv.push(u, v);
        }
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      root.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: atlas })));
      tris += idx.length / 3;
      // Bàn ghế quán cóc dưới mái hiên vài căn, sát mặt tiền
      const cafes = [];
      row1.forEach((it) => {
        if (Math.random() > 0.4) return;
        const c = Math.cos(it.r), s = Math.sin(it.r);
        for (const lx of [-0.9, 0.9]) {
          if (Math.random() < 0.35) continue;
          const lz = rand(1.0, 1.4);
          const cx = it.x + lx * it.sx * c + lz * s, cz = it.z - lx * it.sx * s + lz * c;
          if (!claimCircle(cx, cz, 0.8)) continue;
          cafes.push({ x: it.x + lx * it.sx * c + lz * s, z: it.z - lx * it.sx * s + lz * c, r: rand(0, 6.3), c: pick(STOOL_TINTS) });
        }
      });
      draw('Cafe_Table', cafes);
      draw('Cafe_Stools', cafes, { colors: (it) => it.c });
    }

    // ---- Vỉa hè ngoài: cột điện, đèn đường, cây sao, đèn giao thông; dây điện nối các cột ----
    const poles = [], lamps = [], trees = [], lights = [];
    const sideItem = (lat, r, minDist) => (s) => {
      const p = path[Math.floor(s) % path.length];
      const x = p.x + p.nx * lat, z = p.z + p.nz * lat;
      return claimCircle(x, z, r, minDist) ? { x, z, p } : null;
    };
    // Xe bánh mì đậu sát hàng rào đường đua (hàng rào cách tim đường HALF_W + 0,12, hàng khán giả đầu từ HALF_W + 2,2):
    // khe giữa vừa một xe, thân xe chạy dọc đường, bảng hiệu quay ra đường đua. Cách nhau 25–35 m; chừa chân cổng
    // chào và các rạp che nắng (cắm mỗi 30 m, lấn tới HALF_W + 1,4)
    {
      const CART_LAT = HALF_W + 1.25, carts = [];
      const nearCanopy = (s0) => { const m = ((s0 % 30) + 30) % 30; return m < 4.5 || m > 25.5; };
      const nearGate = (s0) => { const d = ((s0 - ctx.START_S) % LAP + LAP) % LAP; return Math.min(d, LAP - d) < 9; };
      for (let s = rand(8, 18); s < LAP; s += rand(25, 35)) {
        for (let d = 0; d < 9; d += 1.5) {
          const s1 = s + d;
          if (nearCanopy(s1) || nearGate(s1)) continue;
          const p = ctx.pathAt(s1 % LAP);
          const x = p.x + p.nx * CART_LAT, z = p.z + p.nz * CART_LAT;
          if (!claimCircle(x, z, 0.3, HALF_W + 0.9)) continue;
          carts.push({ x, z, y: ctx.sideY(s1 % LAP, CART_LAT) - groundY(x, z), r: Math.atan2(-p.nx, -p.nz) });
          break;
        }
      }
      draw('BanhMi_A', carts, { extra: true });
      draw('BanhMi_B', carts, { extra: true });
    }
    {
      const polePlace = sideItem(POLE_LAT, 0.6, HALF_W + 14.8), lampPlace = sideItem(POLE_LAT + 0.6, 0.6, HALF_W + 15.2);
      const treePlace = sideItem(TREE_LAT, 1.2, HALF_W + 15.5);
      for (let s = 3; s < LAP; s += 1) {
        const phase = Math.floor(s) % 26;
        if (phase === 0) { const q = polePlace(s); if (q) poles.push({ ...q, s, r: Math.atan2(-q.p.nx, -q.p.nz) }); }
        if (phase === 13) { const q = lampPlace(s); if (q) lamps.push({ ...q, r: Math.atan2(-q.p.nx, -q.p.nz) }); }
        if (phase === 7 || phase === 19) { const q = treePlace(s); if (q) trees.push({ ...q, r: rand(0, 6.3), sx: rand(0.78, 0.95) }); }
      }
      // Phía trong vòng: đèn và cây ven quảng trường
      const innerLamp = sideItem(-(HALF_W + 14.5), 0.6, HALF_W + 14.3), innerTree = sideItem(-(HALF_W + 16), 1.2, HALF_W + 15.5);
      for (let s = 10; s < LAP; s += 1) {
        const phase = Math.floor(s) % 30;
        if (phase === 0) { const q = innerLamp(s); if (q) lamps.push({ ...q, r: Math.atan2(q.p.nx, q.p.nz) }); }
        if (phase === 15) { const q = innerTree(s); if (q) trees.push({ ...q, r: rand(0, 6.3), sx: rand(0.8, 1.0) }); }
      }
    }
    // Đèn tín hiệu hai bên miệng mỗi phố ngang
    for (const c of crossings) {
      const p = path[c.s], tx = -p.nz, tz = p.nx;
      for (const side of [-1, 1]) {
        const x = p.x + p.nx * (POLE_LAT + 0.2) + tx * side * (CROSS_W / 2 + 0.8), z = p.z + p.nz * (POLE_LAT + 0.2) + tz * side * (CROSS_W / 2 + 0.8);
        if (claimCircle(x, z, 0.5, HALF_W + 14.6)) lights.push({ x, z, s: c.s, r: Math.atan2(-p.nx, -p.nz) });
      }
    }
    draw('PowerPole', poles);
    draw('StreetLamp', lamps);
    draw('StreetLamp_Head', lamps, { material: lampLit });
    draw('TrafficLight', lights);
    draw('TrafficLight_Bulbs', lights, { material: signalLit });

    // Dây điện: mỗi nhịp vài sợi võng xuống, thêm dây rẽ vào nhà; đúng kiểu dây điện chằng chịt của phố
    {
      const segs = [];
      const sag = (a, b, drop, n = 8) => {
        for (let i = 0; i < n; i++) {
          const t0 = i / n, t1 = (i + 1) / n;
          for (const t of [t0, t1]) segs.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t);
        }
      };
      const attach = (pole, lx, h) => {
        const c = Math.cos(pole.r), s = Math.sin(pole.r);
        return [pole.x + lx * c, groundY(pole.x, pole.z) + h, pole.z - lx * s];
      };
      const sorted = poles.slice().sort((a, b) => a.s - b.s);
      sorted.forEach((a, i) => {
        const b = sorted[(i + 1) % sorted.length];
        const span = Math.hypot(a.x - b.x, a.z - b.z);
        if (span > 40 || span < 5 || distToTrack((a.x + b.x) / 2, (a.z + b.z) / 2) < HALF_W + 13) return;
        for (const [lx, h, d] of [[-0.85, 8.75, 0.5], [0.35, 8.75, 0.6], [0.85, 8.75, 0.55], [-0.65, 7.95, 0.8], [0.65, 7.95, 0.9]]) sag(attach(a, lx, h), attach(b, lx, h), d * span / 26);
        for (const [h, d] of [[6.9, 1.3], [6.6, 1.6], [5.5, 1.1]]) sag(attach(a, 0.2, h), attach(b, 0.2, h), d * span / 26 * rand(0.8, 1.3));
        // Dây rẽ vào hai căn nhà gần cột; mặt trước (+Z cục bộ) của cột nhìn ra đường đua nên nhà nằm phía -Z
        for (let k = 0; k < 2; k++) {
          const c = Math.cos(a.r), s = Math.sin(a.r), back = ROW1_FRONT - POLE_LAT + 0.2, along = rand(-6, 6);
          const tx = a.x + along * c - back * s, tz = a.z - along * s - back * c;
          if (distToTrack(tx, tz) < HALF_W + 15) continue;
          sag(attach(a, 0.2, 6.9), [tx, groundY(tx, tz) + rand(5.6, 7.6), tz], 0.35, 4);
        }
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
      root.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x1c1c1e })));
    }

    // ---- Xe máy dựng thành hàng trên vỉa hè (thấp ~1,1 m), ngoài vùng khán giả ----
    {
      const bikes = [];
      for (let s = rand(0, 10); s < LAP; s += rand(9, 22)) {
        const n = 2 + Math.floor(Math.random() * 5), lat = rand(18.2, 19.6);
        for (let k = 0; k < n; k++) {
          const p = path[Math.floor(s + k * 0.9) % path.length];
          const x = p.x + p.nx * lat, z = p.z + p.nz * lat;
          if (!claimCircle(x, z, 0.45, HALF_W + 11.6)) continue;
          bikes.push({ x, z, r: Math.atan2(p.nx, p.nz) + rand(-0.35, 0.35), c: pick(BIKE_TINTS) });
        }
        s += n;
      }
      draw('Motorbike_Body', bikes, { colors: (it) => it.c });
      draw('Motorbike_Rest', bikes);
      // Xe bánh mì đậu sát mép vỉa hè, hướng ra đường
      const carts = [];
      for (let s = 40; s < LAP; s += rand(55, 80)) {
        const p = path[Math.floor(s) % path.length];
        const x = p.x + p.nx * 22.4, z = p.z + p.nz * 22.4;
        if (claimCircle(x, z, 1.1, HALF_W + 15)) carts.push({ x, z, r: Math.atan2(-p.nx, -p.nz) });
      }
      draw('FoodCart', carts);
      draw('FoodCart_Sign', carts, { colors: () => pick(SIGN_TINTS) });
    }

    // ---- Quảng trường trong lòng vòng: tháp đồng hồ, đài phun nước, ki-ốt, ghế đá, bồn hoa, cây xanh ----
    {
      const [clock, fountain] = plaza;
      claimCircle(fountain.x, fountain.z, fountain.r);
      const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
      if (clock.kind === 'cathedral') {
        const c = Math.cos(clock.yaw), sn = Math.sin(clock.yaw), hl = 28 * clock.sc + 4, hd = 12.5 * clock.sc + 4;
        for (let lx = -hl; lx <= hl; lx += 0.4) for (let lz = -hd; lz <= hd; lz += 0.4) {
          const k = cellOf(clock.x + lx * c + lz * sn, clock.z - lx * sn + lz * c);
          if (k >= 0) occ[k] = 1;
        }
        const it = [{ x: clock.x, z: clock.z, r: clock.yaw, sx: clock.sc }];
        draw('Cathedral', it, { shadow: true });
        draw('Cathedral_House', it);
        if (ctx.landmark) ctx.landmark(clock.x, clock.z, 34 * clock.sc);
      } else {
        claimCircle(clock.x, clock.z, clock.r);
        // Mặt đồng hồ chéo 45° so với trục để nhìn từ đường đua phía nào cũng thấy một mặt
        draw('ClockTower', [{ x: clock.x, z: clock.z, r: Math.PI / 4 }]);
        draw('ClockTower_Face', [{ x: clock.x, z: clock.z, r: Math.PI / 4 }], { material: clockLit });
      }
      if (plane) {
        // Giữ chỗ cả hình chữ nhật thân và cánh: cây, ghế, đèn không mọc xuyên máy bay
        const c = Math.cos(plane.yaw), sn = Math.sin(plane.yaw), hl = 22 * plane.sc, hw = 18.5 * plane.sc;
        for (let lx = -hl; lx <= hl; lx += 0.4) for (let lz = -hw; lz <= hw; lz += 0.4) {
          const k = cellOf(plane.x + lx * c + lz * sn, plane.z - lx * sn + lz * c);
          if (k >= 0) occ[k] = 1;
        }
        const it = [{ x: plane.x, z: plane.z, r: plane.yaw, sx: plane.sc }];
        for (const name of Object.keys(props).filter((n) => n.startsWith('Plane_'))) draw(name, it, { shadow: true });
      }
      draw('Fountain', [{ x: fountain.x, z: fountain.z, sx: 1.1 }]);
      draw('Fountain_Water', [{ x: fountain.x, z: fountain.z, sx: 1.1 }], { material: fountainLit });
      const benches = [], planters = [], kiosks = [], parkCafe = [], plazaLamps = [];
      for (const q of plaza.filter((q) => q.kind !== 'cathedral')) {
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4 + 0.4 + Math.PI / 8, r = q.r - 2.2;
          const x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r;
          (k % 2 ? benches : planters).push({ x, z, r: yawTo(x, z, q.x, q.z) });
        }
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI / 2 + 0.4 + Math.PI / 4, r = q.r + 1.5;
          const x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r;
          if (distToTrack(x, z) > HALF_W + 14.5) plazaLamps.push({ x, z, r: yawTo(x, z, q.x, q.z) });
        }
      }
      // Ki-ốt và quán cà phê ngoài trời quanh đài phun nước
      for (let k = 0; k < 3; k++) {
        const a = rand(0, 6.3), r = fountain.r + rand(3, 7);
        const x = fountain.x + Math.cos(a) * r, z = fountain.z + Math.sin(a) * r;
        if (distToTrack(x, z) > HALF_W + 15 && claimCircle(x, z, 2)) kiosks.push({ x, z, r: yawTo(x, z, fountain.x, fountain.z) });
      }
      for (let k = 0; k < 14; k++) {
        const a = rand(0, 6.3), r = fountain.r + rand(1.5, 6);
        const x = fountain.x + Math.cos(a) * r, z = fountain.z + Math.sin(a) * r;
        if (distToTrack(x, z) > HALF_W + 9 && claimCircle(x, z, 1.1)) parkCafe.push({ x, z, r: rand(0, 6.3), c: pick(STOOL_TINTS) });
      }
      // Bồn hoa thấp dọc mép trong đường đua, chen giữa cây và đèn
      for (let s = 5; s < LAP; s += 11) {
        const p = path[s];
        const x = p.x - p.nx * (HALF_W + 9.5), z = p.z - p.nz * (HALF_W + 9.5);
        if (claimCircle(x, z, 1.3, HALF_W + 9)) planters.push({ x, z, r: Math.atan2(p.nx, p.nz) });
      }
      draw('Bench', benches);
      draw('Kiosk', kiosks);
      draw('Cafe_Table', parkCafe);
      draw('Cafe_Stools', parkCafe, { colors: (it) => it.c });
      draw('Planter', planters);
      draw('StreetLamp', plazaLamps);
      draw('StreetLamp_Head', plazaLamps, { material: lampLit });
      lamps.push(...plazaLamps);
      // Cây công viên trồng thẳng hàng: hai hàng dọc lối đi nối hai sân, một vòng quanh mỗi sân; bồn hoa xen giữa
      const okPark = (x, z) => inside(x, z) && distToTrack(x, z) > HALF_W + 18;
      {
        const [a, b] = plaza, len = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / len, uz = (b.z - a.z) / len;
        for (let d = a.r + 4; d < len - b.r - 3; d += 8) {
          for (const side of [-1, 1]) {
            const x = a.x + ux * d - uz * side * 5, z = a.z + uz * d + ux * side * 5;
            if (okPark(x, z) && claimCircle(x, z, 1.6)) trees.push({ x, z, r: rand(0, 6.3), sx: 0.9 });
          }
          const fx = a.x + ux * (d + 4), fz = a.z + uz * (d + 4);
          for (const side of [-1, 1]) {
            const x = fx - uz * side * 4, z = fz + ux * side * 4;
            if (okPark(x, z) && claimCircle(x, z, 1.3)) planters.push({ x, z, r: Math.atan2(ux, uz) + Math.PI / 2 });
          }
        }
      }
      for (const q of plaza.filter((q) => q.kind !== 'cathedral')) {
        for (let k = 0; k < 12; k++) {
          const ang = k * Math.PI / 6 + 0.13, x = q.x + Math.cos(ang) * (q.r + 6), z = q.z + Math.sin(ang) * (q.r + 6);
          if (okPark(x, z) && claimCircle(x, z, 1.6)) trees.push({ x, z, r: rand(0, 6.3), sx: rand(0.85, 1.0) });
        }
      }
    }
    // Cây dọc vỉa hè con phố phía sau, trước dãy toà văn phòng
    for (let s0 = 6; s0 < LAP; s0 += 14) {
      const p = path[Math.floor(s0) % path.length];
      const x = p.x + p.nx * (ROW2_FRONT - 2), z = p.z + p.nz * (ROW2_FRONT - 2);
      if (claimCircle(x, z, 1.4, ROW2_FRONT - 4)) trees.push({ x, z, r: rand(0, 6.3), sx: rand(0.8, 0.95) });
    }
    draw('StreetTree', trees);

    // ---- Xe cộ chạy trên con phố phía sau: hai làn ngược chiều, ô tô, taxi, xe buýt ----
    {
      // Làn xe = đường lệch song song với tim đường đua; ở góc lõm đường lệch tự cắt nhau nên bỏ các điểm bị kéo
      // lại gần đường đua, xe sẽ cắt chéo qua góc
      const lane = (lat, dir) => {
        let pts = path.map((p) => [p.x + p.nx * lat, p.z + p.nz * lat]).filter(([x, z]) => distToTrack(x, z) > lat - 1.5);
        if (dir < 0) pts = pts.reverse();
        const cum = [0];
        for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
        return { pts, cum, len: cum[cum.length - 1] };
      };
      const lanes = [lane(BACK_ST - 1.8, 1), lane(BACK_ST + 1.8, -1)];
      const at = (L, d, out) => {
        d = ((d % L.len) + L.len) % L.len;
        let lo = 0, hi = L.cum.length - 1;
        while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L.cum[m] <= d) lo = m; else hi = m; }
        const a = L.pts[lo], b = L.pts[(lo + 1) % L.pts.length], t = (d - L.cum[lo]) / Math.max(1e-6, L.cum[lo + 1] - L.cum[lo]);
        out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.r = Math.atan2(b[0] - a[0], b[1] - a[1]);   // đầu xe (+Z cục bộ) theo chiều chạy
        return out;
      };
      const vehicles = [];
      lanes.forEach((L, li) => {
        const n = Math.max(4, Math.round(L.len / 70));
        for (let i = 0; i < n; i++) vehicles.push({ L, d: (i / n) * L.len + rand(-8, 8), v: rand(7, 10), bus: i % 6 === 2, c: pick(CAR_TINTS), li });
      });
      const cars = vehicles.filter((v) => !v.bus), buses = vehicles.filter((v) => v.bus);
      const mk = (list, body, rest, colors) => {
        const b = new THREE.InstancedMesh(props[body].geometry, props[body].material, Math.max(1, list.length));
        const r = new THREE.InstancedMesh(props[rest].geometry, props[rest].material, Math.max(1, list.length));
        list.forEach((v, i) => b.setColorAt(i, col.setHex(colors(v))));
        b.count = r.count = list.length;
        b.frustumCulled = r.frustumCulled = false;
        root.add(b, r);
        tris += ((props[body].geometry.index?.count || 0) + (props[rest].geometry.index?.count || 0)) / 3 * list.length;
        return [b, r];
      };
      const carMesh = mk(cars, 'Car_Body', 'Car_Rest', (v) => v.c);
      const busMesh = mk(buses, 'Bus_Body', 'Bus_Rest', () => pick([0x2e9a50, 0x2a6fd6, 0xd6372a]));
      const pos = {};
      let last = performance.now();
      // Không có vòng cập nhật riêng cho cảnh: chạy xe ngay trước khi vẽ (chỉ khi cảnh đang hiện)
      carMesh[0].onBeforeRender = () => {
        const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
        const place = (list, [b, r]) => {
          list.forEach((v, i) => {
            v.d += v.v * dt;
            at(v.L, v.d, pos);
            dummy.position.set(pos.x, groundY(pos.x, pos.z), pos.z); dummy.rotation.set(0, pos.r, 0); dummy.scale.setScalar(1);
            dummy.updateMatrix(); b.setMatrixAt(i, dummy.matrix); r.setMatrixAt(i, dummy.matrix);
          });
          b.instanceMatrix.needsUpdate = r.instanceMatrix.needsUpdate = true;
        };
        place(cars, carMesh); place(buses, busMesh);
      };
      // Trạm xe buýt trên vỉa hè phía dãy sau, nhìn ra phố
      const stops = [];
      for (let s0 = 30; s0 < LAP; s0 += rand(110, 150)) {
        const p = path[Math.floor(s0) % path.length];
        const x = p.x + p.nx * (ROW2_FRONT - 1.6), z = p.z + p.nz * (ROW2_FRONT - 1.6);
        if (claimCircle(x, z, 2.2, ROW2_FRONT - 4)) stops.push({ x, z, r: Math.atan2(-p.nx, -p.nz) });
      }
      draw('BusStop', stops);
      draw('BusStop_Sign', stops, { colors: () => 0x2a6fd6 });
    }

    // ---- Dây cờ đuôi nheo vắt ngang miệng mỗi phố ngang ----
    {
      const flags = [];
      for (const c of crossings) {
        const p = path[c.s], tx = -p.nz, tz = p.nx;
        const lat = ROW1_FRONT + 1.5, half = CROSS_W / 2 + 1.5;
        const n = Math.round(half * 2 / 0.75);
        for (let i = 0; i <= n; i++) {
          const t = i / n, al = -half + 2 * half * t;
          const x = p.x + p.nx * lat + tx * al, z = p.z + p.nz * lat + tz * al;
          flags.push({ x, z, y: 8.2 - 1.6 * 4 * t * (1 - t), r: Math.atan2(-tz, tx), c: FLAG_TINTS[i % FLAG_TINTS.length] });
        }
      }
      draw('Flag', flags, { colors: (it) => it.c, extra: true });
    }

    // ---- Trên trời: khinh khí cầu trôi chậm, khinh khí cầu dài kéo băng rôn bay vòng quanh phố ----
    {
      const cx = (ctx.TRACK_PATH.minX + ctx.TRACK_PATH.maxX) / 2, cz = (ctx.TRACK_PATH.minZ + ctx.TRACK_PATH.maxZ) / 2;
      const balloons = [0xd6372a, 0xf2b61c, 0x2a6fd6, 0x2e9a50, 0xe8641a].map((c, i) => ({
        a: i * 1.26 + rand(-0.3, 0.3), rad: rand(120, 190), h: rand(45, 80), c, sp: rand(0.006, 0.012) * (i % 2 ? 1 : -1), ph: rand(0, 6),
      }));
      const env = new THREE.InstancedMesh(props.Balloon_Env.geometry, props.Balloon_Env.material, balloons.length);
      const rest = new THREE.InstancedMesh(props.Balloon_Rest.geometry, props.Balloon_Rest.material, balloons.length);
      balloons.forEach((b, i) => env.setColorAt(i, col.setHex(b.c)));
      env.frustumCulled = rest.frustumCulled = false;
      root.add(env, rest);
      const blimp = new THREE.Group();
      const bb = new THREE.Mesh(props.Blimp_Body.geometry, props.Blimp_Body.material), br = new THREE.Mesh(props.Blimp_Rest.geometry, props.Blimp_Rest.material);
      // Mô hình dựng theo trục Blender: thân dọc Y, game đọc ra trục -Z
      blimp.add(bb, br);
      for (const side of [-1, 1]) {
        const t = ctx.textPlane('ĐUA BÒ PHỐ THỊ', 16, 2.6, '#c0321e', '#ffd34d');
        t.position.set(side * 3.25, 0, 0); t.rotation.y = side * Math.PI / 2;
        blimp.add(t);
      }
      root.add(blimp);
      let t0 = performance.now();
      env.onBeforeRender = () => {
        const t = (performance.now() - t0) / 1000;
        balloons.forEach((b, i) => {
          const a = b.a + t * b.sp;
          dummy.position.set(cx + Math.cos(a) * b.rad, b.h + Math.sin(t * 0.4 + b.ph) * 2.5, cz + Math.sin(a) * b.rad);
          dummy.rotation.set(0, t * 0.05 + b.ph, 0); dummy.scale.setScalar(1.3); dummy.updateMatrix();
          env.setMatrixAt(i, dummy.matrix); rest.setMatrixAt(i, dummy.matrix);
        });
        env.instanceMatrix.needsUpdate = rest.instanceMatrix.needsUpdate = true;
        const a = t * 0.02;
        blimp.position.set(cx + Math.cos(a) * 150, 70 + Math.sin(t * 0.3) * 2, cz + Math.sin(a) * 150);
        blimp.rotation.y = -a;   // mũi hướng theo chiều bay quanh tâm
      };
    }

    // ---- Chim: bồ câu lượn quanh tháp đồng hồ và đài phun nước, đàn én băng ngang nóc nhà ----
    {
      const T = ctx.TRACK_PATH;
      ctx.extra(ctx.add(makeBirds(THREE, { bounds: T, color: 0x8d93a0, wingColor: 0xc3c8d2, size: 1.15, flapHz: 3.6, groups:
        plaza.map((q, i) => ({ type: 'circle', count: 8, x: q.x, z: q.z, r: 15 + i * 4, y: 11 + i * 4, speed: 0.75 })) })));
      ctx.extra(ctx.add(makeBirds(THREE, { bounds: T, color: 0x23252c, wingColor: 0x191b21, size: 1.0, flapHz: 4.5, groups: [
        { type: 'flock', count: 7, y: 12, speed: 12, spacing: 2 },
        { type: 'flock', count: 5, y: 18, speed: 13, spacing: 2 },
      ] })));
    }

    // ---- Cao ốc kính làm nền chân trời ----
    {
      const towers = [];
      const cx = (ctx.TRACK_PATH.minX + ctx.TRACK_PATH.maxX) / 2, cz = (ctx.TRACK_PATH.minZ + ctx.TRACK_PATH.maxZ) / 2;
      for (let k = 0; k < 600 && towers.length < 24; k++) {
        const a = rand(0, Math.PI * 2), r = rand(150, 240);
        const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        const d = farDist(x, z);
        if (d < 100 || d > 190 || towers.some((t) => Math.hypot(t.x - x, t.z - z) < 30)) continue;
        towers.push({ x, z, r: rand(0, 6.3), sx: rand(0.9, 1.2), sy: rand(0.75, 1.3), kind: pick(['TowerA', 'TowerB', 'TowerC']) });
      }
      for (const kind of ['TowerA', 'TowerB', 'TowerC']) {
        const list = towers.filter((t) => t.kind === kind);
        draw(`${kind}_Body`, list);
        draw(`${kind}_Glass`, list, { material: towerLit });
      }
    }

    // ---- Dây đèn hai bên đường đua: bóng vàng ấm xen bóng màu kiểu phố đi bộ ngày hội ----
    tris += stringLights(ctx, { tints: BULB_TINTS }).tris;

    // ---- Quầng sáng quanh bóng đèn đường buổi tối: một đám điểm cộng sáng, một lần vẽ ----
    const halo = (() => {
      const tex = ctx.canvasTex(64, 64, (g) => {
        const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.3, 'rgba(255,210,140,.45)'); gr.addColorStop(1, 'rgba(255,200,120,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      }, false);
      const pts = [];
      for (const l of lamps) {
        // Đầu đèn cách trụ 1,8 m theo hướng +Z cục bộ (mặt trước của trụ)
        pts.push(l.x + Math.sin(l.r) * 1.8, groundY(l.x, l.z) + 7.7, l.z + Math.cos(l.r) * 1.8);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const m = new THREE.PointsMaterial({ map: tex, size: 6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const obj = new THREE.Points(geo, m);
      obj.visible = false;
      root.add(obj);
      return obj;
    })();

    // ---- Bật đèn theo buổi: đọc độ sáng màu sương mù của cảnh (tối hẳn chỉ có ở buổi tối) ----
    {
      const fogC = new THREE.Color();
      ground.frustumCulled = false;
      ground.onBeforeRender = (renderer, scene) => {
        if (!scene.fog) return;
        fogC.copy(scene.fog.color);
        const lum = 0.2126 * fogC.r + 0.7152 * fogC.g + 0.0722 * fogC.b;
        const t = Math.min(1, Math.max(0, (0.3 - lum) / 0.22));
        const glow = t * t * (3 - 2 * t);
        houseLit.emissiveIntensity = glow * 0.95;
        towerLit.emissiveIntensity = glow * 0.55;
        lampLit.emissiveIntensity = glow * 2.2;
        clockLit.emissiveIntensity = glow * 1.1;
        fountainLit.emissiveIntensity = glow * 0.6;
        signalLit.emissiveIntensity = 0.25 + glow * 0.6;
        halo.material.opacity = glow * 0.85;
        halo.visible = glow > 0.02;
      };
    }

    console.info(`[Sài Gòn] ${Object.values(placed).reduce((n, l) => n + l.length, 0)} nhà, ${crossings.length} phố ngang, ${anchors.length} công trình lớn, ${trees.length} cây, ~${Math.round(tris / 1000)}k tam giác`);
  },
};
