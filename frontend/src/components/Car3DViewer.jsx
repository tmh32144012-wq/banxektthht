import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Lightbulb, Pause, Play, RotateCcw, Sun, ZoomIn, ZoomOut } from 'lucide-react';
import { buildCamrySedan } from './models/buildCamrySedan';

/**
 * Cấu hình tỷ lệ khung thân 3D theo từng phân khúc xe thực tế
 */
function getSegmentProfile(segment = 'SUV', fuel = 'Xăng') {
  const seg = String(segment || 'SUV');
  const isEV = String(fuel || '').toLowerCase() === 'điện' || seg === 'Xe điện';

  if (seg === 'Sedan') {
    return {
      length: 4.85, width: 1.86, groundClear: 0.24, beltHeight: 0.78, roofHeight: 1.36,
      hoodEnd: 0.92, cabinStart: 0.72, cabinEnd: -1.18, rearSlope: -1.95,
      wheelRadius: 0.34, wheelBaseHalf: 1.44, isPickup: false, isEV
    };
  }
  if (seg === 'MPV') {
    return {
      length: 4.65, width: 1.82, groundClear: 0.30, beltHeight: 0.88, roofHeight: 1.66,
      hoodEnd: 1.15, cabinStart: 0.96, cabinEnd: -1.95, rearSlope: -2.18,
      wheelRadius: 0.35, wheelBaseHalf: 1.42, isPickup: false, isEV
    };
  }
  if (seg === 'Bán tải') {
    return {
      length: 5.20, width: 1.92, groundClear: 0.42, beltHeight: 0.98, roofHeight: 1.74,
      hoodEnd: 1.05, cabinStart: 0.86, cabinEnd: -0.42, rearSlope: -2.42,
      wheelRadius: 0.42, wheelBaseHalf: 1.58, isPickup: true, isEV
    };
  }
  // SUV / Xe điện (EV SUV)
  return {
    length: 4.78, width: 1.92, groundClear: 0.32, beltHeight: 0.90, roofHeight: 1.60,
    hoodEnd: 0.98, cabinStart: 0.76, cabinEnd: -1.52, rearSlope: -2.15,
    wheelRadius: 0.38, wheelBaseHalf: 1.46, isPickup: false, isEV
  };
}

function buildExtrudedCarMesh(profile, bodyMaterial) {
  const halfL = profile.length / 2;
  const shape = new THREE.Shape();

  // Biên dạng hông xe (trục X = chiều dài từ đuôi -halfL đến mũi +halfL, trục Y = độ cao)
  shape.moveTo(-halfL + 0.14, profile.groundClear);
  shape.lineTo(halfL - 0.16, profile.groundClear);
  // Cản trước & mũi xe vát khí động học
  shape.quadraticCurveTo(halfL + 0.04, profile.groundClear + 0.12, halfL, profile.beltHeight - 0.14);
  shape.quadraticCurveTo(halfL - 0.06, profile.beltHeight, profile.hoodEnd, profile.beltHeight + 0.05);

  if (profile.isPickup) {
    // Nắp capo -> Kính lái -> Mui cabin đôi -> Thùng bán tải
    shape.lineTo(profile.cabinStart - 0.42, profile.roofHeight);
    shape.lineTo(profile.cabinEnd, profile.roofHeight);
    shape.lineTo(profile.cabinEnd - 0.08, profile.beltHeight + 0.04);
    shape.lineTo(-halfL + 0.04, profile.beltHeight + 0.04);
    shape.lineTo(-halfL, profile.groundClear + 0.18);
  } else {
    // Nắp capo -> Kính lái vát -> Nóc xe -> Đuôi xe
    shape.lineTo(profile.cabinStart - 0.56, profile.roofHeight);
    shape.lineTo(profile.cabinEnd, profile.roofHeight - 0.03);
    shape.lineTo(profile.rearSlope, profile.beltHeight + 0.05);
    shape.lineTo(-halfL + 0.02, profile.beltHeight - 0.04);
    shape.quadraticCurveTo(-halfL - 0.03, profile.groundClear + 0.25, -halfL + 0.14, profile.groundClear);
  }

  const extrudeSettings = {
    depth: profile.width - 0.20,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.09,
    bevelThickness: 0.10
  };

  const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  // Căn giữa theo trục Z (chiều ngang xe)
  geom.translate(0, 0, -(profile.width - 0.20) / 2);
  geom.computeVertexNormals();

  const mesh = new THREE.Mesh(geom, bodyMaterial);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildWheel(radius) {
  const wheelGroup = new THREE.Group();

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.82, metalness: 0.08 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4dae2, roughness: 0.22, metalness: 0.88 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x0f1b29, roughness: 0.35, metalness: 0.7 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xd9232d, roughness: 0.35, metalness: 0.4 });

  // Lốp cao su
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.28, 32), tireMat);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  wheelGroup.add(tire);

  // Vành mâm hợp kim
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, 0.295, 24), rimMat);
  rim.rotation.x = Math.PI / 2;
  wheelGroup.add(rim);

  // 5 chấu thể thao kép
  for (let i = 0; i < 5; i += 1) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.24, 0.045, 0.305), hubMat);
    spoke.rotation.z = (i * Math.PI) / 5;
    wheelGroup.add(spoke);
  }

  // Tâm chụp mâm
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, 0.315, 16), rimMat);
  cap.rotation.x = Math.PI / 2;
  wheelGroup.add(cap);

  // Cùm phanh đỏ thể thao
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.36, radius * 0.24, 0.16), caliperMat);
  caliper.position.set(radius * 0.32, radius * 0.16, 0);
  wheelGroup.add(caliper);

  return wheelGroup;
}

