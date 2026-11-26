import * as THREE from 'three';

/**
 * Mô hình 3D chi tiết dáng Toyota Camry XSE (thế hệ XV70)
 * Kích thước thật: Dài 4.885m · Rộng 1.840m · Cao 1.445m · Chiều dài cơ sở 2.825m
 * Thân xe được dựng bằng kỹ thuật Loft (nối các mặt cắt ngang siêu elip) để có bề mặt cong mượt.
 * Trục: X = chiều dài (đầu xe +X), Y = chiều cao, Z = chiều ngang.
 */

const LENGTH = 4.885;
const HALF_L = LENGTH / 2;
const FRONT_WHEEL_X = HALF_L - 0.98;
const REAR_WHEEL_X = -HALF_L + 1.08;
const WHEEL_R = 0.335;
const ARCH_R = 0.395;
const TRACK_Z = 0.8;

// Biên dạng nhìn ngang: độ cao mặt trên thân (capo -> vai xe -> nắp cốp)
const BODY_TOP = [
  [-HALF_L, 0.8],
  [-2.4, 0.92],
  [-2.3, 0.99],
  [-2.0, 1.01],
  [-1.66, 1.0],
  [-1.0, 0.985],
  [0, 0.965],
  [0.82, 0.94],
  [1.4, 0.84],
  [2.1, 0.72],
  [2.38, 0.66],
  [HALF_L, 0.62]
];

// Mép dưới thân xe (cản sau -> bậc cửa -> cản trước)
const BODY_BOTTOM = [
  [-HALF_L, 0.34],
  [-2.3, 0.23],
  [-1.9, 0.17],
  [1.9, 0.17],
  [2.3, 0.22],
  [HALF_L, 0.26]
];

// Nửa bề rộng thân xe nhìn từ trên xuống
const BODY_HW = [
  [-HALF_L, 0.74],
  [-2.36, 0.86],
  [-2.15, 0.905],
  [-1.36, 0.92],
  [0, 0.915],
  [1.46, 0.92],
  [2.2, 0.89],
  [2.38, 0.82],
  [HALF_L, 0.72]
];

// Độ "vuông" của mặt cắt ngang (số mũ siêu elip)
const BODY_N = [
  [-HALF_L, 3.2],
  [-2.2, 4.5],
  [2.2, 4.5],
  [HALF_L, 3.0]
];

// Khoang kính: kính lái dốc dài kiểu fastback của Camry
const CABIN_X_START = -1.66;
const CABIN_X_END = 0.82;
const CABIN_TOP = [
  [-1.66, 0.99],
  [-1.35, 1.17],
  [-0.95, 1.385],
  [-0.4, 1.445],
  [-0.05, 1.43],
  [0.3, 1.27],
  [0.6, 1.1],
  [0.82, 0.97]
];
const CABIN_BELT = [
  [-1.66, 0.97],
  [0.82, 0.93]
];

/** Nội suy Hermite bậc 3 qua các điểm khóa để đường cong mượt, không gãy khúc */
function sampleCurve(keys, x) {
  const n = keys.length;
  if (x <= keys[0][0]) return keys[0][1];
  if (x >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && x > keys[i + 1][0]) i += 1;
  const [x0, v0] = keys[i];
  const [x1, v1] = keys[i + 1];
  const slope = (a, b) => (keys[b][1] - keys[a][1]) / (keys[b][0] - keys[a][0]);
  const m0 = i > 0 ? slope(i - 1, i + 1) : slope(i, i + 1);
  const m1 = i + 2 < n ? slope(i, i + 2) : slope(i, i + 1);
  const h = x1 - x0;
  const t = (x - x0) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * v0 +
    (t3 - 2 * t2 + t) * h * m0 +
    (-2 * t3 + 3 * t2) * v1 +
    (t3 - t2) * h * m1
  );
}

/** Nâng mép dưới thân xe thành vòm bánh xe tại vị trí 2 trục */
function archLift(x) {
  let lift = 0;
  [FRONT_WHEEL_X, REAR_WHEEL_X].forEach((wx) => {
    const dx = x - wx;
    if (Math.abs(dx) < ARCH_R) {
      lift = Math.max(lift, WHEEL_R + Math.sqrt(ARCH_R * ARCH_R - dx * dx) * 0.97);
    }
  });
  return lift;
}

