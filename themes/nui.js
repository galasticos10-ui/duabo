import { stringLights } from './lights.js';
import { makeBirds } from './birds.js';

// Cảnh "Thung lũng núi": thung lũng vùng cao giữa vòng núi đá vôi, ruộng bậc thang, bản nhà sàn, rừng thông,
// đào mận nở hoa, suối chảy ra hồ có cọn nước. Mô hình dựng bằng blender/build_theme_nui.py.
// Tâm lâu đài trong mô hình nui_castle.glb (x, z theo mét, gốc giữa khung): lâu đài nằm lệch về góc trước bên phải
const CASTLE_SPOT = [28, -20];

export default {
  name: 'Thung lũng núi',
  icon: '',
  groundTint: 0xeef6dc,
  skirtTint: 0xcfe3b4,
  ground: 'gravel',         // đất đồi lẫn sỏi đá
  obstacle: 'rock',         // đá tảng lăn từ sườn núi
  // Đường đèo hình móng ngựa: một khúc cua kẹp tóc thọc sâu vào giữa vòng và bốn con dốc cao tới 6 m
  track: {
    shape: [[60, 75], [60, 30], [60, -15], [60, -52], [44, -84], [6, -80], [-12, -38], [-12, 12], [-44, 50], [-80, 34],
      [-84, -5], [-87, -50], [-112, -82], [-146, -66], [-160, -20], [-155, 40], [-128, 92], [-72, 118], [-10, 116],
      [44, 112], [60, 100]],
    // Đường đèo lên xuống liên tục: bốn dốc lớn và năm dốc nhỏ xen giữa
    hills: [[50, 22, 3], [118, 30, 4], [178, 18, 2.5], [238, 45, 6], [305, 20, 3], [372, 45, 6], [438, 20, 3], [495, 30, 4], [555, 22, 3.5]],
  },
  async build(ctx) {
    const { THREE, rand, pick, pathAt, distToTrack, groundY, HALF_W, LAP, TRACK_PATH, bounds } = ctx;
    const M = await ctx.loadProps('models/theme_nui.glb');
    // Vùng cảnh lâu đài, làng trên đồi, núi đá, rừng (blender/build_props.py); thiếu file thì thung lũng vẫn như cũ
    const C = await ctx.loadProps('models/nui_castle.glb').catch(() => ({}));
    // Quần thể chùa Bái Đính và bảo tháp (blender/build_props.py) làm tâm lòng vòng đua; thiếu file thì giữa vòng là hồ
    const BD = await ctx.loadProps('models/nui_baidinh.glb').catch(() => ({}));
    // Vòng núi bán tả thực dựng sẵn theo đúng hình đường đua (blender/build_nui_mountains.py): có thì thay vòng núi đá
    // vôi dựng tay; thiếu file thì dùng núi đá vôi như cũ
    const NM = await ctx.loadProps('models/nui_mountains.glb').catch(() => ({}));
    // Mặt đất thung lũng (blender/build_nui_ground.py): ảnh lớn phủ cả vùng (cỏ nhiều tông, cỏ khô, lối mòn, dải đất
    // giẫm nát hai bên đường) nhân thêm ảnh chi tiết lặp mỗi ~4 m (lá cỏ, đốm đất, sỏi) để nhìn gần không bị nhoè
    const GR = await ctx.loadProps('models/nui_ground.glb').catch(() => ({}));
    const TALL = HALF_W + 14;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    // Gắn nhãn mọi vật của cảnh để đo riêng số tam giác (window.duaBoThemes) khi canh hiệu năng
    const add = (o) => { o.userData.nuiTheme = true; return ctx.add(o); };
    if (GR.NuiGround) {
      const detail = await new THREE.TextureLoader().loadAsync('models/nui_ground_detail.jpg').catch(() => null);
      const mat = GR.NuiGround.material.clone();
      if (mat.map) mat.map.anisotropy = 8;
      // Ảnh nền vẽ theo màu đất thật nên tối hơn cỏ chung của game (các mảng cỏ sáng quanh đường hiện lên như vùng đen
      // loang lổ): nâng sáng cho khớp tông cỏ của map
      mat.color.setRGB(2.2, 2.25, 2.0);
      if (detail) {
        detail.wrapS = detail.wrapT = THREE.RepeatWrapping;
        detail.colorSpace = THREE.SRGBColorSpace;
        detail.anisotropy = 8;
        mat.onBeforeCompile = (sh) => {
          sh.uniforms.uDetail = { value: detail };
          sh.fragmentShader = `uniform sampler2D uDetail;\n${sh.fragmentShader.replace('#include <map_fragment>',
            '#include <map_fragment>\n  diffuseColor.rgb *= texture2D(uDetail, vMapUv * 225.0).rgb * 1.35;')}`;
        };
        mat.customProgramCacheKey = () => 'nui-ground-detail';
      }
      const g = new THREE.Mesh(GR.NuiGround.geometry, mat);
      g.position.y = 0.006;          // trên mặt ruộng chung (y = 0), dưới bờ hồ, suối (0,013 trở lên)
      g.receiveShadow = true;
      add(g);
      // Chân dốc của đường đua (dải đất đắp dưới các đoạn lên dốc, màu skirtTint) có màu cỏ riêng, nổi thành mảng sáng
      // loang lổ trên nền mới: phủ cùng ảnh nền, toạ độ ảnh tính theo vị trí x, z như mặt phẳng nền để liền mạch
      const gp = GR.NuiGround.geometry.attributes.position, guv = GR.NuiGround.geometry.attributes.uv;
      let i0 = 0, i1 = 0;
      for (let i = 1; i < gp.count; i++) { if (gp.getX(i) + gp.getZ(i) < gp.getX(i0) + gp.getZ(i0)) i0 = i; if (gp.getX(i) + gp.getZ(i) > gp.getX(i1) + gp.getZ(i1)) i1 = i; }
      const ku = (guv.getX(i1) - guv.getX(i0)) / (gp.getX(i1) - gp.getX(i0));
      const kv = (guv.getY(i1) - guv.getY(i0)) / (gp.getZ(i1) - gp.getZ(i0));
      // Lúc dựng cảnh chân dốc còn màu mặc định 0xd8e8c8, game chỉ tô skirtTint khi chuyển sang cảnh
      const skirtHex = [0xd8e8c8, 0xcfe3b4];
      ctx.root.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.material || !o.material.color) return;
        const hex = o.material.color.getHex();
        // Thêm hai dải cỏ viền sát rào (0x6f9a45, không ảnh): cũng sáng hơn nền mới, nổi thành vệt dọc rào
        if (!((skirtHex.includes(hex) && o.material.map) || hex === 0x6f9a45)) return;
        o.updateMatrixWorld(true);
        const pos = o.geometry.attributes.position, v = new THREE.Vector3(), uv = new Float32Array(pos.count * 2);
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          uv[i * 2] = guv.getX(i0) + (v.x - gp.getX(i0)) * ku;
          uv[i * 2 + 1] = guv.getY(i0) + (v.z - gp.getZ(i0)) * kv;
        }
        o.geometry = o.geometry.clone();
        o.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        o.material = mat;
      });
    }

    // Vùng đã dùng (đồi, bản, hồ, suối) để các vật rải sau không đè lên
    const zones = [];
    const reserved = (x, z) => zones.some(([cx, cz, r]) => (x - cx) ** 2 + (z - cz) ** 2 < r * r);
    const clearOf = (x, z, r) => !zones.some(([cx, cz, rr]) => (x - cx) ** 2 + (z - cz) ** 2 < (r + rr) ** 2);
    // Cả vòng tròn chân vật phải cách đường đủ xa, không chỉ tâm (distToTrack xa quá ~50 m trả 99)
    const footprintClear = (x, z, r, margin) => {
      if (distToTrack(x, z) < r + margin) return false;
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        if (distToTrack(x + Math.cos(a) * r, z + Math.sin(a) * r) < margin) return false;
      }
      return true;
    };

    // InstancedMesh co giãn không đều và nhuộm màu từng cái; ctx.instanced chỉ co giãn đều
    function place(prop, list, material = prop.material) {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(prop.geometry, material, list.length);
      list.forEach((o, i) => {
        dummy.position.set(o.x, (o.y ?? 0) + (o.abs ? 0 : groundY(o.x, o.z)), o.z);
        dummy.rotation.set(0, o.ry ?? 0, 0);
        dummy.scale.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1);
        dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
        if (o.c != null) im.setColorAt(i, col.setHex(o.c));
      });
      if (im.instanceColor) for (let i = 0; i < list.length; i++) if (list[i].c == null) im.setColorAt(i, col.setHex(0xffffff));
      im.receiveShadow = true;
      add(im);
      return im;
    }

    // Núi xa nằm ngoài vùng sương 190 m của game; sương đầy thì núi chìm hẳn vào trời.
    // Cho sương chỉ phủ một phần để núi vẫn hiện dáng xanh lam mờ, đổi màu theo buổi như mọi vật khác.
    const hazy = (base, amount) => {
      const m = base.clone();
      m.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `
          #ifdef USE_FOG
            float fogFactor = smoothstep(fogNear, fogFar, vFogDepth) * ${amount.toFixed(2)};
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
          #endif`);
      };
      m.customProgramCacheKey = () => `nui-haze-${amount}`;
      return m;
    };

    const poly = [];
    for (let s = 0; s < LAP; s += 3) { const p = pathAt(s); poly.push([p.x, p.z]); }
    // Khoảng cách thật tới tim đường, kể cả khi xa hơn 50 m (distToTrack khi đó chỉ trả 99)
    const trackGap = (x, z) => { let m = Infinity; for (const [px, pz] of poly) m = Math.min(m, (x - px) ** 2 + (z - pz) ** 2); return Math.sqrt(m); };
    const T = TRACK_PATH;
    const cx = (T.minX + T.maxX) / 2, cz = (T.minZ + T.maxZ) / 2;
    const ax = (T.maxX - T.minX) / 2, az = (T.maxZ - T.minZ) / 2;

    // ---------- Lâu đài và làng trên đồi, có núi đá và rừng phía sau ----------
    // Cả vùng rộng ~90 × 76 m thế chỗ một khúc của vòng núi đá vôi (đặt lẫn vào thì núi vôi che mất). Phía lâu đài
    // (-Z của mô hình) quay về đường đua, ngọn núi đá của mô hình (+Z) ở sau lưng
    let castleAt = null;
    {
      const parts = Object.values(C).filter((o) => /^Castle_\d+$/.test(o.name));
      // Khung mô hình đo từ lưới; lâu đài nằm lệch về một góc (CASTLE_SPOT). Xoay cho chính lâu đài chĩa về đoạn đường
      // gần nhất, rồi đẩy từ tâm vòng ra tới khi cả khung cách tim đường ≥ HALF_W + 4: mép đồi lâu đài sát sau hàng rào
      const box = new THREE.Box3();
      for (const o of parts) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); }
      const fits = (x, z, ry) => {
        const c = Math.cos(ry), sn = Math.sin(ry), sx = (box.max.x - box.min.x) / 10, sz = (box.max.z - box.min.z) / 10;
        for (let lx = box.min.x; lx <= box.max.x + 1e-6; lx += sx) for (let lz = box.min.z; lz <= box.max.z + 1e-6; lz += sz) {
          if (trackGap(x + lx * c + lz * sn, z - lx * sn + lz * c) < HALF_W + 4) return false;
        }
        return true;
      };
      for (let t = 0; parts.length && !castleAt && t < 30; t++) {
        const a = rand(0, 6.3);
        for (let d = 0; d < 160; d += 2) {
          const x = cx + Math.cos(a) * (ax + d), z = cz + Math.sin(a) * (az + d);
          if (trackGap(x, z) < 25 + HALF_W) continue;
          let near = poly[0];
          for (const q of poly) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < (near[0] - x) ** 2 + (near[1] - z) ** 2) near = q;
          const ry = Math.atan2(near[0] - x, near[1] - z) - Math.atan2(CASTLE_SPOT[0], CASTLE_SPOT[1]);
          if (!fits(x, z, ry)) continue;
          const g = new THREE.Group();
          g.position.set(x, 0, z);
          g.rotation.y = ry;
          for (const o of parts) {
            const m = new THREE.Mesh(o.geometry, o.material);
            m.castShadow = true; m.receiveShadow = true;
            g.add(m);
          }
          add(g);
          castleAt = [x, z];
          zones.push([x, z, 60]);
          break;
        }
      }
    }
    const offCastle = (x, z, r) => !castleAt || Math.hypot(x - castleAt[0], z - castleAt[1]) > r;
    // Chủ kênh chê rải ngẫu nhiên lộn xộn: chia viền thung lũng thành từng khu theo góc quanh tâm vòng đua, lấy hướng lâu
    // đài làm mốc 0. Đi một vòng: lâu đài, hồ và suối (+1,3), bãi cỏ trâu và hoa cải vàng (+2), đồi ruộng bậc thang đối
    // diện lâu đài (π), bản nhà sàn đào mận (-1,9), đồng tam giác mạch (-1,1)
    const theta0 = castleAt ? Math.atan2(castleAt[1] - cz, castleAt[0] - cx) : 0;
    const SECTOR = { lake: 1.3, meadow: 2.0, terraces: Math.PI, village: -1.9, flowers: -1.1 };
    const inSector = (x, z, name, half) => {
      const d = Math.atan2(z - cz, x - cx) - theta0 - SECTOR[name];
      return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < half;
    };

    // ---------- Vòng núi bao quanh thung lũng ----------
    // Camera chỉ nhìn xa 420 m: núi đứng sát ngoài vùng rải đồ, đủ gần để phía bên kia vòng đua không bị cắt cụt.
    // Đẩy từng ngọn ra xa dần theo hướng từ tâm cho tới khi chân núi cách đường đủ rộng: đường hình móng ngựa
    // có góc vuông, đặt theo hình elip thì chân núi sẽ chạm sát góc đường.
    {
      const mountainMat = hazy(M.Karst_0.material, 0.5);
      const ridgeMat = hazy(M.Ridge_0.material, 0.62);
      const karsts = [[], [], [], []], ridges = [[], [], []], clouds = [[], []];
      const realMountains = !!NM.NuiMountain_Terrain;
      if (realMountains) {
        // Sương phủ một phần như núi cũ để vòng núi xa hiện xanh lam mờ, đổi màu theo buổi
        for (const [name, amount] of [['NuiMountain_Terrain', 0.45], ['NuiMountain_Pines', 0.4], ['NuiMountain_Rocks', 0.4]]) {
          if (!NM[name]) continue;
          const m = new THREE.Mesh(NM[name].geometry, hazy(NM[name].material, amount));
          // Ảnh vật liệu canh cho ảnh xem trước nắng gắt; dưới đèn của game sườn núi sẫm nâu: nâng sáng địa hình
          if (name === 'NuiMountain_Terrain') m.material.color.setScalar(1.45);
          m.receiveShadow = true;
          add(m);
        }
      }
      const N = realMountains ? 0 : 34;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 + rand(-0.06, 0.06);
        const h = rand(32, 72), w = rand(45, 80);
        const gap = w * 0.55 + rand(38, 52) + (i % 2) * 16;
        let d = 0, x, z;
        do { x = cx + Math.cos(a) * (ax + d); z = cz + Math.sin(a) * (az + d); d += 4; } while (trackGap(x, z) < gap);
        if (!offCastle(x, z, 50 + w * 0.5)) continue;   // chừa khúc vòng núi cho vùng lâu đài
        karsts[i % 4].push({ x, z, y: -1, abs: true, ry: rand(0, 6.3), sx: w * rand(0.85, 1.15), sz: w, sy: h, c: i % 2 ? 0xe8eef0 : 0xffffff });
        if (Math.random() < 0.45) {
          // Mây vờn ngang sườn núi, lệch về phía thung lũng cho người xem thấy rõ
          const k = rand(0.5, 0.78);
          clouds[i % 2].push({ x: x - Math.cos(a) * w * 0.3, z: z - Math.sin(a) * w * 0.3, y: h * k, abs: true, ry: -a + Math.PI / 2 + rand(-0.4, 0.4), s: rand(1.6, 2.8) });
        }
      }
      for (let i = 0; i < (realMountains ? 0 : 16); i++) {
        const a = (i / 16) * Math.PI * 2 + rand(-0.1, 0.1);
        const sz = rand(70, 100), gap = sz * 0.5 + rand(105, 120);
        let d = 0, x, z;
        do { x = cx + Math.cos(a) * (ax + d); z = cz + Math.sin(a) * (az + d); d += 4; } while (trackGap(x, z) < gap);
        // Trục dài của dãy núi nằm tiếp tuyến với vòng núi
        ridges[i % 3].push({ x, z, y: -1, abs: true, ry: -Math.atan2(Math.cos(a) * az, -Math.sin(a) * ax), sx: rand(110, 150), sz, sy: rand(45, 72), c: 0xdfe8f0 });
      }
      karsts.forEach((l, i) => place(M[`Karst_${i}`], l, mountainMat));
      ridges.forEach((l, i) => place(M[`Ridge_${i}`], l, ridgeMat));
      const cloudMat = hazy(M.Cloud_0.material, 0.35);
      cloudMat.emissive = new THREE.Color(0x2a3040);
      for (let i = 0; i < 10; i++) {   // vài đám mây trôi cao giữa trời
        const a = rand(0, 6.3), d = rand(40, 110);
        clouds[i % 2].push({ x: cx + Math.cos(a) * (ax + d), z: cz + Math.sin(a) * (az + d), y: rand(55, 80), abs: true, ry: rand(0, 6.3), s: rand(2, 3.2) });
      }
      clouds.forEach((l, i) => ctx.extra(place(M[`Cloud_${i}`], l, cloudMat)));
    }

    // ---------- Hồ nước và suối ----------
    // Một hồ trong lòng vòng đua; một hồ ngoài vòng đón con suối chảy từ chân núi xuống. Suối không được cắt ngang đường đua.
    const inside = (x, z) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, zi] = poly[i], [xj, zj] = poly[j];
        if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
      }
      return c;
    };
    // Điểm theo hướng a tính từ tâm, đẩy ra cho tới khi cách đường đúng khoảng gap
    const ringPoint = (a, gap) => {
      let d = 0, x, z;
      do { x = cx + Math.cos(a) * (ax + d); z = cz + Math.sin(a) * (az + d); d += 2; } while (trackGap(x, z) < gap);
      return [x, z];
    };
    {
      const waterMat = new THREE.MeshStandardMaterial({ color: 0x5fb4d2, roughness: 0.18, metalness: 0.1 });
      const bankMat = ctx.mat(0x8a7a5a, { flatShading: false });
      // Dải suối có pháp tuyến quay lên hay xuống tuỳ chiều chảy: vẽ cả hai mặt
      const ribbonWater = waterMat.clone(), ribbonBank = bankMat.clone();
      ribbonWater.side = ribbonBank.side = THREE.DoubleSide;
      const rocks = [];
      const blob = (r) => {
        const sh = new THREE.Shape();
        const ph = [rand(0, 6), rand(0, 6)];
        for (let k = 0; k <= 28; k++) {
          const a = (k / 28) * Math.PI * 2, rr = r * (1 + 0.12 * Math.sin(2 * a + ph[0]) + 0.08 * Math.sin(3 * a + ph[1]));
          k ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        return new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2);
      };
      const lake = (px, pz, pr) => {
        const water = new THREE.Mesh(blob(pr), waterMat); water.position.set(px, 0.026, pz);
        const bank = new THREE.Mesh(blob(pr + 1.6), bankMat); bank.position.set(px, 0.014, pz);
        add(water); add(bank);
        zones.push([px, pz, pr + 4]);
        for (let k = 0; k < 14; k++) { const a = rand(0, 6.3), d = pr + rand(0.5, 2); rocks.push({ x: px + Math.cos(a) * d, z: pz + Math.sin(a) * d, ry: rand(0, 6.3), s: rand(0.4, 0.9) }); }
      };
      // Đường suối uốn lượn từ nguồn về hồ; thử giảm độ uốn rồi tới nguồn khác nếu có đoạn sát đường
      const findStream = (sources, px, pz, clear) => {
        for (const [sx, sz] of sources) {
          const len = Math.hypot(px - sx, pz - sz), n = Math.ceil(len / 2), ux = (px - sx) / len, uz = (pz - sz) / len;
          for (const amp of [8, 5, 2]) {
            const pts = [];
            let ok = true;
            for (let k = 0; k <= n && ok; k++) {
              const t = k / n, w = amp * Math.sin(t * Math.PI * 3) * Math.sin(t * Math.PI);
              const x = sx + (px - sx) * t - uz * w, z = sz + (pz - sz) * t + ux * w;
              ok = distToTrack(x, z) > clear && !reserved(x, z) || t > 0.85;
              pts.push([x, z]);
            }
            if (ok) return pts;
          }
        }
        return null;
      };
      const stream = (line) => {
        const ribbon = (half, y) => {
          const pos = [], idx = [];
          line.forEach(([x, z], k) => {
            const [x0, z0] = line[Math.max(0, k - 1)], [x1, z1] = line[Math.min(line.length - 1, k + 1)];
            const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l, nz = (x1 - x0) / l;
            const w = half * (0.7 + 0.5 * (k / line.length)) * (1 + 0.15 * Math.sin(k * 0.9));   // suối nở dần về phía hồ
            pos.push(x + nx * w, y, z + nz * w, x - nx * w, y, z - nz * w);
            if (k) idx.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k - 1, 2 * k + 1, 2 * k);
          });
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
          return g;
        };
        add(new THREE.Mesh(ribbon(2.8, 0.013), ribbonBank));
        add(new THREE.Mesh(ribbon(1.8, 0.025), ribbonWater));
        line.forEach(([x, z], k) => {
          if (k % 3 === 0) zones.push([x, z, 5]);
          if (Math.random() < 0.35) { const sd = Math.random() < 0.5 ? -1 : 1; rocks.push({ x: x + sd * rand(2.3, 3.5), z: z + rand(-1, 1), ry: rand(0, 6.3), s: rand(0.3, 0.75) }); }
        });
        // Cọn nước giữa dòng, chỗ cách đường đủ xa cho vật cao 7 m
        const k = line.findIndex(([x, z], i) => i > 6 && i < line.length - 8 && distToTrack(x, z) > TALL + 4);
        if (k < 0) return;
        const [x0, z0] = line[k], [x1, z1] = line[k + 1];
        const frame = new THREE.Mesh(M.WheelFrame.geometry, M.WheelFrame.material);
        // Trục bánh xe vuông góc dòng chảy để nước đẩy cánh
        frame.position.set(x0, 0, z0); frame.rotation.y = Math.atan2(-(z1 - z0), x1 - x0) + Math.PI / 2;
        const wheel = new THREE.Mesh(M.WaterWheel.geometry, M.WaterWheel.material);
        wheel.position.set(0, 3.2, 0); frame.add(wheel);
        wheel.onBeforeRender = () => { wheel.rotation.x = -performance.now() / 2600; };
        add(frame);
      };

      // Hồ trong vòng: chỗ rộng nhất lòng sân
      const cand = [];
      for (let x = T.minX; x < T.maxX; x += 4) for (let z = T.minZ; z < T.maxZ; z += 4) if (inside(x, z)) cand.push([x, z, distToTrack(x, z)]);
      cand.sort((p, q) => q[2] - p[2]);
      const temple = Object.values(BD).filter((o) => /^BaiDinh_\d+$/.test(o.name));
      if (temple.length && cand.length) {
        // Phóng chùa to hết cỡ lòng vòng: thử các tâm rộng nhất và các hướng xoay, mỗi chỗ tìm cỡ lớn nhất mà cả khung
        // (quần thể dài gấp đôi bề ngang) vẫn nằm trong vòng, cách tim đường ≥ HALF_W + 4
        const box = new THREE.Box3();
        for (const o of temple) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); }
        const fits = (x, z, ry, sc) => {
          const c = Math.cos(ry), sn = Math.sin(ry);
          for (let i = 0; i <= 8; i++) for (let j = 0; j <= 14; j++) {
            const lx = (box.min.x + (box.max.x - box.min.x) * i / 8) * sc, lz = (box.min.z + (box.max.z - box.min.z) * j / 14) * sc;
            const wx = x + lx * c + lz * sn, wz = z - lx * sn + lz * c;
            if (!inside(wx, wz) || trackGap(wx, wz) < HALF_W + 4) return false;
          }
          return true;
        };
        let best = null;
        // distToTrack chỉ đo tới ~50 m (xa hơn trả 99): xếp lại theo khoảng cách thật để thử đúng các chỗ rộng nhất
        const roomy = cand.map(([x, z]) => [x, z, trackGap(x, z)]).sort((p, q) => q[2] - p[2]).slice(0, 120);
        for (const [x, z] of roomy) {
          for (let k = 0; k < 24; k++) {
            const ry = (k / 24) * Math.PI;
            if (!fits(x, z, ry, best ? best.sc : 0.02)) continue;
            let lo = best ? best.sc : 0.02, hi = 1;
            for (let it = 0; it < 12; it++) { const m = (lo + hi) / 2; if (fits(x, z, ry, m)) lo = m; else hi = m; }
            if (!best || lo > best.sc) best = { x, z, ry, sc: lo };
          }
        }
        if (best) {
          const g = new THREE.Group();
          // Hạ nhẹ: nhà, tường gốc đứng trên sườn đồi (đã bỏ), đặt lên nền phẳng thì vài chỗ chân hở
          g.position.set(best.x, -0.8, best.z); g.rotation.y = best.ry; g.scale.setScalar(best.sc);
          for (const o of temple) {
            const m = new THREE.Mesh(o.geometry, o.material);
            m.castShadow = true; m.receiveShadow = true;
            g.add(m);
          }
          add(g);
          // Chừa chỗ dọc trục dài quần thể: cây, đá, đào mận không mọc đè lên chùa
          const c = Math.cos(best.ry), sn = Math.sin(best.ry), half = (box.max.x - box.min.x) * best.sc / 2;
          for (let j = 0; j <= 10; j++) {
            const lz = (box.min.z + (box.max.z - box.min.z) * j / 10) * best.sc;
            zones.push([best.x + lz * sn, best.z + lz * c, half + 3]);
          }
          if (ctx.landmark) ctx.landmark(best.x, best.z, 120 * best.sc);   // bảo tháp cao ~120 đơn vị mô hình
        }
      } else if (cand.length && cand[0][2] > HALF_W + 16) {
        const [px, pz, pd] = cand[0];
        lake(px, pz, Math.min(15, pd - HALF_W - 9));
      }
      // Hồ ngoài vòng và suối từ chân núi đổ về
      for (let t = 0; t < 12; t++) {
        const a = theta0 + SECTOR.lake + rand(-0.3, 0.3);
        const [lx, lz] = ringPoint(a, 40);
        if (reserved(lx, lz)) continue;
        const sources = [];
        for (const da of [0.5, -0.5, 0.7, -0.7, 0.35, -0.35]) sources.push(ringPoint(a + da, 58));
        const line = findStream(sources, lx, lz, HALF_W + 13);
        if (!line) continue;
        lake(lx, lz, rand(11, 14));
        stream(line);
        break;
      }
      ctx.extra(place(M.Rock_0, rocks.filter((_, i) => i % 2)));
      place(M.Rock_1, rocks.filter((_, i) => !(i % 2)));
    }

    // ---------- Đồi ruộng bậc thang ----------
    const hillR = { TerraceHill_0: 20, TerraceHill_1: 17, TerraceHill_2: 24 };
    const hills = { TerraceHill_0: [], TerraceHill_1: [], TerraceHill_2: [] };
    for (let tries = 0, n = 0; tries < 2500 && n < 9; tries++) {
      const name = pick(Object.keys(hills)), s = rand(0.8, 1.25), r = hillR[name] * s;
      const x = rand(bounds.minX, bounds.maxX), z = rand(bounds.minZ, bounds.maxZ);
      if (!inSector(x, z, 'terraces', 0.8)) continue;
      if (trackGap(x, z) > r + 45 || !footprintClear(x, z, r, TALL) || !clearOf(x, z, r + 4)) continue;   // không để đồi khuất sau chân núi
      hills[name].push({ x, z, ry: rand(0, 6.3), sx: s, sz: s, sy: s * rand(0.85, 1.15) });
      zones.push([x, z, r + 2]); n++;
    }
    for (const [name, l] of Object.entries(hills)) place(M[name], l);

    // ---------- Bản nhà sàn: vài cụm nhà quây quần, đào mận và rào đá quanh sân ----------
    const houses = [[], []], blossoms = { PeachTree: [], PlumTree: [] }, walls = [];
    for (let v = 0, tries = 0; v < 2 && tries < 600; tries++) {
      const at = ctx.freeSpot(TALL + 10, (x, z) => reserved(x, z) || !inSector(x, z, 'village', 0.45));
      if (!at || !clearOf(at[0], at[1], 22)) continue;
      const [vx, vz] = at;
      const yawBase = rand(0, 6.3);
      let built = 0;
      for (let h = 0; h < 12 && built < 5; h++) {
        const a = rand(0, 6.3), d = built ? rand(9, 20) : 0;
        const x = vx + Math.cos(a) * d, z = vz + Math.sin(a) * d;
        if (!footprintClear(x, z, 6, TALL) || !clearOf(x, z, 6)) continue;
        const ry = yawBase + pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]) + rand(-0.15, 0.15);
        houses[built % 2].push({ x, z, ry, s: rand(0.95, 1.1) });
        zones.push([x, z, 7]);
        // Rào đá trước sân, song song mặt trước nhà
        const fx = x + Math.cos(-ry) * 9, fz = z + Math.sin(-ry) * 9;
        if (distToTrack(fx, fz) > HALF_W + 12) walls.push({ x: fx, z: fz, ry: ry + Math.PI / 2, s: 1 });
        for (let t = 0; t < 3; t++) {
          const ta = rand(0, 6.3), td = rand(7, 11), tx = x + Math.cos(ta) * td, tz = z + Math.sin(ta) * td;
          if (footprintClear(tx, tz, 2, TALL) && !reserved(tx, tz)) blossoms[Math.random() < 0.6 ? 'PeachTree' : 'PlumTree'].push({ x: tx, z: tz, ry: rand(0, 6.3), s: rand(1.0, 1.35) });
        }
        built++;
      }
      if (built) { zones.push([vx, vz, 24]); v++; }
    }
    houses.forEach((l, i) => place(M[`WoodHouse_${i}`], l));

    // Đào mận quanh bản và ven hồ, không rải khắp thung lũng
    for (let i = 0; i < 40; i++) {
      const zone = i % 3 ? 'village' : 'lake';
      const at = ctx.freeSpot(14.5, (x, z) => reserved(x, z) || !inSector(x, z, zone, 0.4));
      if (at) blossoms[Math.random() < 0.55 ? 'PeachTree' : 'PlumTree'].push({ x: at[0], z: at[1], ry: rand(0, 6.3), s: rand(0.9, 1.35) });
    }
    for (const [name, l] of Object.entries(blossoms)) place(M[name], l);

    // ---------- Rừng thông mọc thành từng đám ----------
    const pines = [[], []];
    for (let c = 0; c < 8; c++) {   // vài đám thông sau bản nhà sàn
      const at = ctx.freeSpot(TALL + 14, (x, z) => reserved(x, z) || !inSector(x, z, 'village', 0.6));
      if (!at) continue;
      const n = 5 + Math.floor(Math.random() * 10);
      for (let k = 0; k < n; k++) {
        const x = at[0] + rand(-11, 11), z = at[1] + rand(-11, 11);
        if (distToTrack(x, z) > TALL && !reserved(x, z)) pines[k % 2].push({ x, z, ry: rand(0, 6.3), s: rand(0.8, 1.4) });
      }
    }
    // Rừng dày ở dải giữa mép vùng rải đồ và chân núi, che chỗ mặt đất trống
    for (let i = 0; i < 220; i++) {
      const [x, z] = ringPoint(rand(0, 6.3), rand(40, 64));
      if (distToTrack(x, z) > TALL && !reserved(x, z)) pines[i % 2].push({ x, z, ry: rand(0, 6.3), s: rand(1.0, 1.7) });
    }
    pines.forEach((l, i) => place(M[`Pine_${i}`], l));

    // Rào đá dọc đường và trước sân nhà sàn đã bỏ (chủ kênh thấy rối mắt); mảng walls vẫn gom nhưng không vẽ

    // ---------- Đồng hoa tam giác mạch (hồng tím) và hoa cải (vàng) ----------
    {
      const dots = [];
      for (let f = 0; f < 12; f++) {
        const pinkField = f % 3 !== 2;   // tam giác mạch hồng tím ở khu hoa, hoa cải vàng ở bãi cỏ
        const at = ctx.freeSpot(14, (x, z) => reserved(x, z) || !inSector(x, z, pinkField ? 'flowers' : 'meadow', 0.35));
        if (!at) continue;
        const palette = pinkField ? [0xd77fb8, 0xc76aa8, 0xeaa6cf, 0xf3d0e2] : [0xf2d23c, 0xe8c22a, 0xf7e27a];
        const r = rand(7, 12);
        for (let k = 0; k < 110; k++) {
          const a = rand(0, 6.3), d = r * Math.sqrt(Math.random());
          const x = at[0] + Math.cos(a) * d, z = at[1] + Math.sin(a) * d;
          if (distToTrack(x, z) > HALF_W + 12 && !reserved(x, z)) dots.push({ x, z, y: 0.2, ry: rand(0, 6.3), sx: rand(0.5, 0.8), sy: rand(0.25, 0.45), sz: rand(0.5, 0.8), c: pick(palette) });
        }
      }
      const flower = { geometry: new THREE.IcosahedronGeometry(0.6, 0), material: ctx.mat(0xffffff) };
      ctx.extra(place(flower, dots));
    }

    // ---------- Trâu gặm cỏ và đá tảng lác đác ----------
    const P = ctx.P;
    if (P.Buffalo) {
      const herd = [];
      for (let i = 0; i < 7; i++) { const at = ctx.freeSpot(15, (x, z) => reserved(x, z) || !inSector(x, z, 'meadow', 0.4)); if (at) herd.push({ x: at[0], z: at[1], ry: rand(0, 6.3), s: rand(1.0, 1.15) }); }
      place(P.Buffalo, herd);
    }
    const boulders = [];
    // đá tảng lăn từ núi xuống nằm dưới chân núi, không rải giữa thung lũng
    for (let i = 0; i < 40; i++) { const [x, z] = ringPoint(rand(0, 6.3), rand(34, 46)); if (!reserved(x, z)) boulders.push({ x, z, ry: rand(0, 6.3), s: rand(0.6, 1.5) }); }
    ctx.extra(place(M.Rock_1, boulders));

    // ---------- Dây đèn lồng hai bên đường: cột gỗ, đèn lồng đỏ cam to như chợ phiên vùng cao ----------
    stringLights(ctx, { tints: [0xff5a3a, 0xffa53a, 0xff5a3a, 0xffd06a, 0xff5a3a, 0xffa53a], postColor: 0x5a3d24, capColor: 0xb33a22,
      bulbSize: 0.2, step: 1.4, sag: 0.8, pool: [255, 190, 120] });

    // ---------- Voi đứng rải dọc rào phía trong đường đua: mỗi con một chỗ, ba con đứng, một con đi dạo ----------
    // Voi có xương và hoạt ảnh (models/nui_elephant.glb): mỗi con một bản sao xương riêng, hoạt ảnh chạy khi con đó được
    // vẽ (ngoài khung hình thì đứng yên, không tốn sức)
    try {
      const [{ GLTFLoader }, SkeletonUtils] = await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js')]);
      const gl = await (window.duaBoGLTF ? window.duaBoGLTF() : new GLTFLoader()).loadAsync('models/nui_elephant.glb?v=2');
      // Giữ bản gốc, không nén Draco qua Blender: bản xuất lại làm hỏng xương ở 3/4 đoạn hoạt ảnh, voi đứng chổng đầu
      const clips = Object.fromEntries(gl.animations.map((a) => [a.name, a]));
      // Box3 của cả cảnh đo ở tư thế gốc chưa áp xương (ra cỡ gần 0): đo hộp của lưới da đã áp xương, nhân hệ số co của
      // các nút cha (mô hình Sketchfab co 0,01) để biết cỡ thật. Voi to hơn voi thật (~4,6 m) cho nổi bật trên LIVE
      let skin0 = null;
      gl.scene.traverse((o) => { if (o.isSkinnedMesh && !skin0) skin0 = o; });
      gl.scene.updateMatrixWorld(true);
      skin0.computeBoundingBox();
      const ws = skin0.getWorldScale(new THREE.Vector3()).y;
      const scale = 4.6 / ((skin0.boundingBox.max.y - skin0.boundingBox.min.y) * ws);
      // Chỗ đứng: trong lòng vòng, cách tim đường ~HALF_W + 9 m (ngay sau rào trong), các con cách nhau ≥ 45 m
      const want = HALF_W + 9, cands = [];
      for (let x = T.minX; x < T.maxX; x += 2) for (let z = T.minZ; z < T.maxZ; z += 2) {
        if (!inside(x, z) || !clearOf(x, z, 6)) continue;
        const g = trackGap(x, z);
        if (g >= HALF_W + 7.5 && g <= HALF_W + 12) cands.push([x, z, Math.abs(g - want) + rand(0, 1.5)]);
      }
      cands.sort((p, q) => p[2] - q[2]);
      const spots = [];
      for (const c of cands) {
        if (spots.length >= 4) break;
        if (spots.every((s) => Math.hypot(s[0] - c[0], s[1] - c[1]) >= 45)) spots.push(c);
      }
      const make = (clipName) => {
        const e = SkeletonUtils.clone(gl.scene);
        e.scale.setScalar(scale);
        const mixer = new THREE.AnimationMixer(e);
        const act = mixer.clipAction(clips[clipName]);
        act.play();
        act.time = rand(0, clips[clipName].duration);
        let last = performance.now(), skin = null;
        e.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (!skin) skin = o; } });
        return { e, tick: (fn) => { skin.onBeforeRender = () => { const now = performance.now(); const dt = Math.min(0.1, (now - last) / 1000); last = now; mixer.update(dt); if (fn) fn(dt); }; } };
      };
      const faceTrack = (x, z) => {   // mô hình nhìn về +Z: quay mặt ra đường đua, ngó đàn bò chạy qua
        let near = poly[0];
        for (const q of poly) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < (near[0] - x) ** 2 + (near[1] - z) ** 2) near = q;
        return Math.atan2(near[0] - x, near[1] - z) + rand(-0.6, 0.6);
      };
      const names = ['Stand_00', 'Loco_WalkSlow', 'Stand_01', 'Stand_02'];
      spots.forEach(([x, z], i) => {
        zones.push([x, z, 7]);
        const v = make(names[i]);
        if (names[i] === 'Loco_WalkSlow') {
          // Con đi dạo: vòng nhỏ bán kính 3 m quanh chỗ đứng, ~1 m/s, mặt theo chiều đi
          let th = rand(0, 6.3);
          const put = () => { v.e.position.set(x + Math.cos(th) * 3, 0, z + Math.sin(th) * 3); v.e.rotation.y = Math.atan2(-Math.sin(th), Math.cos(th)); };
          put();
          v.tick((dt) => { th += dt / 3; put(); });
        } else {
          v.e.position.set(x, 0, z);
          v.e.rotation.y = faceTrack(x, z);
          v.tick();
        }
        add(v.e);
      });
    } catch (err) { console.warn('Không nạp được voi', err); }

    // ---------- Hồ sen có hòn non bộ trong lòng vòng đua (chủ kênh thấy giữa map còn trống) ----------
    // Hồ nước viền đá, lá sen và hoa sen trên mặt hồ, vịt bơi, cầu khỉ bắc qua một góc; giữa hồ là hòn non bộ: vài trụ đá
    // vôi lởm chởm cao thấp, cây bonsai và một miếu nhỏ trên đỉnh. Chọn chỗ trống rộng trong lòng vòng, xa đường đua.
    {
      const P = ctx.P;
      const water = new THREE.MeshStandardMaterial({ color: 0x4f9aa8, roughness: 0.15, metalness: 0.1 });
      const rim = ctx.mat(0x8c8679, { flatShading: true });
      const stone = new THREE.MeshStandardMaterial({ color: 0x8d8a80, roughness: 0.9, flatShading: true });
      const moss = new THREE.MeshStandardMaterial({ color: 0x5f7a3a, roughness: 0.95, flatShading: true });
      const crag = (h, w) => {
        // trụ đá vôi: khối nhiều mặt kéo cao, đỉnh vót, mép lởm chởm như đá non bộ
        const g = new THREE.DodecahedronGeometry(1, 1), p = g.attributes.position, v = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i);
          const k = 0.75 + 0.35 * Math.abs(Math.sin(v.x * 5.1 + v.y * 3.7) * Math.cos(v.z * 4.3));
          const taper = 1 - 0.55 * Math.max(0, v.y);
          p.setXYZ(i, v.x * w * k * taper, (v.y + 1) * 0.5 * h, v.z * w * k * taper);
        }
        g.computeVertexNormals();
        return g;
      };
      const ponds = [];
      for (let k = 0; k < 1500 && ponds.length < 2; k++) {
        const x = rand(T.minX, T.maxX), z = rand(T.minZ, T.maxZ), r = k < 700 ? rand(8, 11) : rand(6, 8);
        // chân đồi ruộng bậc thang loe rộng hơn vùng ghi trong zones: chừa thêm cho sườn đồi khỏi che mặt hồ
        if (!inside(x, z) || !footprintClear(x, z, r + 1.5, HALF_W + 3) || !clearOf(x, z, r + 9)) continue;
        if (ponds.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + r + 15)) continue;
        ponds.push({ x, z, r });
        zones.push([x, z, r + 3]);
      }
      const pads = [], flowers = [], ducks = [], rimRocks = [], bridges = [], shrines = [], bonsai = [];
      for (const { x, z, r } of ponds) {
        const y0 = groundY(x, z);
        // Hồ xây nổi: thành đá cao ~0,6 m quanh mép, mặt nước nằm trên mặt đất. Mặt đất thung lũng gợn nhẹ, hồ bằng mặt
        // đất thì chỗ đất gồ lên lấp mất nước
        const WALL = 0.6;
        const w = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), water); w.position.set(x, y0 + WALL - 0.08, z);
        const b = new THREE.Mesh(new THREE.RingGeometry(r - 0.1, r + 0.9, 40).rotateX(-Math.PI / 2), rim); b.position.set(x, y0 + WALL, z);
        const wall = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.9, r + 1.05, WALL + 0.6, 40, 1, true), rim);
        wall.position.set(x, y0 + (WALL - 0.6) / 2, z);
        wall.castShadow = wall.receiveShadow = true;
        add(wall);
        w.receiveShadow = b.receiveShadow = true;
        add(w); add(b);
        for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + rand(-0.1, 0.1); rimRocks.push({ x: x + Math.cos(a) * (r + 0.4), z: z + Math.sin(a) * (r + 0.4), y: 0.55, ry: rand(0, 6.3), s: rand(0.3, 0.55) }); }
        // lá và hoa sen kín nửa hồ, chừa quanh hòn non bộ
        for (let i = 0; i < 70; i++) {
          const a = rand(0, 6.3), d = Math.sqrt(Math.random()) * (r - 1);
          if (d < 3.2) continue;
          const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
          pads.push({ x: px, z: pz, y: 0.54, ry: rand(0, 6.3), s: rand(0.8, 1.4) });
          if (Math.random() < 0.35) flowers.push({ x: px + rand(-0.3, 0.3), z: pz + rand(-0.3, 0.3), y: 0.54, ry: rand(0, 6.3), s: rand(0.9, 1.3) });
        }
        for (let i = 0; i < 4; i++) { const a = rand(0, 6.3), d = rand(4, r - 1.5); ducks.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: 0.53, ry: rand(0, 6.3), s: 1 }); }
        // hòn non bộ giữa hồ
        const pillars = [[0, 0, 7.5, 1.6], [1.6, 0.8, 5, 1.2], [-1.4, 1.1, 4, 1.1], [0.6, -1.6, 3.2, 1.0], [-1.2, -1.3, 2.4, 0.9], [2.2, -0.8, 2, 0.8]];
        for (const [dx, dz, h, wd] of pillars) {
          const m = new THREE.Mesh(crag(h * rand(0.9, 1.1), wd), stone);
          m.position.set(x + dx, y0 - 0.2, z + dz); m.rotation.y = rand(0, 6.3); m.castShadow = m.receiveShadow = true;
          add(m);
          const cap = new THREE.Mesh(crag(0.5, wd * 0.55), moss);
          cap.position.set(x + dx, y0 + h * 0.78, z + dz); cap.rotation.y = rand(0, 6.3); add(cap);
          if (h > 3) bonsai.push({ x: x + dx + rand(-0.3, 0.3), z: z + dz + rand(-0.3, 0.3), y: h * 0.82, ry: rand(0, 6.3), s: rand(0.25, 0.4), abs: false });
        }
        shrines.push({ x, z, y: 7.5 * 0.97, ry: rand(0, 6.3), s: 0.28 });
        // cầu khỉ bắc từ bờ ra một góc hồ
        const a = rand(0, 6.3);
        bridges.push({ x: x + Math.cos(a) * (r - 0.5), z: z + Math.sin(a) * (r - 0.5), y: 0.6, ry: -a, s: 0.9 });
      }
      if (ponds.length) {
        if (P.LotusPad) place(P.LotusPad, pads);
        if (P.LotusFlower) place(P.LotusFlower, flowers);
        if (P.Duck) place(P.Duck, ducks);
        if (P.Shrine) place(P.Shrine, shrines);
        if (P.MonkeyBridge) place(P.MonkeyBridge, bridges);
        if (P.FlowerBush) place(P.FlowerBush, bonsai);
        if (M.Rock) place(M.Rock, rimRocks);
        else { const rg = new THREE.DodecahedronGeometry(0.8, 0); place({ geometry: rg, material: stone }, rimRocks); }
      }
    }

    // Máy quay game nhìn chếch xuống đường đua nên chim bay cao quá sẽ nằm ngoài khung: phần lớn bay ở tầm 9-25 m
    // ---------- Chim: đại bàng lượn vòng trên đỉnh núi, đàn cò trắng băng qua thung lũng, én chao thấp trên ruộng ----------
    {
      const mx = (T.minX + T.maxX) / 2, mz = (T.minZ + T.maxZ) / 2, wx = T.maxX - T.minX, wz = T.maxZ - T.minZ;
      ctx.extra(ctx.add(makeBirds(THREE, { bounds: T, color: 0x4a3524, wingColor: 0x33241a, size: 2.8, flapHz: 1.1, groups: [
        { type: 'circle', count: 2, x: mx - wx * 0.22, z: mz - wz * 0.15, r: 34, y: 24, speed: 0.22, soar: true },
        { type: 'circle', count: 1, x: mx + wx * 0.2, z: mz + wz * 0.22, r: 40, y: 32, speed: 0.2, soar: true },
      ] })));
      ctx.extra(ctx.add(makeBirds(THREE, { bounds: T, color: 0xffffff, wingColor: 0xe8e8e2, size: 1.7, flapHz: 1.7, groups: [
        { type: 'flock', count: 7, y: 15, speed: 10.5, spacing: 2.2 },
        { type: 'flock', count: 5, y: 24, speed: 11, spacing: 2.6 },
      ] })));
      ctx.extra(ctx.add(makeBirds(THREE, { bounds: T, color: 0x24262e, wingColor: 0x1a1c22, size: 0.9, flapHz: 5, groups: [
        { type: 'circle', count: 5, x: mx - wx * 0.1, z: mz + wz * 0.12, r: 11, y: 9, speed: 1.1 },
      ] })));
    }
  },
};
