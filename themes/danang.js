// Cảnh Đà Nẵng: vòng đua bầu dục dài, hai cạnh dài vắt qua sông Hàn. Vòng khép kín cắt dòng sông hai lần: cạnh
// xuất phát chạy trên Cầu Rồng (thân rồng vàng uốn sóng dọc lề trong, đầu rồng ngẩng cao ở cuối cầu), cạnh về chạy trên
// một cầu dây văng một trụ nghiêng. Hai bờ là phố cao tầng, vòng đu quay ven sông, xa xa là bán đảo Sơn Trà.
// Cầu là đoạn dốc chung của game: ba dốc 4 m chồng nhau thành mặt cầu phẳng 60 m giữa hai đoạn dốc dẫn 30 m.
// Toàn bộ dựng bằng code, không có mô hình tải về.
import { stringLights } from './lights.js';

const DECK_H = 4;                    // độ cao mặt cầu so với mặt sông (đỉnh các dốc)
const BRIDGES = [
  // Cầu dây văng ở cạnh dưới ngay sau đoạn xuất phát, Cầu Rồng ở cạnh trên (chủ kênh muốn rồng xuất hiện ở chặng cuối):
  // sông nối tâm hai cầu chạy dọc giữa lòng vòng đua. Kiểm bằng riverDist dọc đường: ngập s 122–174 và 424–476 (gọn
  // trong mặt cầu phẳng), không ngập chỗ nào khác
  // Cổng chào đầu cầu: câu chào to kiểu băng rôn chào mừng ngoài phố Đà Nẵng, dòng nhỏ bên dưới
  { c: 148, kind: 'cable', gate: [['ĐÀ NẴNG CHÀO MỪNG QUÝ KHÁCH', 'Thành phố đáng sống · Sông Hàn thơ mộng'],
    ['ĐÀ NẴNG – THÀNH PHỐ ĐÁNG SỐNG', 'Người Đà Nẵng thân thiện, mến khách']] },
  { c: 450, kind: 'dragon', gate: [['CẦU RỒNG CHÀO ĐÓN CÁC CHIẾN BÒ', 'Rồng vàng phun lửa · Tăng tốc về đích!'],
    ['ĐÀ NẴNG HẸN GẶP LẠI', 'Chúc quý khách thượng lộ bình an']] },
];
const RAMP = 30;                     // nửa chiều dài mỗi dốc; cầu trải từ c - 2·RAMP tới c + 2·RAMP
const RIVER_HALF = 21;               // nửa bề rộng mặt sông (mặt cầu phẳng dài 60 m phủ qua sông và hai bờ kè)
const OUTER = 11.6;                  // mép ngoài mặt cầu (khán giả chung đứng tới ~10,5 m)
// Cầu Rồng nới rộng lề ngoài làm làn riêng cho thân rồng, ra ngoài hàng khán giả: rồng nằm bên phải đàn bò (chủ kênh
// muốn khi đàn bò chạy tới thì thấy rõ rồng); lề trong giữ như cầu thường
const DRAGON_OUTER = 15.8;
const DRAGON_LAT = 13;
const SLAB = 1.4;                    // bề dày dầm mặt cầu đoạn trên sông