function bodySection(x) {
  const top = sampleCurve(BODY_TOP, x);
  const bottom = Math.max(sampleCurve(BODY_BOTTOM, x), archLift(x));
  let hw = sampleCurve(BODY_HW, x);
  // Hông xe phồng nhẹ quanh vòm bánh (fender flare)
  [FRONT_WHEEL_X, REAR_WHEEL_X].forEach((wx) => {
    hw += 0.018 * Math.exp(-(((x - wx) / 0.5) ** 2));
  });
  const n = sampleCurve(BODY_N, x);
  return {
    top,
    bottom,
    hw,
    n,
    yc: (top + bottom) / 2,
    hh: Math.max(0.01, (top - bottom) / 2)
  };
}

function bodyRingPoint(x, t) {
  const sec = bodySection(x);
  const c = Math.cos(t);
  const s = Math.sin(t);
  const e = 2 / sec.n;
  let z = sec.hw * Math.sign(c) * Math.abs(c) ** e;
  const y = sec.yc + sec.hh * Math.sign(s) * Math.abs(s) ** e;
  // Vai xe thu hẹp phía trên, gầm xe vát vào phía dưới
  if (s > 0) z *= 1 - 0.07 * s ** 3;
  else z *= 1 - 0.06 * (-s) ** 4;
  return [y, z];
}

/** Trả về nửa bề rộng bề mặt thân xe tại tọa độ (x, y) — dùng để gắn chi tiết sát thân */
function bodyZAt(x, y) {
  const sec = bodySection(x);
  const u = Math.min(1, Math.abs(y - sec.yc) / sec.hh);
  const s = u ** (sec.n / 2);
  const c = Math.sqrt(Math.max(0, 1 - s * s));
  let z = sec.hw * c ** (2 / sec.n);
  if (y > sec.yc) z *= 1 - 0.07 * s ** 3;
  else z *= 1 - 0.06 * s ** 4;
  return z;
}

function cabinRingPoint(x, t) {
  const belt = sampleCurve(CABIN_BELT, x);
  const top = Math.max(belt + 0.006, sampleCurve(CABIN_TOP, x));
  const hwBottom = bodyZAt(x, belt) - 0.035;
  const n = 3.4;
  const e = 2 / n;
  const yb = belt - 0.04; // chìm xuống thân xe để không hở mép
  const yc = (yb + top) / 2;
  const hh = (top - yb) / 2;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const y = yc + hh * Math.sign(s) * Math.abs(s) ** e;
  const k = Math.max(0, Math.min(1, (y - yb) / (top - yb + 1e-6)));
  // Tumblehome: kính hông nghiêng vào trong khi lên cao
  const hw = hwBottom * (1 - 0.3 * k ** 1.6);
  const z = hw * Math.sign(c) * Math.abs(c) ** e;
  return [y, z];
}

/**
 * Dựng lưới loft từ danh sách mặt cắt dọc trục X.
 * Chiều quấn tam giác đảm bảo pháp tuyến hướng ra ngoài.
 */
