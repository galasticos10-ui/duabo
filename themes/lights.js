// Dây đèn hai bên đường đua, dùng chung cho các cảnh (Phố thị, Làng chài, Thung lũng núi).
// Cột mảnh cách đều, giữa hai cột là dây bóng võng xuống. Bóng đèn không chịu ánh sáng (MeshBasic) nên ban đêm tự
// rực; quầng sáng quanh bóng và vũng sáng ấm trên mép đường chỉ hiện khi trời tối.
// Vành ngoài cột đứng sau lưng khán giả và lều che (lều cách tim đường HALF_W + 3), vành trong lùi qua biển số mét
// (HALF_W + 2.4) để không đâm vào nhau. Quanh cổng xuất phát bỏ trống cho khỏi vướng cổng.

export function stringLights(ctx, {
  tints = [0xffd27a],
  postColor = 0x2a2c30,
  capColor = 0xc9a24a,
  bulbSize = 0.11,
  height = 5.4,
  sag = 1.0,
  gap = 12,
  step = 0.9,
  sides,
  pool = [255, 214, 150],
  // Lồng đèn thay bóng tròn: [{ shade: Mesh, frame: Mesh }], gốc mỗi lồng ở móc treo; treo thưa hơn bóng (lanternStep m)
  lanterns = null,
  lanternStep = 2.4,
  lanternScale = 1.35,     // cỡ thật (~1,15 m cả tua) nhìn từ máy quay đua thì bé quá
} = {}) {
  const { THREE, HALF_W, LAP, root, groundY } = ctx;
  const lats = sides || [HALF_W + 5.2, -(HALF_W + 3.4)];
  const dummy = new THREE.Object3D(), col = new THREE.Color(), q = {};
  const nearGate = (s0) => { const d = ((s0 - ctx.START_S) % LAP + LAP) % LAP; return Math.min(d, LAP - d) < 7; };
  const top = (s0, lat) => { ctx.pathAt(s0, q); return [q.x + q.nx * lat, ctx.sideY(s0, lat, q) + height, q.z + q.nz * lat]; };

  const posts = [], wire = [], bulbs = [];
  const n = Math.floor(LAP / gap);
  for (const lat of lats) {
    for (let i = 0; i < n; i++) {
      const s0 = i * LAP / n, s1 = (i + 1) * LAP / n;
      if (nearGate(s0)) continue;
      const a = top(s0, lat);
      posts.push(a);
      if (nearGate(s1)) continue;
      const b = top(s1, lat), m = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / (lanterns ? lanternStep : step)));
      let prev = a;
      for (let k = 1; k <= m; k++) {
        const t = k / m, drop = sag * 4 * t * (1 - t);
        const cur = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop, a[2] + (b[2] - a[2]) * t];
        wire.push(...prev, ...cur);
        if (k < m) bulbs.push([cur[0], cur[1] - bulbSize, cur[2], tints[(i * 7 + k) % tints.length], (i * 3 + k) % (lanterns ? lanterns.length : 1)]);
        prev = cur;
      }
    }
  }

  const postGeo = new THREE.CylinderGeometry(0.06, 0.09, height, 6).translate(0, -height / 2, 0);
  const postIm = new THREE.InstancedMesh(postGeo, ctx.mat(postColor), posts.length);
  const capIm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 6, 4), ctx.mat(capColor), posts.length);
  posts.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z); dummy.updateMatrix();
    postIm.setMatrixAt(i, dummy.matrix); capIm.setMatrixAt(i, dummy.matrix);
  });
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  const wires = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x1a1a1c }));
  let bulbIm, glowMats = [];
  if (lanterns) {
    // Tán vải tự sáng theo chính hoa văn của nó (emissiveMap = ảnh màu); ban ngày chỉ hơi ửng, tối mới rực
    const kinds = lanterns.map(() => []);
    bulbs.forEach((bl) => kinds[bl[4]].push(bl));
    const group = new THREE.Group();
    lanterns.forEach(({ shade, frame }, k) => {
      const list = kinds[k];
      if (!list.length) return;
      const sm = shade.material.clone();
      sm.emissive = new THREE.Color(0xffffff); sm.emissiveMap = sm.map; sm.emissiveIntensity = 0.12;
      glowMats.push(sm);
      for (const [geo, mat] of [[shade.geometry, sm], [frame.geometry, frame.material]]) {
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach(([x, y, z], i) => {
          // lắc nhẹ mỗi lồng một góc cho hàng lồng bớt đều tăm tắp
          dummy.position.set(x, y + bulbSize, z); dummy.rotation.set(0, (i * 2.39) % 6.28, 0); dummy.scale.setScalar(lanternScale); dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
        });
        group.add(im);
      }
    });
    dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
    // tâm tán lồng ~0,45 m dưới móc (trước khi phóng): quầng sáng đặt vào đó
    bulbs.forEach((bl) => { bl[1] -= 0.45 * lanternScale - bulbSize; });
    bulbIm = group;
  } else {
    bulbIm = new THREE.InstancedMesh(new THREE.SphereGeometry(bulbSize, 6, 4), new THREE.MeshBasicMaterial(), bulbs.length);
    bulbs.forEach(([x, y, z, c], i) => {
      dummy.position.set(x, y, z); dummy.updateMatrix(); bulbIm.setMatrixAt(i, dummy.matrix);
      bulbIm.setColorAt(i, col.setHex(c));
    });
  }
  root.add(postIm, capIm, wires, bulbIm);

  // Quầng sáng quanh bóng và vũng sáng trên mép đường: một ảnh tròn mờ, cộng sáng
  const [r, g, b] = pool;
  const glowTex = ctx.canvasTex(64, 64, (cv) => {
    const gr = cv.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.5, `rgba(${r},${g - 24},${b - 30},.35)`); gr.addColorStop(1, `rgba(${r},${g - 34},${b - 40},0)`);
    cv.fillStyle = gr; cv.fillRect(0, 0, 64, 64);
  }, false);
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.Float32BufferAttribute(bulbs.flatMap(([x, y, z]) => [x, y, z]), 3));
  const halo = new THREE.Points(haloGeo, new THREE.PointsMaterial({ map: glowTex, size: lanterns ? 2.6 : 1.6, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  const poolMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -2 });
  const spots = [];
  for (let s0 = 0; s0 < LAP; s0 += 6) {
    if (nearGate(s0)) continue;
    ctx.pathAt(s0, q);
    for (const lat of [HALF_W - 1.2, -(HALF_W - 1.2)]) spots.push([q.x + q.nx * lat, q.y + 0.06, q.z + q.nz * lat]);
  }
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMat, spots.length);
  spots.forEach(([x, y, z], i) => { dummy.position.set(x, y, z); dummy.scale.set(8, 1, 8); dummy.updateMatrix(); pools.setMatrixAt(i, dummy.matrix); });
  halo.visible = pools.visible = false;
  root.add(halo, pools);

  // Độ tối đọc từ màu sương mù của cảnh (chỉ buổi tối mới tối hẳn), cập nhật ngay trước khi vẽ bóng đèn
  const fogC = new THREE.Color();
  const onDark = (renderer, scene) => {
    if (!scene.fog) return;
    fogC.copy(scene.fog.color);
    const lum = 0.2126 * fogC.r + 0.7152 * fogC.g + 0.0722 * fogC.b;
    const t = Math.min(1, Math.max(0, (0.3 - lum) / 0.22)), glow = t * t * (3 - 2 * t);
    halo.material.opacity = glow * 0.9; poolMat.opacity = glow * 0.55;
    halo.visible = pools.visible = glow > 0.02;
    for (const m of glowMats) m.emissiveIntensity = 0.12 + glow * 1.5;
  };
  // Group không có onBeforeRender: gắn vào lưới đầu tiên của nhóm lồng đèn
  const hook = lanterns ? bulbIm.children[0] : bulbIm;
  if (hook) { hook.frustumCulled = false; hook.onBeforeRender = onDark; }
  return { posts: posts.length, bulbs: bulbs.length, tris: posts.length * 24 + bulbs.length * (lanterns ? 1050 : 48) + spots.length * 2 };
}
