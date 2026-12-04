import { stringLights } from './lights.js';
import { makeBirds } from './birds.js';

// Cảnh "Phố cổ ven biển": biển miền Trung kiểu Đà Nẵng, Hội An, Huế. Dãy nhà phố vàng Hội An dọc đường đua, Bi Đình
// lăng Tự Đức làm điểm nhấn, dây lồng đèn hai bên đường (models/bien_props.glb, blender/build_bien_props.py).
// Phần biển cũ của cảnh làng chài giữ nguyên: Biển nằm phía đông vòng đua (phía đoạn thẳng xuất phát),
// bãi cát có dừa nghiêng, thuyền thúng, ghe, giàn lưới; làng mái tôn và lăng Ông ở phía tây trong vịnh cát,
// rừng phi lao trên đồi cát xa hơn, núi Trường Sơn mờ sau cùng. Mô hình riêng: models/theme_bien.glb
// (blender/build_theme_bien.py). Biển, bọt sóng, hải âu, thuyền dập dềnh và đèn hải đăng chuyển động
// bằng onBeforeRender vì ctx không có vòng lặp khung hình riêng cho cảnh.
export default {
  name: 'Phố cổ ven biển',
  icon: '',
  groundTint: 0xf0e0b0,
  skirtTint: 0xf2deae,
  ground: 'sand',           // cát nén có vỏ sò, rong khô
  obstacle: 'driftwood',    // khúc gỗ trôi dạt
  // Chữ S kiểu lưỡi câu: đoạn thẳng xuất phát chạy dọc bờ biển, khúc giữa thắt lại ôm quanh vịnh cát của làng,
  // hai đầu là hai vòng cua rộng. Ba dốc là ba đồi cát đường băng qua.
  track: {
    shape: [[64, 75], [64, 30], [64, -10], [63, -55], [48, -92], [14, -110], [-20, -100], [-38, -68], [-25, -36],
      [2, -14], [8, 16], [-14, 42], [-52, 52], [-80, 76], [-82, 112], [-56, 138], [-14, 146], [28, 132], [56, 108]],
    hills: [[160, 28, 2.5], [330, 30, 3.5], [470, 35, 4]],
  },

  async build(ctx) {
    const { THREE, P, rand, pick, HALF_W, TRACK_PATH: T, distToTrack, canvasTex } = ctx;
    const M = await ctx.loadProps('models/theme_bien.glb');
    const dummy = new THREE.Object3D();
    const now = () => performance.now() / 1000;
    const far = (x, z, m) => distToTrack(x, z) > HALF_W + m;

    // Bờ biển uốn lượn nhẹ, cách đoạn thẳng xuất phát đủ chỗ cho khán giả và một dải bãi cát rộng
    const SHORE = T.maxX + 38;
    const shoreX = (z) => SHORE + 4 * Math.sin(z / 23) + 2 * Math.sin(z / 9 + 1);
    const Z0 = T.minZ - 320, Z1 = T.maxZ + 320;
    const onLand = (x, z, gap = 3) => x < shoreX(z) - gap;

    // Như ctx.instanced nhưng cho phép giãn khác nhau theo ba trục (đồi cát, núi)
    const instancedXYZ = (prop, spots, shadow = false) => {
      const im = new THREE.InstancedMesh(prop.geometry, prop.material, spots.length);
      spots.forEach(([x, y, z, ry, sx, sy, sz], i) => {
        dummy.position.set(x, y + ctx.groundY(x, z), z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
      });
      im.castShadow = shadow; im.receiveShadow = true;
      ctx.add(im);
      return im;
    };
    // Rải n vật bằng hàm sinh chỗ; bỏ chỗ sát vật đã đặt (cách nhau ít nhất gap m)
    const scatter = (n, gen, gap = 0, taken = []) => {
      const out = [];
      for (let k = 0; k < n * 30 && out.length < n; k++) {
        const s = gen();
        if (!s) continue;
        if (gap && taken.some(([x, , z]) => Math.hypot(x - s[0], z - s[2]) < gap)) continue;
        out.push(s); taken.push(s);
      }
      return out;
    };

    // ---------- Mặt cát phủ toàn cảnh ----------
    // Mặt ruộng chung màu xanh lúa, nhân groundTint không ra được màu cát nên trải một lớp cát riêng ở y = 0.01
    const sandTex = canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#efd9a4'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const l = Math.random();
        g.fillStyle = l < 0.5 ? 'rgba(214,184,128,.55)' : l < 0.85 ? 'rgba(250,236,200,.6)' : 'rgba(170,140,100,.45)';
        g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
      }
    });
    sandTex.repeat.set(60, 60);
    {
      const x0 = T.minX - 330, x1 = SHORE - 7;
      const sand = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, Z1 - Z0),
        // cát gốc gần như trắng dưới nắng trưa, chói trên LIVE: nhân màu cho ngả vàng xám
        new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1, color: 0xb8a888 }));
      sand.rotation.x = -Math.PI / 2; sand.position.set((x0 + x1) / 2, 0.01, (Z0 + Z1) / 2); sand.receiveShadow = true;
      ctx.add(sand);
    }

    // Dải băng chạy dọc bờ: mép trong lệch a, mép ngoài lệch b so với đường bờ
    const shoreStrip = (a, b, y, material, step = 3) => {
      const pos = [], col = [], idx = [];
      let n = 0;
      for (let z = Z0; z <= Z1; z += step, n++) {
        pos.push(shoreX(z) + a, y, z, shoreX(z) + b, y, z);
        if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n + 1, 2 * n - 2, 2 * n + 1, 2 * n);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, material); m.receiveShadow = true;
      return ctx.add(m);
    };
    // Cát ướt sẫm màu nơi sóng vừa rút, nối từ mép lớp cát khô ra dưới mép nước
    shoreStrip(-14, 3, 0.015, new THREE.MeshStandardMaterial({ color: 0xc9ad78, roughness: 0.6 }));

    // ---------- Biển ----------
    // Lưới thưa dần ra khơi; màu ngọc lam chỗ nước nông chuyển xanh thẫm ngoài xa.
    // Sóng lăn tăn chỉ nhấp nhô ngoài xa bờ (từ 0 ở mép nước), luôn trên y = 0.02 để không lộ mặt cát bên dưới.
    {
      const COLS = 30, step = 8;
      const pos = [], col = [], idx = [], base = [];
      const cNear = new THREE.Color(0x46cfc4), cMid = new THREE.Color(0x1f8fc8), cFar = new THREE.Color(0x15609e), c = new THREE.Color();
      let rows = 0;
      for (let z = Z0; z <= Z1; z += step, rows++) {
        for (let j = 0; j <= COLS; j++) {
          const u = j / COLS, d = 560 * u * u;
          pos.push(shoreX(z) + d, 0.02, z); base.push(d);
          if (d < 40) c.copy(cNear).lerp(cMid, d / 40); else c.copy(cMid).lerp(cFar, Math.min(1, (d - 40) / 160));
          col.push(c.r, c.g, c.b);
        }
      }
      for (let r = 0; r < rows - 1; r++) {
        for (let j = 0; j < COLS; j++) {
          const a = r * (COLS + 1) + j, b = a + COLS + 1;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const sea = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.25, metalness: 0.05 }));
      sea.receiveShadow = true; sea.frustumCulled = false;
      const P3 = geo.attributes.position;
      let last = 0;
      sea.onBeforeRender = () => {
        const t = now();
        if (t - last < 1 / 30) return;   // 30 lần/giây là đủ mượt cho sóng ngoài xa, đỡ tốn CPU
        last = t;
        for (let i = 0; i < P3.count; i++) {
          const d = base[i];
          if (d < 6) continue;
          const amp = Math.min(1, (d - 6) / 40) * 0.35;
          const x = P3.getX(i), z = P3.getZ(i);
          P3.setY(i, 0.02 + amp * (1 + Math.sin(x * 0.11 + t * 1.3) * Math.cos(z * 0.09 - t * 0.9)));
        }
        P3.needsUpdate = true;
      };
      ctx.add(sea);
    }

    // Bọt sóng: ba dải trắng xô vào bờ rồi rút, lệch pha nhau để lúc nào cũng thấy sóng
    const foams = [0, 1, 2].map((k) => {
      const m = shoreStrip(0, 1.6 + k * 0.4, 0.028 + k * 0.001,
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }), 2);
      m.receiveShadow = false; m.frustumCulled = false;
      return m;
    });
    foams[0].onBeforeRender = () => {
      const t = now();
      foams.forEach((m, k) => {
        const ph = ((t * 0.16 + k / 3) % 1);
        m.position.x = 14 - ph * 16;           // từ ngoài xa trôi vào, vượt mép nước 2 m rồi tan
        m.material.opacity = Math.sin(ph * Math.PI) * 0.85;
      });
    };

    // ---------- Bãi biển ----------
    const taken = [];
    const beachX = (z, a, b) => rand(Math.max(T.maxX + a, 0), shoreX(z) - b);
    const beachZ = () => rand(T.minZ - 120, T.maxZ + 120);

    // Bố cục ba khu (chủ kênh chê rải ngẫu nhiên lộn xộn): bãi biển phía đông, phố cổ trong lòng vòng đua, dãy phố rồi
    // rừng phi lao, đồi cát, núi phía tây. Dừa nghiêng ra biển (mô hình nghiêng sẵn về +x) trồng thành hai hàng so le dọc bãi
    const coconuts = [];
    for (let z = T.minZ - 120, k = 0; z < T.maxZ + 120; z += 9, k++) {
      const row = k % 2 ? 0.35 : 0.62;   // hàng trong sát khán giả, hàng ngoài gần mép nước
      const x = T.maxX + HALF_W + 15 + (shoreX(z) - 8 - (T.maxX + HALF_W + 15)) * row + rand(-1, 1);
      if (far(x, z, 15) && onLand(x, z, 5)) { const c = [x, 0, z + rand(-1.5, 1.5), rand(-0.4, 0.4), rand(0.9, 1.15)]; coconuts.push(c); taken.push(c); }
    }
    // Dừa tải về (props.glb) nếu có: dừa đơn và dừa đôi dọc bãi, cau trong làng; không có thì dùng dừa cũ của cảnh
    const V = ctx.P, newPalms = !!(V.Coconut && V.CoconutTwin && V.Areca_Leaves && V.Areca_Trunk);
    const coconut = (spots) => ctx.instanced(newPalms ? V.Coconut : M.Coconut, spots, true);
    const coconutTwin = (spots) => ctx.instanced(newPalms ? V.CoconutTwin : M.CoconutTall, spots, true);
    const areca = (spots) => (newPalms ? [ctx.instanced(V.Areca_Trunk, spots, true), ctx.instanced(V.Areca_Leaves, spots, true)]
      : [ctx.instanced(M.CoconutTall, spots, true)]);
    coconut(coconuts.filter((_, i) => i % 3));
    coconutTwin(coconuts.filter((_, i) => i % 3 === 0));

    // Ghe nằm trên cát mũi quay ra biển (mũi mô hình hướng -z), thuyền thúng gom từng cụm gần mép nước
    const boats = scatter(7, () => {
      const z = beachZ(), x = shoreX(z) - rand(7, 10);
      return far(x, z, 16) ? [x, 0, z, -Math.PI / 2 + rand(-0.4, 0.4), rand(0.9, 1.05)] : null;
    }, 14, taken);
    ctx.instanced(M.FishingBoat, boats, true);
    const baskets = [];
    for (let c = 0; c < 9; c++) {
      const z = beachZ(), x = shoreX(z) - rand(3, 6);
      if (!far(x, z, 12)) continue;
      for (let k = 0; k < 2 + (Math.random() * 3 | 0); k++) baskets.push([x + rand(-3, 3), 0, z + rand(-4, 4), rand(0, 6.3), rand(0.9, 1.1)]);
    }
    ctx.instanced(M.BasketBoat, baskets.filter((_, i) => i % 2), true);
    ctx.instanced(M.BasketBoatFlip, baskets.filter((_, i) => i % 2 === 0), true);

    // Giàn lưới quay mặt lưới về phía đường đua cho khán giả nhìn thấy
    const nets = scatter(7, () => {
      const z = beachZ(), x = beachX(z, HALF_W + 16, 10);
      return far(x, z, 16) ? [x, 0, z, Math.PI / 2 + rand(-0.3, 0.3), 1] : null;
    }, 9, taken);
    ctx.instanced(M.NetRack, nets, true);
    const racks = scatter(8, () => {
      const z = beachZ(), x = beachX(z, HALF_W + 13, 8);
      return far(x, z, 13) ? [x, 0, z, rand(0, 6.3), 1] : null;
    }, 5, taken);
    ctx.extra(ctx.instanced(M.DryingRack, racks));
    const beachRocks = scatter(6, () => { const z = beachZ(); return [shoreX(z) - rand(0, 2), 0, z, rand(0, 6.3), rand(0.8, 1.5)]; }, 10, taken);

    // ---------- Mũi đá và hải đăng ----------
    // Đặt ngoài biển phía trước đoạn thẳng xuất phát, đủ gần để không chìm hẳn vào sương xa
    const LH = { x: SHORE + 30, z: T.minZ + (T.maxZ - T.minZ) * 0.2 };
    ctx.instanced(M.Lighthouse, [[LH.x, 0, LH.z, 0.6, 1.25]], true);
    const headRocks = [];
    for (let k = 0; k < 14; k++) {
      const a = rand(0, 6.3), r = rand(9, 22);
      headRocks.push([LH.x + Math.cos(a) * r * 1.3, -0.3, LH.z + Math.sin(a) * r, rand(0, 6.3), rand(1.2, 3)]);
    }
    for (let k = 0; k < 6; k++) {    // gờ đá nối mũi vào bờ
      const t = (k + 0.5) / 6, z = LH.z + rand(-4, 4);
      headRocks.push([shoreX(z) + (LH.x - shoreX(z)) * t, -0.3, z, rand(0, 6.3), rand(1.2, 2.2)]);
    }
    ctx.instanced(M.Rocks, [...headRocks, ...beachRocks], true);

    // Đèn hải đăng quét vòng: chỉ hiện khi trời tối (đọc màu sương của cảnh, ctx không báo buổi)
    {
      const beamGeo = new THREE.ConeGeometry(7, 70, 16, 1, true).translate(0, -35, 0).rotateZ(Math.PI / 2);
      const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, depthWrite: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xfff4c0, transparent: true, opacity: 0, fog: false }));
      const topY = 21.2 * 1.25 + ctx.groundY(LH.x, LH.z);
      beam.position.set(LH.x, topY, LH.z); glow.position.copy(beam.position);
      beam.frustumCulled = glow.frustumCulled = false;
      const fogC = new THREE.Color();
      beam.onBeforeRender = (r, scene) => {
        if (scene.fog) fogC.copy(scene.fog.color);
        const lum = 0.3 * fogC.r + 0.6 * fogC.g + 0.1 * fogC.b;
        const night = Math.max(0, Math.min(1, (0.5 - lum) / 0.25));
        beam.rotation.y = now() * 0.8;
        beamMat.opacity = 0.32 * night;
        glow.material.opacity = 0.25 + 0.75 * night;
      };
      ctx.add(beam); ctx.add(glow);
    }

    // ---------- Thuyền ngoài khơi dập dềnh ----------
    const floaters = [];
    for (let k = 0; k < 12; k++) {
      const z = rand(T.minZ - 80, T.maxZ + 80);
      floaters.push({ basket: k % 3 !== 0, x: shoreX(z) + rand(22, 95), z, ry: rand(0, 6.3), ph: rand(0, 6.3) });
    }
    const floatMesh = (prop, list) => {
      const im = new THREE.InstancedMesh(prop.geometry, prop.material, list.length);
      im.frustumCulled = false;
      im.onBeforeRender = () => {
        const t = now();
        list.forEach((f, i) => {
          // ghe kê trên chống gỗ cao ~0,35 m nên hạ thấp cho thân ghe ngập nước
          dummy.position.set(f.x, (f.basket ? -0.15 : -0.55) + 0.12 * Math.sin(t * 1.4 + f.ph), f.z);
          dummy.rotation.set(0.05 * Math.sin(t * 1.1 + f.ph), f.ry + 0.0005 * t, 0.06 * Math.sin(t * 1.3 + f.ph * 2));
          dummy.scale.setScalar(1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
      };
      return ctx.extra(ctx.add(im));
    };
    floatMesh(M.BasketBoat, floaters.filter((f) => f.basket));
    floatMesh(M.FishingBoat, floaters.filter((f) => !f.basket));

    // ---------- Hải âu bay vòng ----------
    {
      const gulls = [];
      for (let k = 0; k < 18; k++) {
        const z = rand(T.minZ - 40, T.maxZ + 40);
        gulls.push({ cx: rand(T.maxX + 10, SHORE + 60), cz: z, r: rand(8, 22), y: rand(11, 24), w: rand(0.25, 0.5) * (k % 2 ? 1 : -1), ph: rand(0, 6.3) });
      }
      const im = new THREE.InstancedMesh(M.Gull.geometry, M.Gull.material, gulls.length);
      im.frustumCulled = false;
      im.onBeforeRender = () => {
        const t = now();
        gulls.forEach((g, i) => {
          const a = g.ph + t * g.w;
          dummy.position.set(g.cx + Math.cos(a) * g.r, g.y + Math.sin(t * 0.7 + g.ph) * 1.2, g.cz + Math.sin(a) * g.r);
          // hướng bay là tiếp tuyến vòng tròn; mỏ mô hình hướng -z
          const dx = -Math.sin(a) * Math.sign(g.w), dz = Math.cos(a) * Math.sign(g.w);
          dummy.rotation.set(0, Math.atan2(-dx, -dz), 0.35 * Math.sign(g.w));
          dummy.scale.setScalar(2.4); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
      };
      ctx.extra(ctx.add(im));
    }
    // Thêm mấy đàn chim biển bay thành hàng ngang trời và nhạn biển lượn trên bãi cát
    ctx.extra(ctx.add(makeBirds(THREE, { bounds: T, color: 0xffffff, wingColor: 0xcfd6dc, size: 1.7, flapHz: 2.0, groups: [
      { type: 'flock', count: 7, y: 11, speed: 9, spacing: 2.3 },
      { type: 'flock', count: 5, y: 15, speed: 10, spacing: 2.3 },
      { type: 'flock', count: 9, y: 22, speed: 8.5, spacing: 2.5 },
      { type: 'circle', count: 5, x: (T.minX + T.maxX) / 2, z: (T.minZ + T.maxZ) / 2, r: 24, y: 13, speed: 0.45, soar: true },
    ] })));

    // ---------- Phố cổ kiểu Hội An, Huế ----------
    const MID_X = (T.minX + T.maxX) / 2;
    const B = await ctx.loadProps('models/bien_props.glb').catch(() => ({}));
    const HOIAN = ['HoiAn_Road', 'HoiAn_Wall', 'HoiAn_Frontside', 'HoiAn_Whitewall', 'HoiAn_Roof'].map((n) => B[n]);
    const PAVILION = [0, 1, 2, 3].map((k) => B[`Pavilion_${k}`]);

    // Lòng vòng đua lát gạch sân đình như nền nhà Hội An (ảnh nền gạch của mô hình liền mép, lặp mỗi 3 m)
    const loop = [];
    {
      const q = {};
      for (let s0 = 0; s0 < ctx.LAP; s0 += 3) { ctx.pathAt(s0, q); loop.push([q.x, q.z]); }
    }
    const inLoop = (x, z) => {
      let c = false;
      for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
        const [xi, zi] = loop[i], [xj, zj] = loop[j];
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
      }
      return c;
    };
    if (B.HoiAn_Road) {
      const shape = new THREE.Shape(loop.map(([x, z]) => new THREE.Vector2(x, -z)));
      const geo = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
      const map = B.HoiAn_Road.material.map.clone();
      map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1 / 3, 1 / 3); map.needsUpdate = true;
      const pave = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, color: 0xb0aaa0, roughness: 0.95 }));
      pave.position.y = 0.03; pave.receiveShadow = true;
      ctx.add(pave);
      const paveDouble = pave.material.clone(); paveDouble.side = THREE.DoubleSide;
      // Chân dốc (skirt, màu mặc định 0xd8e8c8 lúc dựng) và hai dải cỏ viền rào (0x6f9a45) mang màu cỏ xanh chung của game,
      // nổi thành vệt xanh giữa phố: lát cùng gạch, toạ độ ảnh theo x, z thế giới cho liền với mặt lát
      const skirtHex = [0xd8e8c8, 0xf2deae];
      ctx.root.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || o === pave || !o.material || !o.material.color) return;
        const hex = o.material.color.getHex();
        if (!((skirtHex.includes(hex) && o.material.map) || hex === 0x6f9a45)) return;
        o.updateMatrixWorld(true);
        const pos = o.geometry.attributes.position, v = new THREE.Vector3(), uv = new Float32Array(pos.count * 2);
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          uv[i * 2] = v.x; uv[i * 2 + 1] = -v.z;
        }
        o.geometry = o.geometry.clone();
        o.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        // chân dốc gốc vẽ hai mặt (mặt lưới quay xuống ở nhiều chỗ): dùng vật liệu một mặt thì bờ dốc biến mất, đá cát đặt
        // trên bờ trông như lơ lửng giữa trời
        o.material = o.material.side === THREE.DoubleSide ? paveDouble : pave.material;
      });
    }
    const houses = [];           // điểm chiếm chỗ (tâm, góc, giữa cạnh mỗi công trình) cho các vật rải sau né ra
    const occupy = (x, z, hw, hd, ry) => {
      for (const [u, v] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const lx = u * hw, lz = v * hd;
        houses.push([x + Math.cos(ry) * lx + Math.sin(ry) * lz, 0, z - Math.sin(ry) * lx + Math.cos(ry) * lz]);
      }
    };

    // Bi Đình lăng Tự Đức làm điểm nhấn giữa lòng vòng đua: chỗ xa đường nhất, phóng to hết cỡ chỗ đó cho phép (nền 13 × 13 m)
    let pav = null;
    if (PAVILION.every(Boolean)) {
      for (let k = 0; k < 600; k++) {
        const x = rand(T.minX - 20, T.maxX), z = rand(T.minZ - 20, T.maxZ + 20);
        if (!inLoop(x, z)) continue;
        const sc = Math.min(2.0, (distToTrack(x, z) - HALF_W - 6) / 9.3);
        if (sc > 0.8 && (!pav || sc > pav.sc)) pav = { x, z, sc };
      }
    }
    if (pav) {
      // mặt chính quay về phía đường gần nhất (ngược chiều tăng khoảng cách tới đường)
      const gx = distToTrack(pav.x + 2, pav.z) - distToTrack(pav.x - 2, pav.z);
      const gz = distToTrack(pav.x, pav.z + 2) - distToTrack(pav.x, pav.z - 2);
      pav.ry = Math.atan2(-gx, -gz);
      // nền đá quét đã cắt bỏ 0,75 m dưới cùng (cả sàn trắng trong gian) (build_bien_props.py): hạ xuống cho chân cột chạm mặt lát
      for (const m of PAVILION) ctx.instanced(m, [[pav.x, -0.75 * pav.sc, pav.z, pav.ry, pav.sc]], true);
      occupy(pav.x, pav.z, 7 * pav.sc, 7 * pav.sc, pav.ry);
      if (ctx.landmark) ctx.landmark(pav.x, pav.z, 13 * pav.sc);
    }

    // Dãy nhà phố vàng mái ngói âm dương trên nền gạch (17 × 10 m, mặt tiền hướng +z mô hình) quay mặt ra đường đua
    // như phố Trần Phú; phía biển để trống cho bãi cát
    const BLOCK_HW = 8.6, BLOCK_HD = 5.3;
    const blocks = [];
    const blockFits = (x, z, ry) => {
      if (x > T.maxX - 6 || !onLand(x, z, 12)) return false;
      if (pav && Math.hypot(x - pav.x, z - pav.z) < 9.5 * pav.sc + 11) return false;
      if (blocks.some(([bx, , bz]) => Math.hypot(x - bx, z - bz) < 18)) return false;
      for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1]]) {
        const lx = u * BLOCK_HW, lz = v * BLOCK_HD;
        // lều khán giả, cột đèn đứng tới HALF_W + 5,5: nền nhà phải lùi sau đó
        if (!far(x + Math.cos(ry) * lx + Math.sin(ry) * lz, z - Math.sin(ry) * lx + Math.cos(ry) * lz, 6.5)) return false;
      }
      return true;
    };
    if (HOIAN.every(Boolean)) {
      const q = {};
      for (let s0 = 0; s0 < ctx.LAP; s0 += 4) {
        const dg = ((s0 - ctx.START_S) % ctx.LAP + ctx.LAP) % ctx.LAP;
        if (Math.min(dg, ctx.LAP - dg) < 16) continue;
        ctx.pathAt(s0, q);
        for (const sg of [1, -1]) {
          const lat = HALF_W + 13;
          const x = q.x + q.nx * lat * sg, z = q.z + q.nz * lat * sg;
          const ry = Math.atan2(-q.nx * sg, -q.nz * sg);
          if (blockFits(x, z, ry)) blocks.push([x, 0, z, ry, 1]);
        }
      }
      // Nền gạch gốc cao 1,17 m, nổi hẳn lên mặt cát: lún gần hết, chỉ nhô ~0,07 m (tường nhà cắm sẵn xuống trong nền)
      const sunk = blocks.map(([x, , z, ry, sc]) => [x, -1.1, z, ry, sc]);
      // Ảnh gốc sáng gắt dưới nắng và cát trắng của cảnh: hạ màu cho vàng đất, mái ngói trầm hơn
      HOIAN.forEach((m) => { m.material.color.setScalar(m.name === 'HoiAn_Whitewall' ? 0.5 : 0.6); });
      for (const m of HOIAN) ctx.instanced(m, sunk, true);
      for (const [x, , z, ry] of blocks) occupy(x, z, BLOCK_HW, BLOCK_HD, ry);
    }
    // Lăng Ông thờ cá voi của làng chài đứng trên bãi biển, quay mặt ra biển
    for (let k = 0; k < 200; k++) {
      const z = rand(T.minZ - 60, T.maxZ + 60), x = T.maxX + HALF_W + 24 + rand(0, 6);
      if (!far(x, z, 22) || !onLand(x, z, 14) || taken.some(([tx, , tz]) => Math.hypot(tx - x, tz - z) < 10)) continue;
      ctx.instanced(M.WhaleTemple, [[x, 0, z, Math.PI / 2, 1.2]], true);
      houses.push([x, 0, z]); taken.push([x, 0, z]);
      break;
    }
    // Chum nước đặt dưới chân nền gạch trước cửa
    const jars = blocks.slice(0, 18).map(([x, , z, ry]) => [x + Math.sin(ry) * 6 + Math.cos(ry) * rand(-6, 6), 0,
      z + Math.cos(ry) * 6.3 - Math.sin(ry) * rand(-6, 6), rand(0, 6.3), 1]);
    ctx.extra(ctx.instanced(M.Jars, jars.filter(([x, , z]) => far(x, z, 6))));

    // ---------- Phía tây: rừng phi lao sau dãy phố, đồi cát sau rừng ----------
    // Khoảng cách thật tới tim đường (distToTrack chỉ đo tới ~50 m) để xếp vật theo dải song song với đường
    const trackGap = (x, z) => { let m = Infinity; for (const [px, pz] of loop) m = Math.min(m, (x - px) ** 2 + (z - pz) ** 2); return Math.sqrt(m); };
    const westLand = (x, z) => !inLoop(x, z) && x < T.maxX - 4 && onLand(x, z, 30);
    const clearOfHouses = (x, z, r) => houses.every(([hx, , hz]) => Math.hypot(hx - x, hz - z) > r);
    const pines = scatter(170, () => {
      const x = rand(T.minX - 90, T.maxX), z = rand(T.minZ - 90, T.maxZ + 90), g = trackGap(x, z);
      return westLand(x, z) && g > HALF_W + 26 && g < HALF_W + 62 && clearOfHouses(x, z, 9) ? [x, 0, z, rand(0, 6.3), rand(0.85, 1.3)] : null;
    }, 5, [...taken]);
    ctx.instanced(M.Casuarina, pines, true);
    // Đồi cát to đặt sau rừng phi lao, chân đồi không lấn vào rừng
    const dunes = scatter(12, () => {
      const x = rand(T.minX - 140, T.maxX), z = rand(T.minZ - 140, T.maxZ + 140), s = rand(12, 22);
      return westLand(x, z) && trackGap(x, z) > HALF_W + 66 + s ? [x, 0, z, rand(0, 6.3), s, rand(2.5, 5), s * rand(0.8, 1.1)] : null;
    }, 34, []);
    instancedXYZ(M.Dune, dunes, true);

    // Cỏ cát lấm tấm khắp nơi, cả trong lòng vòng đua; thấp nên được gần đường hơn
    const grass = [];
    for (let k = 0; k < 420; k++) {
      const at = ctx.freeSpot(12, (x, z) => !onLand(x, z, 4) || (B.HoiAn_Road && inLoop(x, z)) || !clearOfHouses(x, z, 7));
      if (at) grass.push([at[0], 0, at[1], rand(0, 6.3), rand(0.8, 1.6)]);
    }
    ctx.extra(ctx.instanced(M.DuneGrass, grass));

    // ---------- Dãy Trường Sơn mờ xa phía tây ----------
    const mountains = [];
    for (let k = 0; k < 7; k++) {
      // gần hơn ~120 m thì sương chưa phủ trắng, vẫn đọc ra màu núi xanh
      mountains.push([T.minX - rand(105, 130), 0, T.minZ - 120 + k * ((T.maxZ - T.minZ + 240) / 6) + rand(-15, 15),
        rand(0, 6.3), rand(50, 75), rand(35, 55), rand(50, 75)]);
    }
    for (let i = 0; i < 3; i++) instancedXYZ(P[`Mountain_${i}`], mountains.filter((_, k) => k % 3 === i));

    // ---------- Phố cổ trong lòng vòng đua: sân Bi Đình (đèn, ghế đá, cau) và chợ đêm (quầy hàng rong, quán cóc, xe máy, người dạo) ----------
    // Đồ phố lấy từ bộ mô hình Sài Gòn (theme_thanhpho.glb), người từ models/scene.glb; chỉ đặt trong lòng vòng, gom thành
    // sân Bi Đình và một khu chợ đêm thay vì rải khắp nơi
    const C = await ctx.loadProps('models/theme_thanhpho.glb').catch(() => ({}));
    // quay mặt về phía đường đua gần nhất (cho ghế, quán hướng ra xem đua)
    const faceTrack = (x, z) => {
      const gx = distToTrack(x + 1, z) - distToTrack(x - 1, z), gz = distToTrack(x, z + 1) - distToTrack(x, z - 1);
      return Math.atan2(-gx, -gz);
    };
    const put = (name, spots, scale = 1, shadow = true) => (C[name] ? ctx.instanced(C[name], spots, shadow) : null);
    if (C.Bench) {
      // Quanh Bi Đình: vòng đèn đường và ghế đá quay vào đình, cau trồng xen; thành một sân đình gọn thay vì rải khắp nơi
      const benches = [], lamps = [], planters = [], arecas = [];
      if (pav) {
        const R = 9.5 * pav.sc + 4;
        for (let k = 0; k < 12; k++) {
          const a = pav.ry + k * Math.PI / 6;
          const at = (r) => [pav.x + Math.sin(a) * r, pav.z + Math.cos(a) * r];
          const [lx, lz] = at(R + 2.5);
          if (k % 2 === 0 && inLoop(lx, lz) && far(lx, lz, 6)) lamps.push([lx, 0, lz, a, 1]);
          const [bx, bz] = at(R);
          if (k % 3 !== 0 && inLoop(bx, bz) && far(bx, bz, 6)) benches.push([bx, 0, bz, a + Math.PI, 1]);
          const [px, pz] = at(R + 5);
          if (k % 2 === 1 && inLoop(px, pz) && far(px, pz, 7)) arecas.push([px, 0, pz, rand(0, 6.3), rand(0.9, 1.1)]);
          else if (inLoop(px, pz) && far(px, pz, 7)) planters.push([px, 0, pz, rand(0, 6.3), 1]);
        }
      }
      // Chợ đêm: chỗ rộng nhất còn lại trong lòng vòng, xa Bi Đình. Quầy hàng rong xếp vòng quanh, bàn ghế cà phê ở giữa,
      // xe máy đậu thành hàng một bên
      let mk = null;
      for (let k = 0; k < 800; k++) {
        const x = rand(T.minX, T.maxX), z = rand(T.minZ, T.maxZ);
        if (!inLoop(x, z)) continue;
        if (pav && Math.hypot(x - pav.x, z - pav.z) < 9.5 * pav.sc + 22) continue;
        const room = Math.min(trackGap(x, z) - HALF_W, ...houses.map(([hx, , hz]) => Math.hypot(hx - x, hz - z)));
        if (!mk || room > mk.room) mk = { x, z, room };
      }
      const carts = [], cafes = [], bikes = [], kiosks = [];
      if (mk && mk.room > 8) {
        const r = Math.min(9, mk.room - 3), ry0 = faceTrack(mk.x, mk.z);
        for (let k = 0; k < 7; k++) {
          const a = ry0 + k * (Math.PI * 2 / 7), x = mk.x + Math.sin(a) * r, z = mk.z + Math.cos(a) * r;
          if (inLoop(x, z) && far(x, z, 6)) (k === 3 ? kiosks : carts).push([x, 0, z, a + Math.PI, 1]);   // quầy quay vào giữa chợ
        }
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
          const x = mk.x + i * 3.2, z = mk.z + j * 3.2;
          if ((i || j) && inLoop(x, z) && far(x, z, 6)) cafes.push([x, 0, z, rand(0, 6.3), 1]);
        }
        const side = ry0 + Math.PI / 2, bx0 = mk.x + Math.sin(ry0 + Math.PI) * (r + 4), bz0 = mk.z + Math.cos(ry0 + Math.PI) * (r + 4);
        for (let k = -4; k <= 4; k++) {
          const x = bx0 + Math.sin(side) * k * 1.3, z = bz0 + Math.cos(side) * k * 1.3;
          if (inLoop(x, z) && far(x, z, 6) && clearOfHouses(x, z, 6)) bikes.push([x, 0, z, ry0 + Math.PI / 2, 1]);
        }
      }
      put('Bench', benches);
      put('StreetLamp', lamps); put('StreetLamp_Head', lamps, 1, false);
      put('Planter', planters);
      if (arecas.length) areca(arecas);
      put('FoodCart', carts); put('FoodCart_Sign', carts);
      put('Kiosk', kiosks);
      put('Cafe_Table', cafes); put('Cafe_Stools', cafes);
      put('Motorbike_Body', bikes); put('Motorbike_Rest', bikes);
      // người dạo, đứng xem: đứng thành từng tốp quanh xe hàng rong, ghế đá, quay về phía đường đua
      const P = ctx.P, kinds = ['A', 'B', 'C'].filter((k) => P[`Person${k}_Rest`] && P[`Person${k}_Shirt`]);
      if (kinds.length) {
        const people = kinds.map(() => []);
        const anchors = [...carts, ...cafes, ...benches.filter((_, i) => i % 3 === 0)];   // tốp người ở chợ đêm và vài người ngồi sân đình
        for (const [ax, , az] of anchors) {
          for (let k = 0; k < 3 + (Math.random() * 4 | 0); k++) {
            const x = ax + rand(-3, 3), z = az + rand(-3, 3);
            if (!inLoop(x, z) || !far(x, z, 5)) continue;
            people[(Math.random() * kinds.length) | 0].push([x, 0, z, faceTrack(x, z) + rand(-0.6, 0.6), rand(0.95, 1.1)]);
          }
        }
        const shirts = [0xe8452c, 0x2f7de1, 0xf2b705, 0x2bb673, 0xff8fb1, 0xffffff, 0x9b59b6, 0x1abc9c];
        const col = new THREE.Color();
        kinds.forEach((k, i) => {
          if (!people[i].length) return;
          ctx.instanced(P[`Person${k}_Rest`], people[i], true);
          const im = ctx.instanced(P[`Person${k}_Shirt`], people[i], true);
          people[i].forEach((_, j) => im.setColorAt(j, col.setHex(pick(shirts))));
          if (im.instanceColor) im.instanceColor.needsUpdate = true;
        });
      }
    }

    // ---------- Dải cát, đá dọc mép đường đua: che đường nối giữa mặt đường và nền ----------
    if (M.Rocks && M.Dune) {
      const q = {}, rocks = [], mounds = [];
      for (let s0 = 0; s0 < ctx.LAP; s0 += 1.1) {
        ctx.pathAt(s0, q);
        for (const sg of [1, -1]) {
          const lat = sg * (HALF_W + rand(-0.15, 0.35));
          const x = q.x + q.nx * lat, z = q.z + q.nz * lat;
          // Độ cao lấy theo mép đường thật (sideY), không theo lưới độ cao mặt đất: ở các dốc lưới 2 m nội suy ra cao hơn
          // mép đường cả 3-4 m, đá và cát lơ lửng giữa trời. ctx.instanced tự cộng groundY nên trừ lại
          const y = ctx.sideY(s0, lat, q) - ctx.groundY(x, z);
          if (Math.random() < 0.55) mounds.push([x, y - 0.02, z, rand(0, 6.3), rand(0.5, 0.9), rand(0.06, 0.12), rand(0.4, 0.7)]);
          if (Math.random() < 0.35) rocks.push([x + rand(-0.3, 0.3), y - 0.03, z + rand(-0.3, 0.3), rand(0, 6.3), rand(0.12, 0.28)]);
        }
      }
      instancedXYZ(M.Dune, mounds);
      ctx.extra(ctx.instanced(M.Rocks, rocks));
    }

    // ---------- Dây lồng đèn Hội An hai bên đường: cột gỗ son, bốn kiểu lồng vải hoa xen nhau ----------
    const LANTERNS = [1, 2, 3, 4].map((k) => ({ shade: B[`Lantern${k}_Shade`], frame: B[`Lantern${k}_Frame`] }));
    const useLanterns = LANTERNS.every((l) => l.shade && l.frame);
    stringLights(ctx, { tints: [0xfff0c8, 0xfff0c8, 0xff8a6a, 0xfff0c8, 0x6fe0d0, 0xfff0c8, 0xffc04a],
      postColor: useLanterns ? 0x6e2a1c : 0xb08a4a, capColor: useLanterns ? 0xc9a24a : 0x8a6a3a, pool: [255, 200, 140],
      lanterns: useLanterns ? LANTERNS : null, lanternStep: 3, sag: 0.7 });
  },
};