function loftGeometry(xs, segs, ringFn, opts = {}) {
  const { tStart = 0, tEnd = Math.PI * 2, closed = true, capStart = false, capEnd = false, transform } = opts;
  const positions = [];
  const indices = [];
  const ringCount = closed ? segs : segs + 1;

  xs.forEach((x) => {
    for (let j = 0; j < ringCount; j += 1) {
      const t = tStart + ((tEnd - tStart) * j) / segs;
      let [y, z] = ringFn(x, t);
      if (transform) [y, z] = transform(y, z);
      positions.push(x, y, z);
    }
  });

  for (let i = 0; i < xs.length - 1; i += 1) {
    for (let j = 0; j < segs; j += 1) {
      const j1 = closed ? (j + 1) % segs : j + 1;
      const a = i * ringCount + j;
      const b = i * ringCount + j1;
      const c = (i + 1) * ringCount + j;
      const d = (i + 1) * ringCount + j1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Nắp đầu/đuôi dùng đỉnh riêng để mặt phẳng có pháp tuyến phẳng, không bị nhòe bóng
  const addCap = (ringIdx, facingStart) => {
    const base = positions.length / 3;
    let cy = 0;
    let cz = 0;
    const x = xs[ringIdx];
    for (let j = 0; j < segs; j += 1) {
      const src = (ringIdx * ringCount + j) * 3;
      positions.push(positions[src], positions[src + 1], positions[src + 2]);
      cy += positions[src + 1];
      cz += positions[src + 2];
    }
    const center = positions.length / 3;
    positions.push(x, cy / segs, cz / segs);
    for (let j = 0; j < segs; j += 1) {
      const a = base + j;
      const b = base + ((j + 1) % segs);
      if (facingStart) indices.push(center, a, b);
      else indices.push(center, b, a);
    }
  };
  if (closed && capStart) addCap(0, true);
  if (closed && capEnd) addCap(xs.length - 1, false);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function linspace(a, b, count) {
  return Array.from({ length: count }, (_, i) => a + ((b - a) * i) / (count - 1));
}

function boxMesh(size, material, position, rotation) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  return mesh;
}

/** Mâm đen thể thao 19 inch 5 chấu kép + đĩa phanh + cùm phanh đỏ (như ảnh XSE) */
function buildSportWheel(mats) {
  const g = new THREE.Group();
  const R = WHEEL_R;
  const rIn = 0.245;
  const w = 0.235;

  const profile = [
    [rIn, -w / 2],
    [R - 0.03, -w / 2],
    [R - 0.008, -w / 2 + 0.03],
    [R, -w / 2 + 0.07],
    [R, w / 2 - 0.07],
    [R - 0.008, w / 2 - 0.03],
    [R - 0.03, w / 2],
    [rIn, w / 2]
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(profile, 56), mats.tire);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, w * 0.9, 48, 1, true), mats.wheelInner);
  barrel.rotation.x = Math.PI / 2;
  g.add(barrel);

  const lip = new THREE.Mesh(new THREE.TorusGeometry(rIn - 0.008, 0.012, 10, 56), mats.wheel);
  lip.position.z = w / 2 - 0.02;
  g.add(lip);

  // Đĩa phanh & cùm phanh đỏ (nằm sau các chấu)
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.022, 40), mats.disc);
  disc.rotation.x = Math.PI / 2;
  disc.position.z = w / 2 - 0.11;
  g.add(disc);

  const caliperAngle = (135 * Math.PI) / 180;
  const caliper = boxMesh(
    [0.1, 0.17, 0.06],
    mats.caliper,
    [Math.cos(caliperAngle) * 0.165, Math.sin(caliperAngle) * 0.165, w / 2 - 0.085],
    [0, 0, caliperAngle]
  );
  g.add(caliper);

  // 5 cặp chấu kép
  const spokeLen = rIn - 0.06;
  for (let i = 0; i < 5; i += 1) {
    [-0.11, 0.11].forEach((off) => {
      const a = (i * 2 * Math.PI) / 5 + off;
      const spoke = boxMesh(
        [spokeLen, 0.032, 0.03],
        mats.wheel,
        [Math.cos(a) * (0.055 + spokeLen / 2), Math.sin(a) * (0.055 + spokeLen / 2), w / 2 - 0.045],
        [0, 0, a]
      );
      g.add(spoke);
    });
  }

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.05, 32), mats.wheel);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = w / 2 - 0.04;
  g.add(hub);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 24), mats.chrome);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = w / 2 - 0.012;
  g.add(cap);

  return g;
}

function toyotaEmblem(material, position, facingSign) {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.007, 8, 40), material);
  outer.scale.set(1, 0.68, 1);
  g.add(outer);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 32), material);
  inner.scale.set(0.55, 1, 1);
  g.add(inner);
  const bar = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.006, 8, 32), material);
  bar.scale.set(1, 0.32, 1);
  bar.position.y = 0.014;
  g.add(bar);
  g.rotation.y = facingSign * (Math.PI / 2);
  g.position.set(...position);
  return g;
}

/**
 * @param {object} params
 * @param {THREE.Material} params.paintMaterial  Vật liệu sơn thân (đổi màu real-time)
 * @param {THREE.Material} params.headlightMat   Vật liệu đèn pha LED (bật/tắt)
 * @param {THREE.Material} params.taillightMat   Vật liệu đèn hậu LED (bật/tắt)
 */