export default {
  name: 'Cầu Rồng Đà Nẵng',
  icon: '',
  groundTint: 0xc4d0b4,
  skirtTint: 0xc8c6c0,
  // Rồng vàng và phố lên đèn mới đẹp: cảnh này ưu tiên buổi tối, còn lại là buổi sáng (0 sáng, 1 trưa, 3 tối; bỏ chiều)
  tod: [0, 3, 3],
  track: {
    // Chủ kênh chê bầu dục cũ thẳng quá: cạnh trái uốn chữ S hai lần, cạnh phải lượn nhẹ trước vạch đích; chỉ giữ thẳng
    // đoạn xuất phát và hai cạnh có cầu. Kiểm bằng tools/track_check.py: cong nhỏ nhất 16 m, hai đoạn cách nhau 61 m,
    // đoạn xuất phát lệch 1 độ
    shape: [[45, 30], [45, -10], [45, -45], [47, -88], [32, -116], [2, -122], [-30, -122], [-60, -122], [-88, -110], [-90, -78],
      [-96, -44], [-77, -10], [-60, 15], [-77, 45], [-94, 75], [-77, 105], [-90, 135], [-76, 168], [-44, 184], [-10, 184],
      [24, 184], [49, 170], [58, 140], [44, 110], [52, 80], [45, 55]],
    // Mỗi cầu ba dốc cách nhau đúng nửa chiều dài: hai dốc kề nhau cộng lại phẳng đúng 4 m
    hills: BRIDGES.flatMap(({ c }) => [[c - RAMP, RAMP, DECK_H], [c, RAMP, DECK_H], [c + RAMP, RAMP, DECK_H]]),
  },

  async build(ctx) {
    const { THREE, root, rand, pick, pathAt, sideY, trackY, distToTrack, HALF_W, LAP, canvasTex, textPlane } = ctx;
    const dummy = new THREE.Object3D(), col = new THREE.Color(), q = {};
    const glowMats = [];             // vật liệu tự sáng mạnh dần khi trời tối
    let tris = 0;

    // ---------- Sông Hàn ----------
    // Tim sông là đường nối hai giữa cầu (hai cạnh dài vắt qua sông cùng một chỗ)
    const pA = pathAt(BRIDGES[0].c), pB = pathAt(BRIDGES[1].c);
    const mid = new THREE.Vector3((pA.x + pB.x) / 2, 0, (pA.z + pB.z) / 2);
    const rdir = new THREE.Vector2(pB.x - pA.x, pB.z - pA.z).normalize();
    const rnorm = new THREE.Vector2(-rdir.y, rdir.x);
    const riverYaw = Math.atan2(-rdir.y, rdir.x);
    const riverDist = (x, z) => (x - mid.x) * rnorm.x + (z - mid.z) * rnorm.y;   // khoảng cách có dấu tới tim sông
    const alongRiver = (x, z) => (x - mid.x) * rdir.x + (z - mid.z) * rdir.y;
    const atRiver = (u, v, out = new THREE.Vector3()) => out.set(mid.x + rdir.x * u + rnorm.x * v, 0, mid.z + rdir.y * u + rnorm.y * v);

    const waterTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#2a6f8c'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        g.strokeStyle = `rgba(${200 + Math.random() * 55},${230 + Math.random() * 25},255,${0.08 + Math.random() * 0.18})`;
        g.lineWidth = 1 + Math.random() * 2;
        const x = Math.random() * w, y = Math.random() * h, l = 6 + Math.random() * 22;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 2, x + l, y); g.stroke();
      }
    });
    waterTex.repeat.set(60, 3);
    const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0xffffff, roughness: 0.18, metalness: 0.25 });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1200, RIVER_HALF * 2).rotateX(-Math.PI / 2), waterMat);
    water.position.set(mid.x, 0.025, mid.z); water.rotation.y = riverYaw; water.receiveShadow = true;
    root.add(water);
    // Bờ kè đá hai bên sông, đường dạo ven sông lát gạch
    const quayMat = new THREE.MeshStandardMaterial({ color: 0x9a968c, roughness: 0.9 });
    const walkTex = canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#b9b2a4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9c9586'; g.lineWidth = 2;
      for (let i = 0; i <= w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    });
    walkTex.repeat.set(300, 2);
    for (const side of [-1, 1]) {
      const quay = new THREE.Mesh(new THREE.BoxGeometry(1200, 0.7, 1.2), quayMat);
      atRiver(0, side * (RIVER_HALF + 0.6), quay.position); quay.position.y = 0.2; quay.rotation.y = riverYaw; root.add(quay);
      const walk = new THREE.Mesh(new THREE.PlaneGeometry(1200, 7).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: walkTex, roughness: 0.95 }));
      atRiver(0, side * (RIVER_HALF + 4.7), walk.position); walk.position.y = 0.02; walk.rotation.y = riverYaw; walk.receiveShadow = true; root.add(walk);
    }
    // Bóng đèn phố in trên mặt sông buổi tối: vệt màu dọc mặt nước trước hai bờ
    const streakTex = canvasTex(16, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.15, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, false);
    const streakMat = new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: false });
    const streakGeo = new THREE.PlaneGeometry(1.4, 16).rotateX(-Math.PI / 2).translate(0, 0, 8);
    const streaks = new THREE.InstancedMesh(streakGeo, streakMat, 90);
    for (let i = 0; i < 90; i++) {
      const side = i % 2 ? 1 : -1, u = rand(-280, 280);
      if (Math.abs(u) < 70) { dummy.scale.setScalar(0); }
      else { dummy.scale.set(rand(0.6, 1.4), 1, rand(0.6, 1.1)); }
      atRiver(u, side * (RIVER_HALF - 0.5), dummy.position); dummy.position.y = 0.04;
      dummy.rotation.set(0, riverYaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2), 0); dummy.updateMatrix();
      streaks.setMatrixAt(i, dummy.matrix);
      streaks.setColorAt(i, col.setHex(pick([0xffc860, 0xff7ab0, 0x7ac8ff, 0xffe27a, 0x9aff9a])));
    }
    root.add(streaks);

    // ---------- Thuyền chạy trên sông (mô hình ghe và thuyền thúng của cảnh Biển) ----------
    // Chủ kênh thấy sông trống: mỗi thuyền chạy vòng bầu dục trong một khúc sông giữa hai gầm cầu (quay đầu êm ở hai đầu
    // khúc), không chui qua gầm vì cột cờ ghe cao hơn khoảng trống dưới mặt cầu. Thiếu file thì sông vẫn trống như cũ
    {
      const BM = await ctx.loadProps('models/theme_bien.glb').catch(() => ({}));
      if (BM.FishingBoat && BM.BasketBoat) {
        const uA = alongRiver(pA.x, pA.z), uB = alongRiver(pB.x, pB.z), lo = Math.min(uA, uB), hi = Math.max(uA, uB), GAP = 32;
        const reaches = [[-560, lo - GAP], [lo + GAP, hi - GAP], [hi + GAP, 560]];
        const boats = [];
        reaches.forEach(([u0, u1], ri) => {
          const n = ri === 1 ? 6 : 5;   // khúc giữa hai cầu nằm trong lòng vòng đua, máy quay thấy nhiều nhất
          for (let k = 0; k < n; k++) {
            const A = (u1 - u0) / 2 - 12, B = RIVER_HALF - 7 - rand(0, 4), speed = rand(3, 6);
            boats.push({ basket: k % 2 === 1, c: (u0 + u1) / 2, A, B, w: (speed / A) * (k % 2 ? 1 : -1), ph: (k / n) * Math.PI * 2 + rand(-0.3, 0.3), bob: rand(0, 6.3) });
          }
        });
        const pos = new THREE.Vector3();
        const boatMesh = (prop, list, sink, size) => {
          const im = new THREE.InstancedMesh(prop.geometry, prop.material, list.length);
          im.frustumCulled = false;
          im.onBeforeRender = () => {
            const t = performance.now() / 1000;
            list.forEach((b, i) => {
              const th = b.ph + t * b.w, u = b.c + b.A * Math.cos(th), v = b.B * Math.sin(th);
              // hướng chạy là đạo hàm theo thời gian của vòng bầu dục; mũi mô hình hướng -z
              const du = -b.A * Math.sin(th) * b.w, dv = b.B * Math.cos(th) * b.w;
              const dx = rdir.x * du + rnorm.x * dv, dz = rdir.y * du + rnorm.y * dv;
              atRiver(u, v, pos);
              dummy.position.set(pos.x, sink * size + 0.1 * Math.sin(t * 1.5 + b.bob), pos.z);
              dummy.rotation.set(0.04 * Math.sin(t * 1.2 + b.bob), Math.atan2(-dx, -dz), 0.05 * Math.sin(t * 1.4 + b.bob * 2));
              dummy.scale.setScalar(size); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
            });
            im.instanceMatrix.needsUpdate = true;
          };
          root.add(im); ctx.extra(im);
        };
        // ghe kê trên chống gỗ cao ~0,35 m nên hạ thấp cho thân ghe ngập nước; phóng to vì sông rộng hơn 40 m, cỡ thật
        // nhìn từ đường đua chỉ còn chấm nhỏ
        boatMesh(BM.FishingBoat, boats.filter((b) => !b.basket), -0.5, 2);
        boatMesh(BM.BasketBoat, boats.filter((b) => b.basket), -0.12, 1.6);
      }
    }

    // ---------- Phần chung của game cần sửa cho cảnh cầu ----------
    // Bờ đê cỏ chung của các đoạn dốc: ở đây dốc là cầu, giữa sông không thể là đồi cỏ. Ẩn đi, tự dựng thành cầu
    root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.material?.color?.getHex?.() === 0xd8e8c8 && o.material.side === THREE.DoubleSide) o.visible = false; });
    const onBridge = (s) => BRIDGES.some(({ c }) => { const d = Math.abs(((s - c) % LAP + LAP * 1.5) % LAP - LAP / 2); return d <= 2 * RAMP + 2; });
    // Bụi cây, cỏ ven đường của đoạn cầu sẽ treo lơ lửng trên sông: thu nhỏ về 0
    const nearestS = (x, z) => { let best = 0, bd = 1e9; for (let s = 0; s < LAP; s += 2) { const p = pathAt(s); const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = s; } } return best; };
    const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    root.traverse((o) => {
      if (!o.isInstancedMesh || !o.userData.snapGround) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m4); v3.setFromMatrixPosition(m4);
        if (Math.abs(riverDist(v3.x, v3.z)) < RIVER_HALF + 40 && onBridge(nearestS(v3.x, v3.z))) o.setMatrixAt(i, zero);
      }
      o.instanceMatrix.needsUpdate = true;
    });

    // ---------- Mặt cầu ----------
    const paveTex = canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#c9c4b8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9a396'; g.lineWidth = 2;
      g.strokeRect(1, 1, 30, 30); g.strokeRect(33, 33, 30, 30); g.strokeRect(33, 1, 30, 30); g.strokeRect(1, 33, 30, 30);
    });
    const paveMat = new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.9 });
    // Mặt nhựa có vạch chia làn trắng đứt quãng phủ lên đường bùn trên cầu (6 làn như đường chung)
    const asphaltTex = canvasTex(128, 64, (g, w, h) => {
      g.fillStyle = '#3c3d40'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.fillStyle = '#e8e4d8';
      for (let k = 1; k < 6; k++) { const x = (k / 6) * w; g.fillRect(x - 1, 0, 2, h * 0.55); }
      g.fillStyle = '#f2c230'; g.fillRect(1, 0, 3, h); g.fillRect(w - 4, 0, 3, h);   // vạch vàng sát mép
    });
    const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1 });
    const concrete = new THREE.MeshStandardMaterial({ color: 0xb8b4ac, roughness: 0.85 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x48a8ff });
    // Ruy băng dọc cầu: mỗi mặt cắt s là một dãy điểm (lat, y) — hàm f(s) trả về các điểm
    const ribbon = (s0, s1, f, uvFn, mat, step = 1) => {
      const pos = [], uv = [], idx = [];
      let rows = 0, cols = 0;
      for (let s = s0; s <= s1 + 1e-6; s += step) {
        pathAt(s, q);
        const pts = f(s, q);
        cols = pts.length;
        pts.forEach(([lat, y], j) => { pos.push(q.x + q.nx * lat, y, q.z + q.nz * lat); uv.push(...uvFn(s, j, lat)); });
        rows++;
      }
      for (let r = 0; r < rows - 1; r++) for (let j = 0; j < cols - 1; j++) {
        const a = r * cols + j, b = a + cols;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat); m.receiveShadow = true;
      root.add(m); tris += idx.length / 3;
      return m;
    };
    const overWater = (s) => { pathAt(s, q); return Math.abs(riverDist(q.x, q.z)) < RIVER_HALF + 5; };
    for (const br of BRIDGES) {
      const s0 = br.c - 2 * RAMP - 2, s1 = br.c + 2 * RAMP + 2;
      const inner = -(HALF_W + 5.6), outer = br.kind === 'dragon' ? DRAGON_OUTER : OUTER;
      // vỉa hè hai bên (che dải cỏ viền đường chung), cao theo bờ đê chung để khán giả chung đứng đúng mặt
      const walkLats = (a, b) => Array.from({ length: 6 }, (_, k) => a + (b - a) * k / 5);
      for (const [a, b] of [[HALF_W + 0.05, outer], [inner, -(HALF_W + 0.05)]]) {
        ribbon(s0, s1, (s) => walkLats(a, b).map((lat) => [lat, sideY(s, lat) + 0.07]), (s, j, lat) => [lat / 2, s / 2], paveMat).material.side = THREE.DoubleSide;
      }
      paveTex.wrapS = paveTex.wrapT = THREE.RepeatWrapping;
      // mặt nhựa trên phần đường đua của cầu
      ribbon(s0 + 4, s1 - 4, (s) => [-HALF_W, -HALF_W / 2, 0, HALF_W / 2, HALF_W].map((lat) => [lat, trackY(s) + 0.05]), (s, j) => [j / 4, s / 6], asphaltMat);
      asphaltTex.wrapS = asphaltTex.wrapT = THREE.RepeatWrapping;
      // thành cầu hai bên: trên sông là dầm dày 1,4 m, trên bờ là tường chắn đổ xuống tận đất
      for (const lat of [outer, inner]) {
        ribbon(s0, s1, (s) => { const top = sideY(s, lat) + 0.08; return [[lat, overWater(s) ? Math.max(0, top - SLAB) : 0], [lat, top]]; },
          (s, j) => [s / 4, j], concrete).material.side = THREE.DoubleSide;
        // dải đèn LED chạy dọc thành cầu (sáng rực khi tối)
        ribbon(s0, s1, (s) => { const top = sideY(s, lat) + 0.08; return [[lat * 1.002, top - 0.55], [lat * 1.002, top - 0.42]]; }, () => [0, 0], ledMat).material.side = THREE.DoubleSide;
      }
      // đáy dầm đoạn trên sông
      ribbon(s0, s1, (s) => { const w = overWater(s); return [inner, 0, outer].map((lat) => [lat, w ? sideY(s, lat) + 0.08 - SLAB : -1]); }, () => [0, 0], concrete).material.side = THREE.DoubleSide;
      // trụ cầu dưới sông
      const pierGeo = new THREE.CylinderGeometry(0.9, 1.1, 1, 12);
      const pierSpots = [];
      for (let s = s0; s <= s1; s += 15) {
        if (!overWater(s)) continue;
        pathAt(s, q);
        for (const lat of [-3, 3]) pierSpots.push([q.x + q.nx * lat, q.z + q.nz * lat, trackY(s) - SLAB + 0.1]);
      }
      const piers = new THREE.InstancedMesh(pierGeo, concrete, pierSpots.length);
      pierSpots.forEach(([x, z, h], i) => { dummy.position.set(x, h / 2, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, h, 1); dummy.updateMatrix(); piers.setMatrixAt(i, dummy.matrix); });
      root.add(piers);
      // lan can thép hai mép cầu: cột cách 2,5 m, hai thanh ngang
      const railMat = new THREE.MeshStandardMaterial({ color: 0xd8c27a, roughness: 0.4, metalness: 0.6 });
      for (const lat of [outer - 0.15, inner + 0.15]) {
        for (const hh of [0.55, 1.05]) ribbon(s0, s1, (s) => { const y = sideY(s, lat) + 0.08 + hh; return [[lat, y], [lat, y + 0.07]]; }, () => [0, 0], railMat).material.side = THREE.DoubleSide;
      }
      const postSpots = [];
      for (let s = s0; s <= s1; s += 2.5) { pathAt(s, q); for (const lat of [outer - 0.15, inner + 0.15]) postSpots.push([q.x + q.nx * lat, sideY(s, lat) + 0.08, q.z + q.nz * lat]); }
      const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 1.15, 0.08).translate(0, 0.575, 0), railMat, postSpots.length);
      postSpots.forEach(([x, y, z], i) => { dummy.position.set(x, y, z); dummy.scale.setScalar(1); dummy.updateMatrix(); posts.setMatrixAt(i, dummy.matrix); });
      root.add(posts);
      br.inner = inner; br.outer = outer;
    }

    // ---------- Đèn đường trên cầu, cờ phướn vàng đỏ ----------
    const lampSpots = [];
    for (const br of BRIDGES) for (let s = br.c - 2 * RAMP; s <= br.c + 2 * RAMP; s += 15) {
      pathAt(s, q);
      for (const lat of [br.outer - 0.4, br.inner + 0.4]) {
        if (br.kind === 'dragon' && lat > 0) continue;   // lề ngoài Cầu Rồng là chỗ thân rồng
        lampSpots.push({ x: q.x + q.nx * lat, y: sideY(s, lat) + 0.08, z: q.z + q.nz * lat, yaw: Math.atan2(-q.nx * Math.sign(lat), -q.nz * Math.sign(lat)), s });
      }
    }
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.5, metalness: 0.5 });
    const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0xffe3a8 });
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 8, 8).translate(0, 4, 0), poleMat, lampSpots.length);
    const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 1.6).translate(0, 7.9, 0.8), poleMat, lampSpots.length);
    const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.14, 0.7).translate(0, 7.8, 1.5), lampHeadMat, lampSpots.length);
    const bannerTexA = labelBanner('CẦU RỒNG', '#b3121a', '#ffd24a'), bannerTexB = labelBanner('ĐUA BÒ ĐÀ NẴNG', '#ffcf3a', '#9a0f12');
    const bannerA = [], bannerB = [];
    lampSpots.forEach((l, i) => {
      dummy.position.set(l.x, l.y, l.z); dummy.rotation.set(0, l.yaw, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      pole.setMatrixAt(i, dummy.matrix); arm.setMatrixAt(i, dummy.matrix); head.setMatrixAt(i, dummy.matrix);
      (i % 2 ? bannerA : bannerB).push(dummy.matrix.clone());
    });
    root.add(pole, arm, head);
    function labelBanner(text, bg, fg) {
      return canvasTex(64, 256, (g, w, h) => {
        g.fillStyle = bg; g.fillRect(0, 0, w, h);
        g.fillStyle = fg; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8);
        g.font = '900 30px "Be Vietnam Pro", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const words = text.split(' ');
        words.forEach((wd, k) => g.fillText(wd, w / 2, h / 2 + (k - (words.length - 1) / 2) * 40));
      }, false);
    }
    // phướn dọc treo trên cột đèn, hướng ra mặt đường
    for (const [mats, tex] of [[bannerA, bannerTexA], [bannerB, bannerTexB]]) {
      const geo = new THREE.PlaneGeometry(0.9, 3.2).translate(0, 5.2, 0.16);
      const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }), mats.length);
      mats.forEach((mm, i) => im.setMatrixAt(i, mm));
      root.add(im);
    }
    // Dây đèn lễ hội dọc phía ngoài toàn vòng đua: vàng là chính, xen đỏ
    stringLights(ctx, { tints: [0xffd27a, 0xffd27a, 0xff5a4a, 0xffd27a, 0xffe9a0], sides: [HALF_W + 5.2], postColor: 0x6a1a14, capColor: 0xd9a830, height: 5.6 });

    // ---------- Cổng chào đầu cầu ----------
    // textPlane chung vẽ ảnh rộng 512 điểm: kéo ra hơn 20 m thì chữ chỉ cao vài điểm ảnh, nhìn như bảng trống. Bảng cổng
    // tự vẽ ảnh 2048 điểm, nền đỏ viền vàng kép, câu chào to màu vàng và một dòng nhỏ màu kem
    function gateSignTex([main, sub], w, h) {
      return canvasTex(2048, Math.round(2048 * h / w), (g, cw, ch) => {
        g.fillStyle = '#a8141c'; g.fillRect(0, 0, cw, ch);
        g.strokeStyle = '#ffd34d'; g.lineWidth = 14; g.strokeRect(10, 10, cw - 20, ch - 20);
        g.lineWidth = 4; g.strokeRect(30, 30, cw - 60, ch - 60);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        const line = (text, size, y, color) => {
          g.font = `900 ${size}px "Be Vietnam Pro", sans-serif`;
          const fit = (cw * 0.88) / Math.max(1, g.measureText(text).width);
          if (fit < 1) g.font = `900 ${size * fit}px "Be Vietnam Pro", sans-serif`;
          g.fillStyle = 'rgba(60, 0, 0, 0.55)'; g.fillText(text, cw / 2 + 4, y + 4);
          g.fillStyle = color; g.fillText(text, cw / 2, y);
        };
        line(main, ch * 0.42, ch * 0.4, '#ffd34d');
        line(sub, ch * 0.2, ch * 0.76, '#fff1c8');
      }, false);
    }
    for (const br of BRIDGES) {
      br.gate.forEach((text, k) => {
        // cổng cuối Cầu Rồng lùi qua chỗ đặt máy quay thẳng (dragonBr.c + 2·RAMP + 20), kẻo xà cổng chắn nửa trên khung hình
        const s = br.c + (k ? 1 : -1) * (2 * RAMP - 3) + (k && br.kind === 'dragon' ? 34 : 0);
        pathAt(s, q);
        const y = trackY(s);
        const g = new THREE.Group();
        g.position.set(q.x, y, q.z); g.rotation.y = Math.atan2(-q.hx, -q.hz);
        const red = new THREE.MeshStandardMaterial({ color: 0xa8141c, roughness: 0.5 });
        const gold = new THREE.MeshStandardMaterial({ color: 0xffc23a, roughness: 0.35, metalness: 0.6, emissive: 0x3a2400 });
        for (const lat of [br.outer - 0.4, br.inner + 0.4]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 9.6, 0.7), red); p.position.set(-lat, 4.8, 0); g.add(p);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.4, 1.0), gold); cap.position.set(-lat, 9.7, 0); g.add(cap);
        }
        const width = br.outer - br.inner;
        const beam = new THREE.Mesh(new THREE.BoxGeometry(width, 2.8, 0.5), red); beam.position.set(-(br.outer + br.inner) / 2, 8.1, 0); g.add(beam);
        // chữ hai mặt: một mặt đón đàn bò chạy tới, mặt kia nhìn từ phía sau
        const tex = gateSignTex(text, width - 1.0, 2.5);
        for (const face of [1, -1]) {
          const sign = new THREE.Mesh(new THREE.PlaneGeometry(width - 1.0, 2.5), new THREE.MeshBasicMaterial({ map: tex }));
          sign.position.set(-(br.outer + br.inner) / 2, 8.1, face * 0.27); sign.rotation.y = face > 0 ? 0 : Math.PI;   // mỗi mặt quay ra phía của nó (tấm chữ hướng +Z), chữ đọc xuôi từ cả hai phía
          g.add(sign);
        }
        root.add(g);
        ctx.hideNearCamera(g, 9);
      });
    }

    // ---------- Cầu Rồng: thân rồng vàng uốn sóng, đầu rồng ngẩng cao ở cuối cầu ----------
    // Chủ kênh muốn rồng chỉnh chu, thân màu đậm, có vảy: vảy vẽ chồng lớp có viền sẫm và ánh sáng, thân vàng đồng ánh kim
    // (phản chiếu phòng chụp chung của game), lưng sẫm, bụng nhạt có đốt; vây là ngọn lửa cong chuyển vàng - cam - đỏ
    const dragonBr = BRIDGES.find((b) => b.kind === 'dragon');
    const env = ctx.goldEnv ? ctx.goldEnv() : null;
    const scaleTex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#7a4a08'; g.fillRect(0, 0, w, h);
      const SW = 32, SH = 26;
      // vẽ từ hàng trên xuống: hàng sau đè lên mép hàng trước như vảy cá thật
      for (let row = -1; row < h / (SH * 0.62) + 1; row++) {
        const y = row * SH * 0.62;
        for (let i = -1; i < w / SW + 1; i++) {
          const x = i * SW + (row % 2 ? SW / 2 : 0) + SW / 2;
          g.beginPath();
          g.moveTo(x - SW / 2, y);
          g.lineTo(x - SW / 2, y + SH * 0.35);
          g.ellipse(x, y + SH * 0.35, SW / 2, SH * 0.62, 0, Math.PI, 0, true);
          g.lineTo(x + SW / 2, y);
          g.closePath();
          const gr = g.createRadialGradient(x - 3, y + SH * 0.35, 1, x, y + SH * 0.5, SW * 0.62);
          gr.addColorStop(0, '#fff4b8'); gr.addColorStop(0.4, '#f6c83a'); gr.addColorStop(0.8, '#d4921a'); gr.addColorStop(1, '#8a5408');
          g.fillStyle = gr; g.fill();
          g.strokeStyle = 'rgba(90,48,0,.75)'; g.lineWidth = 2.2; g.stroke();
          g.strokeStyle = 'rgba(255,245,200,.55)'; g.lineWidth = 1.4;   // ánh sáng mép trên vảy
          g.beginPath(); g.ellipse(x, y + SH * 0.3, SW * 0.32, SH * 0.36, 0, Math.PI * 1.1, Math.PI * 1.55); g.stroke();
        }
      }
    });
    scaleTex.wrapS = scaleTex.wrapT = THREE.RepeatWrapping;
    const dragonMat = new THREE.MeshStandardMaterial({ map: scaleTex, bumpMap: scaleTex, bumpScale: 1.6, vertexColors: true,
      roughness: 0.34, metalness: 0.72, envMap: env, envMapIntensity: 1.15, emissive: 0x5a3000, emissiveIntensity: 0.12 });
    glowMats.push([dragonMat, 0.12, 0.75]);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc640, roughness: 0.25, metalness: 1, envMap: env, envMapIntensity: 1.3,
      emissive: 0x4a2a00, emissiveIntensity: 0.25 });
    glowMats.push([goldMat, 0.25, 1.0]);
    const darkGold = new THREE.MeshStandardMaterial({ color: 0xb87818, roughness: 0.35, metalness: 0.9, envMap: env, envMapIntensity: 1.1,
      emissive: 0x3a1e00, emissiveIntensity: 0.2 });
    glowMats.push([darkGold, 0.2, 0.8]);
    // Ngọn lửa cong (vây lưng, bờm, chòm đuôi): mặt phẳng, gốc ở (0,0), chóp cong về phía sau, màu chuyển theo chiều cao
    const flameGeo = (() => {
      const sh = new THREE.Shape();
      sh.moveTo(-0.32, 0);
      sh.bezierCurveTo(-0.34, 0.45, -0.1, 0.8, 0.28, 1.12);
      sh.bezierCurveTo(0.42, 1.2, 0.5, 1.05, 0.36, 0.98);
      sh.bezierCurveTo(0.2, 0.86, 0.3, 0.5, 0.36, 0);
      sh.lineTo(-0.32, 0);
      const geo = new THREE.ShapeGeometry(sh, 10);
      const pos = geo.attributes.position, colr = [], cc = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) / 1.15;
        cc.setRGB(1 - 0.2 * y, 0.62 - 0.55 * y, 0.08);   // vàng cam ở gốc, đỏ thẫm ở chóp (nhạt quá thì dưới đèn thành màu kem)
        colr.push(cc.r, cc.g, cc.b);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
      return geo.rotateY(-Math.PI / 2);   // mặt ngọn lửa nằm dọc thân rồng
    })();
    const finMat = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xd8d8d8, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.1,
      emissive: 0x5a0a00, emissiveIntensity: 0.25 });
    glowMats.push([finMat, 0.3, 1.1]);
    // Đường thân rồng: đầu rồng ở đầu cầu nhìn thẳng vào đàn bò đang lao tới (chủ kênh muốn rồng đối mặt đoàn đua), năm
    // vồng sóng nhô cao trên lề trong, đuôi ở cuối cầu. u đi từ đuôi (u = 0) tới đầu (u = 1)
    const dS0 = dragonBr.c - 2 * RAMP + 6, dS1 = dragonBr.c + 2 * RAMP - 2;
    const pts = [], radii = [];
    const deckAt = (s) => sideY(s, DRAGON_LAT) + 0.08;
    for (let sk = dS0; sk <= dS1; sk += 1) {
      const u = (sk - dS0) / (dS1 - dS0), s = dS1 + dS0 - sk;
      pathAt(s, q);
      // năm vồng sóng gói trong 86% thân đầu; 14% cuối là cổ vươn cao đỡ đầu rồng ngẩng trên đầu cầu
      const k = Math.min(1, u / 0.86);
      const hump = u < 0.86 ? Math.pow(Math.abs(Math.sin(Math.PI * k * 5)), 0.85) * 7.5 : 0;
      const tail = u < 0.06 ? (0.06 - u) / 0.06 * 2.5 : 0;   // chóp đuôi vểnh lên
      const nk = Math.max(0, (u - 0.86) / 0.14), neck = nk * nk * (3 - 2 * nk) * 9;
      pts.push(new THREE.Vector3(q.x + q.nx * DRAGON_LAT, deckAt(s) + 1.2 + hump + tail + neck, q.z + q.nz * DRAGON_LAT));
      // thân thuôn từ đuôi, phình ở giữa, cổ hơi thắt lại trước khi nối đầu
      radii.push(0.25 + 0.85 * Math.min(1, u / 0.2) - (u > 0.9 ? (u - 0.9) * 2.2 : 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const SEG = pts.length * 3, RAD = 20;
    const bodyGeo = (() => {
      const fr = curve.computeFrenetFrames(SEG, false), pos = [], uv = [], colr = [], idx = [];
      const top = new THREE.Color(0.95, 0.7, 0.18), side = new THREE.Color(1, 0.88, 0.48), belly = new THREE.Color(1, 0.96, 0.74), cc = new THREE.Color();   // vàng tươi, lưng chỉ sẫm nhẹ
      for (let i = 0; i <= SEG; i++) {
        const t = i / SEG, c = curve.getPointAt(t), r = radii[Math.min(radii.length - 1, Math.round(t * (radii.length - 1)))];
        for (let j = 0; j <= RAD; j++) {
          const a = (j / RAD) * Math.PI * 2;
          const n = fr.normals[i].clone().multiplyScalar(Math.cos(a)).add(fr.binormals[i].clone().multiplyScalar(Math.sin(a)));
          pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); uv.push(j / RAD * 1.25, t * 38);   // vảy to (chủ kênh muốn bớt chi tiết): ~10 vảy một vòng thân
          // lưng sẫm, hông vàng, bụng nhạt có đốt bụng (dải sẫm mỗi ba vòng)
          if (n.y > 0) cc.copy(side).lerp(top, Math.min(1, n.y * 1.3));
          else cc.copy(side).lerp(belly, Math.min(1, -n.y * 1.6));
          if (n.y < -0.45 && i % 3 === 0) cc.multiplyScalar(0.62);
          colr.push(cc.r, cc.g, cc.b);
        }
      }
      for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) { const a = i * (RAD + 1) + j, b = a + RAD + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
      g.setIndex(idx); g.computeVertexNormals();
      return g;
    })();
    const body = new THREE.Mesh(bodyGeo, dragonMat); body.castShadow = true; root.add(body); tris += SEG * RAD * 2;
    // vây lửa dọc sống lưng: to nhỏ xen kẽ, cụm vây lớn ở khúc cổ; chòm lửa ở chóp đuôi
    const finSpots = [];
    const tan = new THREE.Vector3();
    for (let t = 0.015; t < 0.975; t += 0.0055) {
      const c = curve.getPointAt(t), r = radii[Math.round(t * (radii.length - 1))];
      curve.getTangentAt(t, tan);
      const big = (Math.round(t / 0.0055) % 2 === 0 ? 1 : 0.62) * (t > 0.88 ? 1.35 : 1);
      finSpots.push({ x: c.x, y: c.y + r * 0.82, z: c.z, yaw: Math.atan2(tan.x, tan.z), pitch: Math.asin(Math.max(-1, Math.min(1, tan.y))), s: (0.55 + r * 0.75) * big });
    }
    for (let k = 0; k < 5; k++) {   // chòm lửa đuôi xoè ra sau
      const c = curve.getPointAt(0), t0 = curve.getTangentAt(0);
      finSpots.push({ x: c.x, y: c.y, z: c.z, yaw: Math.atan2(t0.x, t0.z) + (k - 2) * 0.35, pitch: 1.2 + (k % 2) * 0.3, s: 1.6 - Math.abs(k - 2) * 0.25 });
    }
    const fins = new THREE.InstancedMesh(flameGeo, finMat, finSpots.length);
    finSpots.forEach((f, i) => {
      dummy.position.set(f.x, f.y, f.z); dummy.rotation.set(0, f.yaw, 0); dummy.rotateX(-f.pitch * 0.6);
      dummy.scale.setScalar(f.s); dummy.updateMatrix(); fins.setMatrixAt(i, dummy.matrix);
    });
    root.add(fins);
    // Đầu rồng vàng 3D cách điệu (chủ kênh chê đầu cũ mõm dài dẹt, răng lổn nhổn, mặt như lưới xích): khối điêu khắc mượt bằng
    // các mặt cắt bo tròn nối nhau (loft), vàng kim loại mịn thay ảnh vảy dày; mõm ngắn hếch kiểu rồng Việt, hai hàm rõ khối,
    // khoang miệng sâu màu đỏ nâu, lợi ôm chân răng ngà cong, lưỡi tròn có rãnh, mắt hổ phách dưới mí và gờ mày, vảy chồng ở
    // má và trán. Trục riêng của đầu: +Z là hướng nhìn, +Y lên trên
    const headG = new THREE.Group(); headG.name = 'DragonHead';
    const end = curve.getPointAt(1), endTan = curve.getTangentAt(1);
    headG.position.copy(end);
    headG.rotation.y = Math.atan2(endTan.x, endTan.z);
    root.add(headG);
    const part = (name, parent = headG) => { const g = new THREE.Group(); g.name = name; parent.add(g); return g; };
    const put = (parent, geo, m, x, y, z, rx = 0, ry = 0, rz = 0, s = [1, 1, 1]) => {
      const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(...s); parent.add(o); return o;
    };
    // Khối loft: dọc trục z, mỗi mặt cắt là siêu elip (nửa trên/dưới bo khác nhau: số mũ lớn thì phẳng), hai đầu khép kín
    function loft(fn, nz = 30, nr = 28) {
      const pos = [], idx = [];
      for (let i = 0; i <= nz; i++) {
        const c = fn(i / nz);
        for (let j = 0; j < nr; j++) {
          const a = (j / nr) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
          const p = sa >= 0 ? (c.top ?? 2) : (c.bot ?? 2);
          const x = c.w * Math.sign(ca) * Math.pow(Math.abs(ca), 2 / p);
          const y = c.h * Math.sign(sa) * Math.pow(Math.abs(sa), 2 / p);
          pos.push((c.x ?? 0) + x, c.y + y + (c.dip ? c.dip(x / Math.max(c.w, 1e-4), sa) : 0), c.z);
        }
      }
      for (let i = 0; i < nz; i++) for (let j = 0; j < nr; j++) {
        const a = i * nr + j, b = i * nr + (j + 1) % nr, cc = a + nr, d = b + nr;
        idx.push(a, cc, b, b, cc, d);
      }
      // nắp hai đầu: quạt tam giác về tâm mặt cắt
      for (const [ring, flip] of [[0, true], [nz, false]]) {
        const c = fn(ring / nz), ci = pos.length / 3;
        pos.push(c.x ?? 0, c.y, c.z);
        for (let j = 0; j < nr; j++) { const a = ring * nr + j, b = ring * nr + (j + 1) % nr; flip ? idx.push(ci, b, a) : idx.push(ci, a, b); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      // tô màu theo hướng mặt: mặt dưới vàng đồng sẫm, mặt trên vàng sáng (khối nổi rõ hơn chỉ nhờ ánh đèn)
      const nrm = g.attributes.normal, colr = [], cc = new THREE.Color(), hi = new THREE.Color(1, 0.84, 0.46), lo = new THREE.Color(0.86, 0.56, 0.2);
      for (let i = 0; i < nrm.count; i++) { cc.copy(lo).lerp(hi, 0.5 + 0.5 * nrm.getY(i)); colr.push(cc.r, cc.g, cc.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
      return g;
    }
    const capEnd = (t, from) => (t <= from ? 1 : Math.sqrt(Math.max(0.02, 1 - ((t - from) / (1 - from)) ** 2)));   // bo tròn chóp
    const capStart = (t, to) => (t >= to ? 1 : Math.sqrt(Math.max(0.02, 1 - ((to - t) / to) ** 2)));
    // vàng kim loại vừa phải: kim loại 100% phản chiếu phòng chụp làm mặt dưới hàm trắng bệch, mặt trên tối nâu
    const faceMat = new THREE.MeshStandardMaterial({ color: 0xf2bc52, vertexColors: true, metalness: 0.6, roughness: 0.36,
      envMap: env, envMapIntensity: 0.8, emissive: 0x4a2800, emissiveIntensity: 0.12 });
    glowMats.push([faceMat, 0.12, 0.6]);
    // khối cầu (cánh mũi, mí mắt) không có màu theo đỉnh: dùng bản không tô theo đỉnh, kẻo bị đen
    const faceSolid = faceMat.clone(); faceSolid.vertexColors = false; faceSolid.color.setHex(0xe8b048);
    glowMats.push([faceSolid, 0.12, 0.6]);
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x4a1015, roughness: 0.75, metalness: 0 });
    const gumMat = new THREE.MeshStandardMaterial({ color: 0x9c3444, roughness: 0.5 });
    const toothMat = new THREE.MeshStandardMaterial({ color: 0xfff1d2, roughness: 0.28, metalness: 0.05 });
    const tongueMat = new THREE.MeshStandardMaterial({ color: 0xc8404e, roughness: 0.42 });
    // răng ngà: tiện tròn, gốc phình chìm vào lợi, chóp hơi cong
    const toothGeo = new THREE.LatheGeometry([[0, -0.03], [0.05, -0.03], [0.048, 0.03], [0.036, 0.09], [0.02, 0.15], [0.004, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
    toothGeo.translate(0, 0, 0);

    // --- Sọ ---
    const skull = loft((t) => {
      const k = Math.pow(Math.sin(Math.PI * (0.08 + 0.84 * t)), 0.55);
      return { z: -0.95 + 1.85 * t, w: 0.98 * k, h: 0.8 * k, y: 0.32, top: 2.2, bot: 2.4 };
    });
    put(headG, skull, faceMat, 0, 0, 0).name = 'Skull';

    // --- Hàm trên: mõm ngắn, mặt trên cong hếch lên ở mũi, đáy (vòm miệng) phẳng ---
    const upper = part('UpperJaw');
    const UZ0 = 0.3, UZ1 = 2.45;
    const uw = (t) => (0.74 - 0.32 * t + 0.07 * Math.exp(-(((t - 0.9) / 0.08) ** 2))) * capEnd(t, 0.92);   // thon dần, hơi phình ở cánh mũi
    const uh = (t) => (0.46 - 0.17 * t + 0.04 * Math.exp(-(((t - 0.9) / 0.08) ** 2))) * capEnd(t, 0.92);
    const uy = (t) => 0.22 + 0.16 * t * t;
    const ubot = (t) => uy(t) - uh(t);   // đường mép hàm trên (đáy phẳng)
    put(upper, loft((t) => ({ z: UZ0 + (UZ1 - UZ0) * t, w: uw(t), h: uh(t), y: uy(t), top: 2.3, bot: 7 })), faceMat, 0, 0, 0);
    // vòm miệng sẫm ngay dưới đáy hàm trên
    const palate = loft((t) => ({ z: UZ0 + 0.1 + (UZ1 - UZ0 - 0.3) * t, w: uw(t * 0.86) * 0.8 * capEnd(t, 0.8), h: 0.03, y: ubot(t * 0.86) - 0.02, top: 4, bot: 4 }), 20, 20);
    const mouthIn = part('MouthInterior');
    put(mouthIn, palate, mouthMat, 0, 0, 0);
    // mũi: hai cánh mũi tròn, lỗ mũi sẫm hướng ra trước, cuộn vành mũi kiểu "mũi sư tử"
    const noseZ = UZ0 + (UZ1 - UZ0) * 0.88;
    const nostrilDark = new THREE.MeshStandardMaterial({ color: 0x2a1004, roughness: 0.8 });
    const sphG = new THREE.SphereGeometry(1, 24, 16);
    for (const sx of [-1, 1]) {
      // lỗ mũi: khe sẫm nhỏ xếch trên chóp mõm. Cánh mũi tròn và vành cuộn trước đây nhìn từ máy quay xa thành mắt, mày
      put(upper, sphG, nostrilDark, sx * 0.13, uy(0.95) + uh(0.95) * 0.55, UZ0 + (UZ1 - UZ0) * 0.955, 0.6, sx * 0.4, sx * 0.5, [0.055, 0.022, 0.03]);
    }
    // lợi và răng hàm trên chạy dọc mép, gặp nhau ở trước mõm
    const upperTeeth = part('UpperTeeth', upper);
    const lipPts = (sx, from, to, n, bot, wf, inset) => Array.from({ length: n }, (_, k) => {
      const t = from + (to - from) * k / (n - 1);
      return [sx * wf(t) * inset, bot(t), UZ0 + (UZ1 - UZ0) * t];
    });
    const gumU = [...lipPts(-1, 0.12, 0.86, 9, (t) => ubot(t) - 0.005, uw, 0.86).reverse(), [0, ubot(0.9) - 0.005, UZ0 + (UZ1 - UZ0) * 0.9], ...lipPts(1, 0.12, 0.86, 9, (t) => ubot(t) - 0.005, uw, 0.86)];
    upper.add(new THREE.Mesh(tube(gumU, 0.05, 0.05, 48, 8), gumMat));
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const t = 0.24 + k * 0.12;
        const canine = k === 4;
        const tt = put(upperTeeth, toothGeo, toothMat, sx * uw(t) * 0.84, ubot(t) - 0.02, UZ0 + (UZ1 - UZ0) * t, Math.PI - 0.15, 0, sx * 0.08);
        tt.scale.setScalar(canine ? 1.5 : 0.7 + k * 0.05);
      }
      put(upperTeeth, toothGeo, toothMat, sx * 0.1, ubot(0.88) - 0.02, UZ0 + (UZ1 - UZ0) * 0.88, Math.PI - 0.1, 0, 0).scale.setScalar(0.7);   // răng cửa
    }

    // --- Hàm dưới: bản lề sau gần sọ, há xuống; mặt trên (sàn miệng) phẳng, đáy cong dày, cằm tròn ---
    const lowerPivot = part('LowerJaw');
    lowerPivot.position.set(0, 0.02, 0.25); lowerPivot.rotation.x = 0.4;
    const LZ1 = 1.75;
    const lw = (t) => (0.62 - 0.2 * t) * capEnd(t, 0.86) * capStart(t, 0.08);
    const lh = (t) => (0.3 - 0.1 * t) * capEnd(t, 0.86) * capStart(t, 0.08);
    const ly = (t) => -0.24 + 0.04 * t;
    const ltop = (t) => ly(t) + lh(t);
    put(lowerPivot, loft((t) => ({ z: LZ1 * t, w: lw(t), h: lh(t), y: ly(t), top: 7, bot: 2.2 })), faceMat, 0, 0, 0);
    // sàn miệng sẫm, lưỡi nằm trên sàn
    put(lowerPivot, loft((t) => ({ z: 0.05 + (LZ1 - 0.3) * t, w: lw(0.05 + 0.8 * t) * 0.8 * capEnd(t, 0.8), h: 0.03, y: ltop(0.05 + 0.8 * t) + 0.012, top: 4, bot: 4 }), 20, 20), mouthMat, 0, 0, 0);
    const tongue = loft((t) => {
      const lift = 0.16 * Math.pow(Math.max(0, (t - 0.72) / 0.28), 2);   // đầu lưỡi cong lên
      return { z: 0.15 + 1.25 * t, w: (0.22 - 0.07 * t) * capEnd(t, 0.82), h: 0.07 * capEnd(t, 0.82), y: ltop(0.15 + 0.6 * t) + 0.08 + lift, top: 2.2, bot: 3,
        dip: (u, sa) => (sa > 0 ? -0.03 * Math.exp(-((u * 3) ** 2)) : 0) };   // rãnh giữa lưỡi
    }, 24, 22);
    const tongueM = put(lowerPivot, tongue, tongueMat, 0, 0, 0); tongueM.name = 'Tongue';
    tongue.deleteAttribute('color');
    const lowerTeeth = part('LowerTeeth', lowerPivot);
    const lipL = (sx) => Array.from({ length: 9 }, (_, k) => { const t = 0.1 + 0.74 * k / 8; return [sx * lw(t) * 0.86, ltop(t) + 0.005, LZ1 * t]; });
    const gumL = [...lipL(-1).reverse(), [0, ltop(0.86) + 0.005, LZ1 * 0.88], ...lipL(1)];
    lowerPivot.add(new THREE.Mesh(tube(gumL, 0.045, 0.045, 48, 8), gumMat));
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const t = 0.24 + k * 0.15, canine = k === 3;
        const tt = put(lowerTeeth, toothGeo, toothMat, sx * lw(t) * 0.84, ltop(t) + 0.02, LZ1 * t, 0.12, 0, -sx * 0.08);
        tt.scale.setScalar(canine ? 1.35 : 0.7 + k * 0.05);
      }
    }
    // cổ họng sẫm sau hai hàm: nhìn vào miệng thấy sâu, không thấy xuyên ra sau đầu
    put(mouthIn, sphG, mouthMat, 0, 0.0, 0.42, 0, 0, 0, [0.48, 0.32, 0.3]);

    // --- Mắt: tròng hổ phách tự sáng, con ngươi dọc, đốm sáng; mí trên và gờ mày nặng cho ánh mắt uy nghi ---
    const eyes = part('Eyes');
    const irisTex = canvasTex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      gr.addColorStop(0, '#fff2a0'); gr.addColorStop(0.45, '#ffb21a'); gr.addColorStop(0.85, '#c25a06'); gr.addColorStop(1, '#5a2000');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#140600'; g.beginPath(); g.ellipse(64, 64, 9, 40, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(80, 44, 9, 0, Math.PI * 2); g.fill();
    }, false);
    const irisMat = new THREE.MeshStandardMaterial({ map: irisTex, emissiveMap: irisTex, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.15, metalness: 0 });
    const discGeo = new THREE.CircleGeometry(1, 32);
    for (const sx of [-1, 1]) {
      const eg = part(sx < 0 ? 'EyeL' : 'EyeR', eyes);
      eg.position.set(sx * 0.6, 0.6, 0.72); eg.rotation.set(0, sx * 0.62, 0);   // nhìn chếch ra ngoài và về trước
      put(eg, sphG, mouthMat, 0, 0, -0.02, 0, 0, 0, [0.21, 0.18, 0.12]);        // hốc mắt sẫm
      put(eg, discGeo, irisMat, 0, 0, 0.075, 0, 0, 0, [0.17, 0.15, 1]);           // tròng mắt
      put(eg, sphG, faceSolid, 0, 0.11, 0.02, 0.25, 0, 0, [0.24, 0.09, 0.15]);      // mí trên
      put(eg, sphG, faceSolid, 0, -0.13, 0.0, -0.2, 0, 0, [0.2, 0.05, 0.12]);       // mí dưới
      // gờ mày vểnh ra sau như ngọn lửa, cùng mạch vàng với mặt
      upper.parent.add(new THREE.Mesh(tube([[sx * 0.3, 0.86, 1.0], [sx * 0.58, 0.92, 0.82], [sx * 0.8, 0.98, 0.45], [sx * 0.92, 1.12, 0.05]], 0.1, 0.03, 16, 10), darkGold));
      for (let k = 0; k < 3; k++) {
        const fl = new THREE.Mesh(flameGeo, finMat); fl.position.set(sx * (0.8 + k * 0.06), 1.02 + k * 0.04, 0.3 - k * 0.22);
        fl.rotation.set(0, sx * 0.4, sx * -0.5); fl.scale.setScalar(0.5 - k * 0.07); headG.add(fl);
      }
    }

    // --- Vảy chồng lớp ở má và trán (cùng chất vàng của mặt, viền sẫm hơn) ---
    const plateGeo = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const plateSpots = [];
    // so le, chồng mép lên nhau như vảy thật (cách nhau nhỏ hơn bề rộng vảy)
    for (const sx of [-1, 1]) for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const z = 0.92 - c * 0.17 - (r % 2) * 0.085, y = 0.02 + r * 0.12;
      plateSpots.push([sx * (0.8 - r * 0.05 - c * 0.02), y, z, sx]);
    }
    for (let k = 0; k < 5; k++) plateSpots.push([0, 1.0 - k * 0.02, 0.85 - k * 0.24, 0]);   // dải vảy giữa trán
    const plates = new THREE.InstancedMesh(plateGeo, darkGold, plateSpots.length);
    plateSpots.forEach(([x, y, z, sx], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(sx ? 0.35 : -0.25, 0, sx ? -sx * (Math.PI / 2 - 0.25) : 0);   // úp sát mặt, mép dưới chĩa ra sau
      dummy.scale.set(0.11, 0.035, 0.1); dummy.updateMatrix(); plates.setMatrixAt(i, dummy.matrix);
    });
    headG.add(plates);

    // --- Sừng có nhánh, râu dài, bờm lửa, chòm râu cằm ---
    const horns = part('Horns'), whiskers = part('Whiskers');
    for (const sx of [-1, 1]) {
      horns.add(new THREE.Mesh(tube([[sx * 0.42, 0.95, -0.05], [sx * 0.75, 1.5, -0.6], [sx * 1.02, 2.05, -1.5], [sx * 0.98, 2.35, -2.35]], 0.16, 0.035, 18, 10), goldMat));
      horns.add(new THREE.Mesh(tube([[sx * 0.78, 1.55, -0.7], [sx * 1.22, 1.8, -0.82], [sx * 1.5, 2.2, -1.1]], 0.075, 0.022, 10, 8), goldMat));
      // râu mọc từ mép ngoài cánh mũi, cao hơn mép miệng, vươn ra hai bên rồi uốn về sau (không vắt ngang miệng)
      whiskers.add(new THREE.Mesh(tube([[sx * (uw(0.86) - 0.02), uy(0.86) + 0.05, noseZ - 0.05], [sx * 1.1, uy(0.86) + 0.15, noseZ - 0.25], [sx * 1.9, uy(0.8) + 0.4, 1.1],
        [sx * 2.6, -0.15, 0.2], [sx * 3.0, 0.2, -0.9], [sx * 3.3, -0.1, -1.8]], 0.055, 0.012, 28, 8), goldMat));
      for (let k = 0; k < 5; k++) {
        const fl = new THREE.Mesh(flameGeo, finMat); fl.position.set(sx * 0.86, 0.2 - k * 0.12, 0.2 - k * 0.3);
        fl.rotation.set(0.3, sx * 1.25, sx * -(0.9 + k * 0.12)); fl.scale.setScalar(0.9 - k * 0.08); headG.add(fl);
      }
    }
    for (let k = 0; k < 13; k++) {
      const a = (k / 12 - 0.5) * Math.PI * 1.1;
      const fl = new THREE.Mesh(flameGeo, finMat);
      fl.position.set(Math.sin(a) * 0.78, 0.5 + Math.cos(a) * 0.58, -0.7);
      fl.rotation.set(-0.5, 0, -a); fl.rotateY(Math.PI / 2); fl.scale.setScalar(1.25 + (k % 2) * 0.35); headG.add(fl);
    }
    for (let k = 0; k < 4; k++) {   // chòm râu lửa dưới cằm, theo hàm dưới
      const fl = new THREE.Mesh(flameGeo, finMat); fl.position.set((k - 1.5) * 0.15, ly(0.7) - lh(0.7) + 0.05, LZ1 * 0.7 - k * 0.12);
      fl.rotation.set(Math.PI - 0.5, 0, (k - 1.5) * 0.25); fl.scale.setScalar(0.8); lowerPivot.add(fl);
    }
    // Điểm phun lửa giữa hai hàm, trục +Y là hướng phun (chúc xuống mặt đường phía trước). Chỉ là mốc vị trí, không vẽ:
    // nón lửa vàng tô phẳng trước đây trông như tam giác dán vào miệng, chủ kênh bỏ; lửa giờ hoàn toàn bằng khói
    const fireMat = new THREE.MeshBasicMaterial({ visible: false });
    const fire = put(headG, new THREE.BufferGeometry(), fireMat, 0, -0.05, 1.9, Math.PI / 2 + 0.45, 0, 0);
    headG.scale.setScalar(2.0);
    headG.rotateX(-0.25);   // ngẩng đầu nhìn về phía trước, hơi chếch lên trời
    headG.traverse((o) => { if (o.isMesh && o.material !== fireMat) o.castShadow = true; });
    tris += 16000;
    function tube(p, r0, r1, seg = 16, rad = 8) {
      const cv = new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v)));
      const fr = cv.computeFrenetFrames(seg, false), pos = [], idx = [];
      for (let i = 0; i <= seg; i++) {
        const c = cv.getPointAt(i / seg), r = r0 + (r1 - r0) * (i / seg);
        for (let j = 0; j <= rad; j++) {
          const a = (j / rad) * Math.PI * 2;
          const n = fr.normals[i].clone().multiplyScalar(Math.cos(a)).add(fr.binormals[i].clone().multiplyScalar(Math.sin(a)));
          pos.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r);
        }
      }
      for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      return g;
    }
    // Đàn bò còn cách đầu rồng ~30 m: máy quay cẩu từ trên cao xuống sau lưng đàn bò; rồi đàn bò chạy qua cầu về phía máy
    // quay đặt thẳng cuối mặt cầu (camS, trước khúc cua sau cầu) nhìn ngược dọc mặt cầu (lookS). Lửa phun hai hơi: sớm hơn máy cẩu 40 m rồi 10 m (breatheS), kích hoạt theo
    // vị trí đôi dẫn đầu chứ không theo máy quay, nên cảnh quà có chen ngang góc máy thì rồng vẫn phun đúng lúc
    ctx.landmark(end.x, end.z, 14, { cine: 'crane', startS: dragonBr.c - 2 * RAMP - 25, camS: dragonBr.c + 38, lookS: dragonBr.c - 25,
      breatheS: [dragonBr.c - 2 * RAMP - 65, dragonBr.c - 2 * RAMP - 35], onBreathe: (k) => breathe(k ? 5 : 1.8) });

    // ---------- Cầu dây văng: một trụ nghiêng cao trên lề trong, dây văng hình rẻ quạt ----------
    const cableBr = BRIDGES.find((b) => b.kind === 'cable');
    {
      pathAt(cableBr.c, q);
      const baseLat = cableBr.inner - 1.6, y0 = trackY(cableBr.c);
      const bx = q.x + q.nx * baseLat, bz = q.z + q.nz * baseLat;
      const H = 36, lean = 9;   // ngả về phía sau theo chiều chạy
      const top = new THREE.Vector3(bx + q.hx * lean, y0 + H, bz + q.hz * lean);
      const pylonGeo = tube([[bx, 0, bz], [bx + q.hx * lean * 0.5, y0 + H * 0.5, bz + q.hz * lean * 0.5], [top.x, top.y, top.z]].map(([x, y, z]) => [x, y, z]), 1.3, 0.5, 12, 10);
      const pylon = new THREE.Mesh(pylonGeo, new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.6 }));
      pylon.castShadow = true; root.add(pylon);
      const cablePts = [];
      for (let k = -7; k <= 7; k++) {
        if (!k) continue;
        const s = cableBr.c + k * 4.2;
        pathAt(s, q);
        for (const lat of [OUTER - 0.3, cableBr.inner + 0.3]) {
          const ty = top.y - Math.abs(k) * 0.9 - 2;
          cablePts.push(top.x, ty, top.z, q.x + q.nx * lat, sideY(s, lat) + 0.2, q.z + q.nz * lat);
        }
      }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cablePts, 3));
      const cableMat = new THREE.LineBasicMaterial({ color: 0xf2f2f2 });
      root.add(new THREE.LineSegments(cg, cableMat));
      cableBr.cableMat = cableMat;
    }

    // ---------- Phố Đà Nẵng: cao ốc hai bờ, đèn cửa sổ ban đêm ----------
    const winTex = canvasTex(64, 128, (g, w, h) => {
      g.fillStyle = '#7f8a96'; g.fillRect(0, 0, w, h);
      for (let y = 4; y < h; y += 8) for (let x = 3; x < w; x += 8) { g.fillStyle = Math.random() < 0.5 ? '#9fb4c8' : '#5d6b7a'; g.fillRect(x, y, 5, 5); }
    });
    const litTex = canvasTex(64, 128, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      for (let y = 4; y < h; y += 8) for (let x = 3; x < w; x += 8) if (Math.random() < 0.55) { g.fillStyle = pick(['#ffd890', '#fff0c8', '#bfe0ff', '#ffc070']); g.fillRect(x, y, 5, 5); }
    });
    winTex.wrapS = winTex.wrapT = litTex.wrapS = litTex.wrapT = THREE.RepeatWrapping;
    winTex.repeat.set(2, 4); litTex.repeat.set(2, 4);
    const towerMat = new THREE.MeshStandardMaterial({ map: winTex, emissiveMap: litTex, emissive: 0xffffff, emissiveIntensity: 0.05, roughness: 0.5, metalness: 0.2 });
    glowMats.push([towerMat, 0.05, 1.4]);
    // Lòng vòng đua tính theo đúng hình đường (điểm nằm trong đa giác tim đường), không theo khung chữ nhật cố định
    const loopPoly = [];
    for (let s = 0; s < LAP; s += 4) { const p = pathAt(s); loopPoly.push([p.x, p.z]); }
    const inLoop = (x, z) => {
      let inside = false;
      for (let i = 0, j = loopPoly.length - 1; i < loopPoly.length; j = i++) {
        const [xi, zi] = loopPoly[i], [xj, zj] = loopPoly[j];
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
      }
      return inside;
    };
    // Chủ kênh thấy cao ốc dày quá: vùng phía tây sau khúc chữ S (MOUNT_X) bỏ phố, dựng cảnh núi; phố giữ ở các phía còn lại
    const MOUNT_X = -95;
    const towers = [];
    const B = { minX: -260, maxX: 260, minZ: -320, maxZ: 320 };
    for (let k = 0; k < 2400 && towers.length < 170; k++) {
      const x = rand(B.minX, B.maxX), z = rand(B.minZ, B.maxZ);
      if (x < MOUNT_X) continue;
      const rd = Math.abs(riverDist(x, z));
      if (rd < RIVER_HALF + 12) continue;
      const d = distToTrack(x, z);
      const insideLoop = inLoop(x, z);
      if (d < (insideLoop ? 26 : 30)) continue;
      const far = Math.hypot(x, z) > 160;
      const w = rand(10, 18), dpt = rand(10, 18);
      const h = insideLoop ? rand(10, 22) : far ? rand(35, 110) : rand(18, 55);
      if (towers.some((t) => Math.abs(t.x - x) < (t.w + w) / 2 + 3 && Math.abs(t.z - z) < (t.d + dpt) / 2 + 3)) continue;
      towers.push({ x, z, w, d: dpt, h });
    }
    const tower = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), towerMat, towers.length);
    towers.forEach((t, i) => {
      dummy.position.set(t.x, 0, t.z); dummy.rotation.set(0, riverYaw + (Math.random() < 0.5 ? 0 : Math.PI / 2), 0); dummy.scale.set(t.w, t.h, t.d); dummy.updateMatrix();
      tower.setMatrixAt(i, dummy.matrix);
      tower.setColorAt(i, col.setHex(pick([0xffffff, 0xe8eef4, 0xf4ece0, 0xdfe8e4, 0xeae4f2])));
    });
    tower.castShadow = false; tower.receiveShadow = true; root.add(tower); tris += towers.length * 12;
    // Vành đèn LED đổi màu trên nóc cao ốc
    const crownMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const crowns = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.6, 1).translate(0, 0.3, 0), crownMat, towers.length);
    towers.forEach((t, i) => {
      dummy.position.set(t.x, t.h, t.z); dummy.rotation.set(0, 0, 0); if (t.h > 40) dummy.scale.set(t.w * 1.02, 1, t.d * 1.02); else dummy.scale.setScalar(0);   // chỉ cao ốc trên 40 m có vành đèn dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix); crowns.setColorAt(i, col.setHex(pick([0x3aa8ff, 0xff4fa0, 0xffd04a, 0x5aff9a, 0xb070ff])));
    });
    root.add(crowns);

    // ---------- Cảnh núi phía tây (lấy mô hình từ cảnh Thung lũng núi) ----------
    // Thế chỗ vùng phố đã bỏ: ruộng bậc thang và rừng thông sát đường, nhà gỗ, đào mận nở hoa, sau là núi đá vôi và dãy
    // núi xa có mây vờn. Karst_*/Ridge_* chuẩn hoá cao 1 (blender/build_theme_nui.py), co giãn không đều cho mỗi ngọn một
    // dáng; thiếu file thì cảnh vẫn chạy, chỉ không có núi
    const NM = await ctx.loadProps('models/theme_nui.glb').catch(() => ({}));
    if (NM.Karst_0 && NM.Ridge_0) {
      // núi xa trong sương: chỉ phủ một phần sương để vẫn hiện dáng xanh lam mờ, đổi màu theo buổi như mọi vật khác
      const hazy = (base, amount) => {
        const m = base.clone();
        m.onBeforeCompile = (sh) => {
          sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `
            #ifdef USE_FOG
              float fogFactor = smoothstep(fogNear, fogFar, vFogDepth) * ${amount.toFixed(2)};
              gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
            #endif`);
        };
        m.customProgramCacheKey = () => `danang-haze-${amount}`;
        return m;
      };
      const placeMany = (prop, list, material = prop.material) => {
        if (!prop || !list.length) return null;
        const im = new THREE.InstancedMesh(prop.geometry, material, list.length);
        list.forEach((o, i) => {
          dummy.position.set(o.x, o.y ?? 0, o.z); dummy.rotation.set(0, o.ry ?? rand(0, 6.3), 0);
          dummy.scale.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1); dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix); im.setColorAt(i, col.setHex(o.c ?? 0xffffff));
        });
        im.receiveShadow = true; root.add(im); tris += list.length * (prop.geometry.index ? prop.geometry.index.count / 3 : 0);
        return im;
      };
      const used = [];   // vòng chiếm chỗ để các vật trong cảnh núi không chồng lên nhau
      const free = (x, z, r, gap = 30) => x < MOUNT_X && distToTrack(x, z) >= gap && used.every((u) => Math.hypot(u.x - x, u.z - z) > u.r + r);
      const take = (x, z, r) => used.push({ x, z, r });
      const tryPlace = (n, tries, gen) => { for (let k = 0, got = 0; k < tries && got < n; k++) if (gen()) got++; };
      // núi đá vôi đứng hàng sau, dãy núi xa phía sau nữa
      const karsts = [[], [], [], []], ridges = [[], [], []], clouds = [[], []];
      let ki = 0;
      tryPlace(14, 400, () => {
        const x = rand(-300, -150), z = rand(-280, 320), w = rand(45, 80);
        if (!free(x, z, w * 0.45, 60)) return false;
        take(x, z, w * 0.45);
        karsts[ki % 4].push({ x, z, y: -1, sx: w * rand(0.85, 1.15), sz: w, sy: rand(34, 78), c: ki % 2 ? 0xe8eef0 : 0xffffff }); ki++;
        if (Math.random() < 0.5) clouds[ki % 2].push({ x: x + 20, z, y: rand(22, 40), s: rand(1.6, 2.6) });
        return true;
      });
      for (let i = 0; i < 6; i++) ridges[i % 3].push({ x: rand(-380, -340), z: -260 + i * 110 + rand(-20, 20), y: -1, ry: Math.PI / 2 + rand(-0.2, 0.2), sx: rand(130, 170), sz: rand(70, 100), sy: rand(50, 78), c: 0xdfe8f0 });
      for (let i = 0; i < 6; i++) clouds[i % 2].push({ x: rand(-320, -160), z: rand(-250, 300), y: rand(55, 80), s: rand(2, 3.2) });
      // ruộng bậc thang và nhà gỗ ở hàng trước, gần đường
      const terraces = [[], [], []], houses = [[], []], pines = [[], []], blossoms = [[], []], rocks = [[], []];
      tryPlace(7, 300, () => {
        const i = Math.random() * 3 | 0, r = [14, 17, 24][i];
        const x = rand(-150, -100), z = rand(-220, 260);
        if (!free(x, z, r, 34 + r * 0.4)) return false;
        take(x, z, r); terraces[i].push({ x, z, y: -0.3 }); return true;
      });
      tryPlace(8, 300, () => {
        const x = rand(-150, -100), z = rand(-220, 260);
        if (!free(x, z, 6, 34)) return false;
        take(x, z, 6); houses[Math.random() * 2 | 0].push({ x, z }); return true;
      });
      tryPlace(160, 2500, () => {
        const x = rand(-260, -98), z = rand(-280, 320);
        if (!free(x, z, 1.6, 24)) return false;
        take(x, z, 1.6); pines[Math.random() * 2 | 0].push({ x, z, s: rand(0.8, 1.5) }); return true;
      });
      tryPlace(26, 600, () => {
        const x = rand(-160, -98), z = rand(-220, 260);
        if (!free(x, z, 2.2, 24)) return false;
        take(x, z, 2.2); blossoms[Math.random() * 2 | 0].push({ x, z, s: rand(0.9, 1.3) }); return true;
      });
      tryPlace(18, 400, () => {
        const x = rand(-200, -98), z = rand(-240, 280);
        if (!free(x, z, 2, 24)) return false;
        take(x, z, 2); rocks[Math.random() * 2 | 0].push({ x, z, s: rand(1, 2.4) }); return true;
      });
      const karstMat = hazy(NM.Karst_0.material, 0.5), ridgeMat = hazy(NM.Ridge_0.material, 0.62);
      karsts.forEach((l, i) => placeMany(NM[`Karst_${i}`], l, karstMat));
      ridges.forEach((l, i) => placeMany(NM[`Ridge_${i}`], l, ridgeMat));
      terraces.forEach((l, i) => placeMany(NM[`TerraceHill_${i}`], l));
      houses.forEach((l, i) => placeMany(NM[`WoodHouse_${i}`], l));
      pines.forEach((l, i) => placeMany(NM[`Pine_${i}`], l));
      placeMany(NM.PeachTree, blossoms[0]); placeMany(NM.PlumTree, blossoms[1]);
      rocks.forEach((l, i) => placeMany(NM[`Rock_${i}`], l));
      if (NM.Cloud_0) {
        const cloudMat = hazy(NM.Cloud_0.material, 0.35);
        cloudMat.emissive = new THREE.Color(0x2a3040);
        clouds.forEach((l, i) => placeMany(NM[`Cloud_${i}`], l, cloudMat));
      }
    }

    // ---------- Vòng đu quay ven sông (biểu tượng đêm Đà Nẵng) ----------
    const wheel = new THREE.Group();
    {
      const wpos = atRiver(-150, -(RIVER_HALF + 26));
      if (distToTrack(wpos.x, wpos.z) < 40) atRiver(150, RIVER_HALF + 26, wpos);
      wheel.position.set(wpos.x, 0, wpos.z); wheel.rotation.y = riverYaw;
      const R = 34;
      const frameMat = new THREE.MeshStandardMaterial({ color: 0xe6e8ee, roughness: 0.4, metalness: 0.4 });
      const legs = [[-12, 0], [12, 0]];
      for (const [lx] of legs) for (const sz of [-4, 4]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, R + 6, 8), frameMat);
        leg.position.set(lx * 0.5, (R + 6) / 2, sz); leg.rotation.z = -Math.sign(lx) * 0.33; wheel.add(leg);
      }
      const rim = new THREE.Group(); rim.position.y = R + 6; wheel.add(rim);
      rim.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.45, 8, 72), frameMat));
      const ledRing = new THREE.Mesh(new THREE.TorusGeometry(R + 0.6, 0.18, 6, 96), new THREE.MeshBasicMaterial({ color: 0xff6ad0 }));
      rim.add(ledRing);
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, R, 4), frameMat);
        spoke.position.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0); spoke.rotation.z = a - Math.PI / 2; rim.add(spoke);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 2.2), new THREE.MeshStandardMaterial({ color: pick([0xff5a6a, 0x5ab0ff, 0xffd04a, 0x6ae08a]), roughness: 0.5 }));
        cab.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); rim.add(cab);
      }
      wheel.userData.rim = rim; wheel.userData.led = ledRing;
      root.add(wheel); tris += 3000;
    }

    // ---------- Núi Sơn Trà phía xa, mây núi phía tây ----------
    const mtnKeys = Object.keys(ctx.P).filter((k) => /^Mountain_\d$/.test(k));
    if (mtnKeys.length) {
      const place = (k, x, z, s, ry) => { const m = new THREE.Mesh(ctx.P[k].geometry, ctx.P[k].material); m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = ry; root.add(m); };
      // bán đảo Sơn Trà: dải núi thấp dài ở cuối sông phía biển
      const sea = atRiver(420, 120);
      place(mtnKeys[0], sea.x, sea.z, 9, 0.4); place(mtnKeys[1 % mtnKeys.length], sea.x + 90, sea.z - 70, 7, 1.2);
      const west = atRiver(-460, -60);
      place(mtnKeys[2 % mtnKeys.length], west.x, west.z, 8, 2.1);
    }

    // ---------- Pano cổ vũ quanh vạch xuất phát ----------
    {
      pathAt(ctx.START_S + 22, q);
      const lat = HALF_W + 26;
      const bb = textPlane('ĐUA BÒ ĐÀ NẴNG', 16, 4, '#a8141c', '#ffd34d');
      bb.position.set(q.x + q.nx * lat, 7, q.z + q.nz * lat); bb.rotation.y = Math.atan2(-q.nx, -q.nz);
      root.add(bb);
      const legM = new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.6 });
      for (const off of [-6, 6]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5, 0.4), legM);
        leg.position.set(bb.position.x + q.hx * off, 2.5, bb.position.z + q.hz * off); root.add(leg);
      }
    }

    // ---------- Ban đêm: rồng rực vàng, phố lên đèn, mặt sông in bóng đèn, lửa trong miệng rồng ----------
    const fogC = new THREE.Color();
    const ledHues = [0x48a8ff, 0xb060ff, 0xff4fa0, 0xffc040, 0x4fffb0];
    const t0 = performance.now();
    // ---------- Rồng phun lửa: luồng khói đỏ dày cuồn cuộn từ miệng ----------
    // Chủ kênh muốn lửa làm bằng khói đỏ dày, phun thẳng vào đàn bò lúc chúng lao tới đầu rồng ở đầu cầu: game gọi
    // breathe() qua landmark.onBreathe. Hạt khói đi từ lõi vàng cam, qua đỏ thẫm, tan thành khói nâu đỏ; phình to và chậm dần
    const SMOKE_N = 1600;   // đủ chỗ cho hơi lửa to, sống lâu mà không ghi đè hạt còn đang bay
    const sPos = new Float32Array(SMOKE_N * 3), sCol = new Float32Array(SMOKE_N * 3), sSize = new Float32Array(SMOKE_N), sAlpha = new Float32Array(SMOKE_N);
    const sVel = new Float32Array(SMOKE_N * 3), sLife = new Float32Array(SMOKE_N), sMax = new Float32Array(SMOKE_N), sRnd = new Float32Array(SMOKE_N), sHue = new Uint8Array(SMOKE_N);
    const smokeGeo = new THREE.BufferGeometry();
    smokeGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    smokeGeo.setAttribute('aColor', new THREE.BufferAttribute(sCol, 3));
    smokeGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
    smokeGeo.setAttribute('aAlpha', new THREE.BufferAttribute(sAlpha, 1));
    const puffTex = canvasTex(64, 64, (g) => {
      for (const [x, y, r] of [[32, 34, 26], [22, 28, 16], [42, 28, 17], [30, 18, 14], [42, 42, 15], [20, 42, 14]]) {
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      }
    }, false);
    const smokeMat = new THREE.ShaderMaterial({
      uniforms: { map: { value: puffTex }, uScale: { value: 900 } },
      vertexShader: `
        attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
        uniform float uScale; varying float vA; varying vec3 vC;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min(aSize * uScale / max(-mv.z, 0.5), 900.0);
          vA = aAlpha; vC = aColor;
        }`,
      fragmentShader: `
        uniform sampler2D map; varying float vA; varying vec3 vC;
        void main() {
          float a = texture2D(map, gl_PointCoord).a * vA;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vC, a);
        }`,
      transparent: true, depthWrite: false,
    });
    const smoke = new THREE.Points(smokeGeo, smokeMat);
    smoke.frustumCulled = false;
    root.add(smoke);
    let sNext = 0, breathUntil = -1, breathFrom = -1, lastSec = 0;
    const mouth = new THREE.Vector3(), mouthDir = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
    const FIRE_HUES = [new THREE.Color(1, 0.78, 0.04), new THREE.Color(1, 0.4, 0.02), new THREE.Color(0.9, 0.06, 0.02)], cOld = new THREE.Color(0.32, 0.05, 0.03), cc = new THREE.Color();
    function emitSmoke(n) {
      fire.updateWorldMatrix(true, false);
      mouth.setFromMatrixPosition(fire.matrixWorld);
      mouthDir.set(0, 1, 0).applyQuaternion(fire.getWorldQuaternion(tmpQ)).normalize();   // nón lửa chĩa theo trục +Y của nó
      for (let k = 0; k < n; k++) {
        const i = sNext = (sNext + 1) % SMOKE_N;
        sPos[i * 3] = mouth.x + (Math.random() - 0.5) * 1.2; sPos[i * 3 + 1] = mouth.y + (Math.random() - 0.5) * 1.2; sPos[i * 3 + 2] = mouth.z + (Math.random() - 0.5) * 1.2;
        // chủ kênh muốn lửa to, phun dài rồi bay bổng lên: phun mạnh, hất thêm vận tốc lên trời và loe rộng hơn
        const sp = 22 + Math.random() * 14;
        sVel[i * 3] = mouthDir.x * sp + (Math.random() - 0.5) * 9;
        sVel[i * 3 + 1] = mouthDir.y * sp + 2 + Math.random() * 7;
        sVel[i * 3 + 2] = mouthDir.z * sp + (Math.random() - 0.5) * 9;
        sLife[i] = sMax[i] = 2.4 + Math.random() * 1.4;
        sRnd[i] = Math.random();   // mỗi cụm khói to nhỏ, bốc nhanh chậm khác nhau: luồng lửa tơi ra thành nhiều cụm, không dính một khối
        sHue[i] = Math.random() * 3 | 0;   // ba màu lửa đậm đan xen: vàng, cam, đỏ
      }
    }
    function updateSmoke(sec) {
      const dt = Math.min(0.05, Math.max(0, sec - lastSec)); lastSec = sec;
      if (sec >= breathFrom && sec < breathUntil) {
        // phun dồn dập lúc đầu, nhỏ dần ở cuối hơi lửa
        const k = (sec - breathFrom) / (breathUntil - breathFrom);
        emitSmoke(Math.round((1 - k * 0.5) * 5));
      }
      for (let i = 0; i < SMOKE_N; i++) {
        if (sLife[i] <= 0) { if (sAlpha[i]) { sAlpha[i] = 0; sSize[i] = 0; } continue; }
        sLife[i] -= dt;
        const t = 1 - Math.max(0, sLife[i]) / sMax[i];
        const damp = Math.exp(-0.8 * dt);
        const r = sRnd[i], sway = Math.sin(sec * 2.6 + i * 1.7) * 3.2 * dt;   // khói uốn lượn khi bốc lên
        sVel[i * 3] = sVel[i * 3] * damp + sway; sVel[i * 3 + 2] = sVel[i * 3 + 2] * damp - sway;
        sVel[i * 3 + 1] = sVel[i * 3 + 1] * damp + (3.5 + 6 * r) * dt;   // khói nóng bốc lên trời
        sPos[i * 3] += sVel[i * 3] * dt; sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt; sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
        // giữ nguyên màu lửa đậm hơn nửa quãng bay rồi mới tàn thành khói đỏ thẫm
        cc.copy(FIRE_HUES[sHue[i]]); if (t > 0.5) cc.lerp(cOld, (t - 0.5) / 0.5);
        sCol[i * 3] = cc.r; sCol[i * 3 + 1] = cc.g; sCol[i * 3 + 2] = cc.b;
        sSize[i] = (1.2 + 9.5 * (1 - (1 - t) * (1 - t))) * (0.35 + 1.1 * sRnd[i]);
        sAlpha[i] = (t < 0.08 ? t / 0.08 : Math.pow(1 - t, 1.4)) * 0.7;
      }
      smokeGeo.attributes.position.needsUpdate = true; smokeGeo.attributes.aColor.needsUpdate = true;
      smokeGeo.attributes.aSize.needsUpdate = true; smokeGeo.attributes.aAlpha.needsUpdate = true;
    }
    // game gọi mỗi khi đôi dẫn đầu tới một mốc breatheS: hơi đầu ngắn (~70 m trước đầu rồng), ngắt một nhịp rồi hơi sau
    // phun dài tới lúc đàn bò chạy qua đầu rồng
    const breathe = (sec0 = 5) => { const sec = (performance.now() - t0) / 1000; breathFrom = sec; breathUntil = sec + sec0; };
    const bufSize = new THREE.Vector2();
    tower.onBeforeRender = (renderer, scene, camera) => {
      if (!scene.fog) return;
      fogC.copy(scene.fog.color);
      const lum = 0.2126 * fogC.r + 0.7152 * fogC.g + 0.0722 * fogC.b;
      const tt = Math.min(1, Math.max(0, (0.3 - lum) / 0.22)), glow = tt * tt * (3 - 2 * tt);
      const sec = (performance.now() - t0) / 1000;
      for (const [m, lo, hi] of glowMats) m.emissiveIntensity = lo + (hi - lo) * glow;
      streakMat.opacity = glow * 0.55;
      // dải LED thành cầu và vành đu quay đổi màu chậm như đèn sân khấu
      ledMat.color.setHex(ledHues[Math.floor(sec / 3) % ledHues.length]).multiplyScalar(0.35 + 0.65 * glow);
      crownMat.color.setScalar(0.3 + 0.7 * glow);
      wheel.userData.rim.rotation.z = sec * 0.05;
      wheel.userData.led.material.color.setHex(ledHues[(Math.floor(sec / 2) + 2) % ledHues.length]).multiplyScalar(0.4 + 0.6 * glow);
      lampHeadMat.color.setRGB(1, 0.89, 0.66).multiplyScalar(0.55 + 0.45 * glow);
      if (cableBr.cableMat) cableBr.cableMat.color.setHex(glow > 0.3 ? ledHues[(Math.floor(sec / 4) + 1) % ledHues.length] : 0xf2f2f2);
      updateSmoke(sec);
      renderer.getDrawingBufferSize(bufSize);
      smokeMat.uniforms.uScale.value = bufSize.y / (2 * Math.tan(camera.fov * Math.PI / 360));
      waterTex.offset.x = sec * 0.004;
    };
    tower.frustumCulled = false;
    window.__danangBreathe = breathe;   // thử phun lửa từ console khi chỉnh cảnh
    ctx.extra(streaks); ctx.extra(crowns);
    console.info(`[danang] ${towers.length} cao ốc, ~${Math.round(tris / 1000)}k tam giác dựng riêng`);
  },
};