const CAMERA_PRESETS = [
  { id: 'threeQuarter', label: 'Góc 3/4', pos: [4.7, 2.0, 4.4] },
  { id: 'front', label: 'Mặt trước', pos: [5.6, 1.35, 0.01] },
  { id: 'side', label: 'Ngang thân', pos: [0.01, 1.45, 5.7] },
  { id: 'rear', label: 'Đuôi xe', pos: [-5.4, 1.45, 0.01] },
  { id: 'top', label: 'Toàn cảnh', pos: [2.4, 5.2, 3.2] }
];

export default function Car3DViewer({
  paintHex = '#0F1B29',
  paintName = 'Xanh Navy',
  segment = 'SUV',
  fuel = 'Xăng',
  carName = 'MUCARDI 3D',
  height = 460
}) {
  const mountRef = useRef(null);
  const paintMatRef = useRef(null);
  const headlightMatRef = useRef(null);
  const taillightMatRef = useRef(null);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const sceneRef = useRef(null);
  const autoRotateRef = useRef(true);
  const targetCamPosRef = useRef(null);

  const [autoRotate, setAutoRotate] = useState(true);
  const [lightsOn, setLightsOn] = useState(true);
  const [brightStage, setBrightStage] = useState(false);
  const [azimuthDeg, setAzimuthDeg] = useState(42);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) controlsRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  // Đổi màu sơn metallic real-time không cần dựng lại scene
  useEffect(() => {
    if (paintMatRef.current && paintHex) {
      paintMatRef.current.color.set(paintHex);
    }
  }, [paintHex]);

  // Bật / tắt đèn pha & hậu LED
  useEffect(() => {
    if (headlightMatRef.current) {
      headlightMatRef.current.emissiveIntensity = lightsOn ? 2.4 : 0.08;
    }
    if (taillightMatRef.current) {
      taillightMatRef.current.emissiveIntensity = lightsOn ? 2.1 : 0.15;
    }
  }, [lightsOn]);

  // Chuyển nền Studio Đêm (#0F1B29) / Showroom Sáng (#E8EDF3)
  useEffect(() => {
    if (sceneRef.current) {
      const bgHex = brightStage ? 0xe8edf3 : 0x0f1b29;
      sceneRef.current.background = new THREE.Color(bgHex);
      sceneRef.current.fog = new THREE.Fog(bgHex, 10, 26);
    }
  }, [brightStage]);

  // Dựng Scene Three.js mỗi khi đổi phân khúc xe hoặc động cơ
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const w = container.clientWidth || 800;
    const h = container.clientHeight || height;

    const scene = new THREE.Scene();
    const initialBg = brightStage ? 0xe8edf3 : 0x0f1b29;
    scene.background = new THREE.Color(initialBg);
    scene.fog = new THREE.Fog(initialBg, 10, 26);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60);
    camera.position.set(4.7, 2.0, 4.4);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Môi trường phản xạ Studio (RoomEnvironment) giúp sơn kim loại & kính nổi khối thật
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0.72, 0);
    controls.minDistance = 3.2;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minPolarAngle = 0.22;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.1;
    controlsRef.current = controls;

    // Ánh sáng Showroom 3 điểm
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.25);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(6, 9, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xcbd5e1, 1.35);
    rimLight.position.set(-7, 5, -5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.75);
    fillLight.position.set(0, 4, -8);
    scene.add(fillLight);

    // Bàn xoay Showroom (Turntable)
    const stageGroup = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(3.35, 3.55, 0.14, 64),
      new THREE.MeshStandardMaterial({ color: 0x1c2530, roughness: 0.42, metalness: 0.45 })
    );
    deck.position.y = -0.07;
    deck.receiveShadow = true;
    stageGroup.add(deck);

    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.36, 0.025, 12, 72),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.85 })
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.005;
    stageGroup.add(rimRing);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(18, 48),
      new THREE.MeshStandardMaterial({ color: 0x111924, roughness: 0.85, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.145;
    floor.receiveShadow = true;
    stageGroup.add(floor);
    scene.add(stageGroup);

    // Dựng mô hình xe 3D theo phân khúc
    const profile = getSegmentProfile(segment, fuel);
    const halfL = profile.length / 2;
    const halfW = profile.width / 2;

    const carGroup = new THREE.Group();

    const bodyMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(paintHex || '#0F1B29'),
      metalness: 0.62,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08
    });
    paintMatRef.current = bodyMaterial;

    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x0b121c,
      metalness: 0.15,
      roughness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88
    });

    const trimMaterial = new THREE.MeshStandardMaterial({
      color: 0x181c22,
      roughness: 0.55,
      metalness: 0.35
    });

    const chromeMaterial = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.92
    });

    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xeef6ff,
      emissiveIntensity: lightsOn ? 2.4 : 0.08,
      roughness: 0.1
    });
    headlightMatRef.current = headlightMat;

    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xd9232d,
      emissive: 0xd9232d,
      emissiveIntensity: lightsOn ? 2.1 : 0.15,
      roughness: 0.15
    });
    taillightMatRef.current = taillightMat;

    const useDetailedCamry =
      String(segment || '').toLowerCase() === 'sedan' ||
      String(carName || '').toLowerCase().includes('camry');

    if (useDetailedCamry) {
      // Dùng mô hình 3D chi tiết Camry XSE (125 lưới loft siêu elip, mâm đen 5 chấu kép, cùm phanh đỏ)
      carGroup.add(
        buildCamrySedan({
          paintMaterial: bodyMaterial,
          headlightMat,
          taillightMat
        })
      );
    } else {
      // 1. Thân vỏ chính đúc khối khí động học cho SUV / MPV / Bán tải / EV
      carGroup.add(buildExtrudedCarMesh(profile, bodyMaterial));

      // 2. Khoang kính (Greenhouse) & kính lái/kính hậu
      const cabinLen = (profile.cabinStart - 0.18) - (profile.cabinEnd + 0.06);
      const cabinH = profile.roofHeight - profile.beltHeight - 0.04;
      const cabinCenterX = ((profile.cabinStart - 0.18) + (profile.cabinEnd + 0.06)) / 2;
      const greenhouse = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(1.2, cabinLen), Math.max(0.35, cabinH), profile.width - 0.12),
        glassMaterial
      );
      greenhouse.position.set(cabinCenterX, profile.beltHeight + cabinH / 2 + 0.01, 0);
      carGroup.add(greenhouse);

      const windshield = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, cabinH * 1.25, profile.width - 0.24),
        glassMaterial
      );
      windshield.position.set(profile.cabinStart - 0.25, profile.beltHeight + cabinH * 0.52, 0);
      windshield.rotation.z = 0.62;
      carGroup.add(windshield);

      const grille = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, profile.isEV ? 0.16 : 0.26, profile.width * 0.56),
        profile.isEV ? chromeMaterial : trimMaterial
      );
      grille.position.set(halfL + 0.02, profile.groundClear + 0.26, 0);
      carGroup.add(grille);

      [-1, 1].forEach((side) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.11, 0.38), headlightMat);
        hl.position.set(halfL + 0.01, profile.beltHeight - 0.18, side * (halfW - 0.32));
        carGroup.add(hl);

        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.22), bodyMaterial);
        mirror.position.set(profile.cabinStart - 0.34, profile.beltHeight + 0.12, side * (halfW + 0.08));
        carGroup.add(mirror);

        const skirt = new THREE.Mesh(new THREE.BoxGeometry(profile.wheelBaseHalf * 1.45, 0.08, 0.06), trimMaterial);
        skirt.position.set(0, profile.groundClear + 0.04, side * (halfW - 0.02));
        carGroup.add(skirt);

        const handleF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.04), chromeMaterial);
        handleF.position.set(0.15, profile.beltHeight - 0.08, side * (halfW + 0.01));
        carGroup.add(handleF);
      });

      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, profile.width - 0.28), taillightMat);
      tailBar.position.set(-halfL - 0.01, profile.beltHeight - 0.12, 0);
      carGroup.add(tailBar);

      const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.42), chromeMaterial);
      frontPlate.position.set(halfL + 0.05, profile.groundClear + 0.12, 0);
      carGroup.add(frontPlate);

      const wheelOffsets = [
        [profile.wheelBaseHalf, profile.wheelRadius, halfW - 0.06],
        [profile.wheelBaseHalf, profile.wheelRadius, -(halfW - 0.06)],
        [-profile.wheelBaseHalf, profile.wheelRadius, halfW - 0.06],
        [-profile.wheelBaseHalf, profile.wheelRadius, -(halfW - 0.06)]
      ];
      wheelOffsets.forEach(([x, y, z]) => {
        const wheel = buildWheel(profile.wheelRadius);
        wheel.position.set(x, y, z);
        carGroup.add(wheel);
      });
    }

    scene.add(carGroup);

    // Animation loop + cập nhật góc xoay 0–359°
    let rafId = 0;
    let lastDeg = -1;
    const animate = () => {
      rafId = requestAnimationFrame(animate);

      if (targetCamPosRef.current) {
        camera.position.lerp(targetCamPosRef.current, 0.1);
        if (camera.position.distanceTo(targetCamPosRef.current) < 0.04) {
          targetCamPosRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      const deg = Math.round(((Math.atan2(camera.position.z, camera.position.x) * 180) / Math.PI + 360) % 360);
      if (deg !== lastDeg) {
        lastDeg = deg;
        setAzimuthDeg(deg);
      }
    };
    animate();

    // Responsive resize
    const resizeObs = new ResizeObserver(() => {
      if (!container) return;
      const nw = container.clientWidth || 800;
      const nh = container.clientHeight || height;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObs.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      controls.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [segment, fuel, carName, height]);

  const moveCameraTo = (pos) => {
    setAutoRotate(false);
    targetCamPosRef.current = new THREE.Vector3(...pos);
  };

  const zoomCamera = (factor) => {
    if (!cameraRef.current || !controlsRef.current) return;
    const offset = cameraRef.current.position.clone().sub(controlsRef.current.target);
    const nextLen = Math.min(10.2, Math.max(3.3, offset.length() * factor));
    offset.setLength(nextLen);
    cameraRef.current.position.copy(controlsRef.current.target).add(offset);
  };

  return (
    <div>
      {/* Thanh điều khiển góc nhìn 3D */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div className="tabs-row">
          {CAMERA_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="tab-btn"
              style={{ height: 34, padding: '0 12px', fontSize: 12.5 }}
              onClick={() => moveCameraTo(p.pos)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => setAutoRotate((v) => !v)}
            title="Bật/tắt tự xoay 360°"
          >
            {autoRotate ? <Pause size={14} /> : <Play size={14} />}
            <span>{autoRotate ? 'Dừng xoay' : 'Tự xoay'}</span>
          </button>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => setLightsOn((v) => !v)}
            title="Bật/tắt cụm đèn LED"
          >
            <Lightbulb size={14} />
            <span>{lightsOn ? 'Đèn: Bật' : 'Đèn: Tắt'}</span>
          </button>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => setBrightStage((v) => !v)}
            title="Đổi ánh sáng Studio / Showroom"
          >
            <Sun size={14} />
            <span>{brightStage ? 'Showroom sáng' : 'Studio tối'}</span>
          </button>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => zoomCamera(0.84)} aria-label="Phóng to">
            <ZoomIn size={14} />
          </button>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => zoomCamera(1.18)} aria-label="Thu nhỏ">
            <ZoomOut size={14} />
          </button>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            onClick={() => {
              moveCameraTo([4.7, 2.0, 4.4]);
              setAutoRotate(true);
            }}
            aria-label="Đặt lại góc nhìn"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Khung WebGL 3D */}
      <div style={{ position: 'relative', border: '1px solid var(--border-strong)', overflow: 'hidden', background: '#0F1B29' }}>
        <div ref={mountRef} style={{ width: '100%', height, cursor: 'grab' }} />
        <div
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            bottom: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
            background: 'rgba(15, 27, 41, 0.88)',
            border: '1px solid rgba(255,255,255,0.18)',
            padding: '8px 14px',
            color: '#E2E8F0',
            fontSize: 12.5,
            pointerEvents: 'none'
          }}
        >
          <span>
            <strong>{carName}</strong> · Phân khúc {segment} · Sơn <strong>{paintName}</strong> ({paintHex})
          </span>
          <span className="tabular">
            WebGL 3D · Góc ngang: <strong>{azimuthDeg}°</strong> · Kéo chuột xoay 360°, cuộn để Zoom
          </span>
        </div>
      </div>
    </div>
  );
}