export function buildCamrySedan({ paintMaterial, headlightMat, taillightMat }) {
  const car = new THREE.Group();
  car.name = 'Toyota Camry XSE';

  const roofMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0c0e,
    metalness: 0.4,
    roughness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    side: THREE.DoubleSide
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a1018,
    metalness: 0.2,
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    side: THREE.DoubleSide
  });
  const blackTrim = new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.45, metalness: 0.25 });
  const grilleMat = new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: 0.6, metalness: 0.2 });
  const darkChrome = new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 0.25, metalness: 0.9 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe5e9ef, roughness: 0.12, metalness: 1 });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xff9a2e,
    emissive: 0xff8a1a,
    emissiveIntensity: 1.6,
    roughness: 0.2
  });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.5 });

  const wheelMats = {
    tire: new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.88, metalness: 0.05, side: THREE.DoubleSide }),
    wheel: new THREE.MeshPhysicalMaterial({ color: 0x0d0e10, metalness: 0.6, roughness: 0.28, clearcoat: 0.8 }),
    wheelInner: new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.6, side: THREE.DoubleSide }),
    disc: new THREE.MeshStandardMaterial({ color: 0x8a9099, roughness: 0.35, metalness: 0.85 }),
    caliper: new THREE.MeshStandardMaterial({ color: 0xc8151f, roughness: 0.35, metalness: 0.3 }),
    chrome
  };

  // 1. THÂN XE (loft 180 mặt cắt, 56 điểm/mặt cắt)
  const bodyGeom = loftGeometry(linspace(-HALF_L, HALF_L, 180), 56, bodyRingPoint, {
    capStart: true,
    capEnd: true
  });
  const body = new THREE.Mesh(bodyGeom, paintMaterial);
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // 2. KHOANG KÍNH (kính tối màu liền khối)
  const cabin = new THREE.Mesh(
    loftGeometry(linspace(CABIN_X_START, CABIN_X_END, 80), 48, cabinRingPoint),
    glassMat
  );
  cabin.castShadow = true;
  car.add(cabin);

  // 3. NÓC ĐEN (two-tone kiểu XSE) phủ phần mái
  const roofSpan = 0.72;
  const roof = new THREE.Mesh(
    loftGeometry(linspace(-0.95, 0.14, 36), 24, cabinRingPoint, {
      tStart: Math.PI / 2 - roofSpan,
      tEnd: Math.PI / 2 + roofSpan,
      closed: false,
      transform: (y, z) => [y + 0.006, z * 1.012]
    }),
    roofMat
  );
  car.add(roof);

  // 4. TRỤ B & TRỤ C màu đen chia ô cửa kính
  const pillarStrip = (x0, x1, side) => {
    const tA = side > 0 ? -0.65 : Math.PI - (Math.PI / 2 - roofSpan) - 0.02;
    const tB = side > 0 ? Math.PI / 2 - roofSpan + 0.02 : Math.PI + 0.65;
    return new THREE.Mesh(
      loftGeometry(linspace(x0, x1, 4), 14, cabinRingPoint, {
        tStart: tA,
        tEnd: tB,
        closed: false,
        transform: (y, z) => [y, z * 1.01]
      }),
      roofMat
    );
  };
  [1, -1].forEach((side) => {
    car.add(pillarStrip(-0.36, -0.27, side)); // Trụ B
    car.add(pillarStrip(-1.24, -1.04, side)); // Trụ C
  });

  // 5. MẶT TRƯỚC: lưới tản nhiệt hình thang lớn + khe gió trên + logo
  const grilleShape = new THREE.Shape();
  grilleShape.moveTo(-0.54, 0.3);
  grilleShape.lineTo(0.54, 0.3);
  grilleShape.lineTo(0.44, 0.53);
  grilleShape.lineTo(-0.44, 0.53);
  grilleShape.closePath();
  const grille = new THREE.Mesh(
    new THREE.ExtrudeGeometry(grilleShape, { depth: 0.04, bevelEnabled: false }),
    grilleMat
  );
  grille.rotation.y = Math.PI / 2;
  grille.position.x = HALF_L - 0.03;
  car.add(grille);

  [0.35, 0.395, 0.44, 0.485].forEach((y) => {
    const t = (y - 0.3) / 0.23;
    const halfW = 0.54 + (0.44 - 0.54) * t - 0.03;
    car.add(boxMesh([0.012, 0.012, halfW * 2], darkChrome, [HALF_L + 0.013, y, 0]));
  });

  car.add(boxMesh([0.03, 0.036, 0.6], grilleMat, [HALF_L - 0.005, 0.585, 0]));
  car.add(toyotaEmblem(chrome, [HALF_L + 0.018, 0.585, 0], 1));
  car.add(boxMesh([0.012, 0.11, 0.3], plateMat, [HALF_L + 0.024, 0.4, 0]));

  // Môi cản trước & hốc gió chữ L hai góc
  car.add(boxMesh([0.1, 0.03, 1.2], blackTrim, [HALF_L - 0.03, 0.255, 0]));
  [1, -1].forEach((side) => {
    car.add(boxMesh([0.06, 0.17, 0.035], grilleMat, [HALF_L - 0.01, 0.41, side * 0.6]));
    car.add(boxMesh([0.06, 0.035, 0.15], grilleMat, [HALF_L - 0.01, 0.335, side * 0.535]));
    car.add(boxMesh([0.012, 0.15, 0.008], chrome, [HALF_L + 0.022, 0.415, side * 0.62]));
  });

  // 6. ĐÈN PHA LED vuốt dài về sau + dải DRL hổ phách
  [1, -1].forEach((side) => {
    const lamp = new THREE.Group();
    lamp.add(boxMesh([0.44, 0.075, 0.07], roofMat, [0, 0, 0]));
    lamp.add(boxMesh([0.4, 0.024, 0.074], headlightMat, [0.01, 0.014, 0]));
    lamp.add(boxMesh([0.3, 0.012, 0.074], amberMat, [-0.04, -0.022, 0]));
    lamp.position.set(2.22, 0.635, side * (bodyZAt(2.22, 0.635) - 0.035));
    lamp.rotation.y = side * 0.42;
    car.add(lamp);
  });

  // 7. GƯƠNG CHIẾU HẬU ĐEN, TAY NẮM CỬA, ỐP SƯỜN
  [1, -1].forEach((side) => {
    const mz = bodyZAt(0.66, 0.95);
    car.add(boxMesh([0.08, 0.04, 0.08], roofMat, [0.66, 0.97, side * (mz + 0.02)]));
    car.add(boxMesh([0.2, 0.11, 0.16], roofMat, [0.64, 1.0, side * (mz + 0.1)], [0, side * 0.12, 0]));
    car.add(boxMesh([0.02, 0.012, 0.12], amberMat, [0.745, 0.985, side * (mz + 0.1)]));

    [0.3, -0.62].forEach((hx) => {
      car.add(boxMesh([0.15, 0.024, 0.02], chrome, [hx, 0.86, side * (bodyZAt(hx, 0.86) + 0.006)]));
    });

    car.add(boxMesh([2.0, 0.055, 0.03], blackTrim, [0.05, 0.21, side * (bodyZAt(0.05, 0.21) + 0.008)]));
  });

  // 8. ĐUÔI XE: đèn hậu LED, nẹp chrome, cánh gió, khuếch tán gió, 4 ống xả
  [1, -1].forEach((side) => {
    car.add(boxMesh([0.06, 0.075, 0.3], taillightMat, [-HALF_L + 0.012, 0.74, side * 0.4]));
    const sx = -2.3;
    car.add(boxMesh([0.3, 0.07, 0.03], taillightMat, [sx, 0.8, side * (bodyZAt(sx, 0.8) + 0.004)]));
  });
  car.add(boxMesh([0.02, 0.014, 0.48], chrome, [-HALF_L - 0.004, 0.745, 0]));
  car.add(toyotaEmblem(chrome, [-HALF_L - 0.012, 0.66, 0], -1));
  car.add(boxMesh([0.02, 0.15, 0.3], plateMat, [-HALF_L - 0.004, 0.53, 0]));
  car.add(boxMesh([0.1, 0.018, 1.3], roofMat, [-2.37, 0.955, 0], [0, 0, -0.12]));
  car.add(boxMesh([0.14, 0.09, 1.3], blackTrim, [-HALF_L + 0.05, 0.33, 0]));
  [-0.53, -0.42, 0.42, 0.53].forEach((z) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.12, 24), chrome);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(-HALF_L + 0.01, 0.3, z);
    car.add(pipe);
  });

  // 9. BỐN BÁNH XE
  [
    [FRONT_WHEEL_X, 1],
    [FRONT_WHEEL_X, -1],
    [REAR_WHEEL_X, 1],
    [REAR_WHEEL_X, -1]
  ].forEach(([wx, side]) => {
    const wheel = buildSportWheel(wheelMats);
    wheel.position.set(wx, WHEEL_R, side * TRACK_Z);
    if (side < 0) wheel.rotation.y = Math.PI;
    car.add(wheel);
  });

  return car;
}

export const CAMRY_DIMENSIONS = { LENGTH, HALF_L, FRONT_WHEEL_X, REAR_WHEEL_X, WHEEL_R, TRACK_Z };
