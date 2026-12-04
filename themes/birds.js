// Chim bay cho các cảnh: đàn bay hình chữ V băng ngang trời và chim lượn vòng trên cao, có vỗ cánh.
// Dựng bằng hình khối đơn giản ngay trong Three.js nên cảnh nào cũng dùng được, không cần mô hình riêng.
// Mỗi loại chim là 3 lưới vẽ hàng loạt (thân, cánh trái, cánh phải); cánh xoay quanh gốc cánh để vỗ.
// Cảnh không có vòng lặp khung hình riêng nên chim tự cập nhật ngay trước khi được vẽ (onBeforeRender).

let geo = null;
function geometries(THREE) {
  if (geo) return geo;
  // Mỏ hướng -Z như các mô hình khác của game
  const body = new THREE.ConeGeometry(0.11, 0.7, 5).rotateX(-Math.PI / 2);
  const wing = (side) => {
    // Cánh là hai tam giác: gốc cánh rộng, khuỷu nhô về trước, mút cánh nhọn vuốt về sau; gốc nằm ở x = 0 để xoay
    const g = new THREE.BufferGeometry();
    const s = side;
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, -0.16, 0, 0, 0.14, s * 0.45, 0, -0.1,
      s * 0.45, 0, -0.1, 0, 0, 0.14, s * 0.95, 0, 0.16,
    ], 3));
    g.computeVertexNormals();
    return g;
  };
  geo = { body, left: wing(-1), right: wing(1) };
  return geo;
}

// groups: danh sách nhóm chim, mỗi nhóm một kiểu bay
//   { type: 'flock', count, y, speed, spacing, heading }   đàn chữ V băng qua vùng trời rồi vòng lại từ phía bên kia
//   { type: 'circle', count, x, z, r, y, speed, soar }     lượn vòng quanh một điểm; soar = chủ yếu xoè cánh lượn
export function makeBirds(THREE, { bounds, color = 0xffffff, wingColor = 0xd8d8d8, size = 1.6, flapHz = 2.2, groups = [] }) {
  const G = geometries(THREE);
  const total = groups.reduce((n, g) => n + g.count, 0);
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true, side: THREE.DoubleSide });
  const body = new THREE.InstancedMesh(G.body, mat(color), total);
  const left = new THREE.InstancedMesh(G.left, mat(wingColor), total);
  const right = new THREE.InstancedMesh(G.right, mat(wingColor), total);
  for (const m of [body, left, right]) m.frustumCulled = false;

  const rand = (a, b) => a + Math.random() * (b - a);
  const cx = (bounds.minX + bounds.maxX) / 2, cz = (bounds.minZ + bounds.maxZ) / 2;
  const span = Math.hypot(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ) + 160;   // quãng bay của đàn, dư ra ngoài vùng nhìn
  const birds = [];
  for (const g of groups) {
    if (g.type === 'flock') {
      const heading = g.heading ?? rand(0, Math.PI * 2);
      const f = { ...g, heading, dx: Math.sin(heading), dz: Math.cos(heading), offset: rand(-0.3, 0.3) * span, ph: rand(0, 1), drift: rand(0.6, 1.4) };
      for (let k = 0; k < g.count; k++) {
        const row = Math.ceil(k / 2), side = k === 0 ? 0 : k % 2 ? 1 : -1;
        birds.push({ f, back: row * (g.spacing || 2.2), lat: side * row * (g.spacing || 2.2) * 0.75, ph: rand(0, 6.3), bob: rand(0.2, 0.5) });
      }
    } else {
      for (let k = 0; k < g.count; k++) {
        birds.push({ c: g, r: g.r * rand(0.6, 1.25), y: g.y + rand(-3, 3), w: (g.speed || 0.3) * rand(0.75, 1.25) * (k % 2 ? 1 : -1) / Math.max(4, g.r) * 6,
          ph: rand(0, 6.3), bob: rand(0.5, 1.4) });
      }
    }
  }

  const base = new THREE.Object3D(), wingL = new THREE.Object3D(), wingR = new THREE.Object3D();
  base.add(wingL, wingR);
  wingL.position.x = -0.06; wingR.position.x = 0.06;
  const t0 = performance.now();
  body.onBeforeRender = () => {
    const t = (performance.now() - t0) / 1000;
    birds.forEach((b, i) => {
      let x, y, z, yaw, bank, amp;
      if (b.f) {
        const f = b.f;
        // Đàn bay thẳng theo hướng cố định, hết quãng thì xuất hiện lại từ đầu kia; lượn nhẹ sang hai bên cho mềm
        const u = ((t * f.speed / span + f.ph) % 1) - 0.5, along = u * span - b.back;
        const sway = Math.sin(t * 0.12 * f.drift + f.ph * 6) * 14;
        const px = -f.dz, pz = f.dx;   // phương ngang vuông góc hướng bay
        x = cx + f.dx * along + px * (f.offset + sway + b.lat);
        z = cz + f.dz * along + pz * (f.offset + sway + b.lat);
        y = f.y + Math.sin(t * 0.5 + b.ph) * b.bob;
        yaw = Math.atan2(-f.dx, -f.dz) - Math.cos(t * 0.12 * f.drift + f.ph * 6) * 0.06;
        bank = 0;
        amp = 0.55;
      } else {
        const a = b.ph + t * b.w, s = Math.sign(b.w);
        x = b.c.x + Math.cos(a) * b.r; z = b.c.z + Math.sin(a) * b.r;
        y = b.y + Math.sin(t * 0.35 + b.ph) * b.bob;
        yaw = Math.atan2(Math.sin(a) * s, -Math.cos(a) * s);
        bank = 0.3 * s;
        // Chim lượn: xoè cánh gần như đứng yên, thỉnh thoảng đập vài nhịp lấy đà
        amp = b.c.soar ? 0.07 + 0.5 * Math.max(0, Math.sin(t * 0.25 + b.ph * 3) - 0.8) * 5 : 0.6;
      }
      const flap = Math.sin(t * flapHz * 6.283 + b.ph * 2) * amp + (b.c && b.c.soar ? 0.12 : 0.05);
      base.position.set(x, y, z);
      base.rotation.set(0, yaw, bank);
      base.scale.setScalar(size);
      wingL.rotation.z = -flap; wingR.rotation.z = flap;
      base.updateMatrixWorld(true);
      body.setMatrixAt(i, base.matrixWorld); left.setMatrixAt(i, wingL.matrixWorld); right.setMatrixAt(i, wingR.matrixWorld);
    });
    body.instanceMatrix.needsUpdate = left.instanceMatrix.needsUpdate = right.instanceMatrix.needsUpdate = true;
  };
  const group = new THREE.Group();
  group.add(body, left, right);
  return group;
}
