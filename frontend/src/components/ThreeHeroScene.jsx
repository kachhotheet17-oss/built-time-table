import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useTheme } from '../context/ThemeContext';

/**
 * Interactive Three.js 3D Chrono-Core sculpture.
 * Adapts lighting and materials to the active Light/Dark theme
 * and respects prefers-reduced-motion.
 */
export default function ThreeHeroScene() {
  const containerRef = useRef(null);
  const { resolvedTheme } = useTheme();
  const themeRef = useRef(resolvedTheme);
  const sceneObjectsRef = useRef(null);

  useEffect(() => {
    themeRef.current = resolvedTheme;
    const objs = sceneObjectsRef.current;
    if (!objs) return;
    const isDark = resolvedTheme === 'dark';
    objs.coreMat.color.setHex(isDark ? 0x818cf8 : 0x4f46e5);
    objs.coreMat.emissive.setHex(isDark ? 0x312e81 : 0x1e1b4b);
    objs.ringMat1.color.setHex(isDark ? 0x38bdf8 : 0x0ea5e9);
    objs.ringMat2.color.setHex(isDark ? 0xa78bfa : 0x6366f1);
    objs.wireMat.color.setHex(isDark ? 0xc7d2fe : 0x312e81);
  }, [resolvedTheme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 360;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 6.4);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x38bdf8, 2.2, 16);
    rimLight.position.set(-4, -3, 3);
    scene.add(rimLight);

    const isDark = themeRef.current === 'dark';

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Central faceted time crystal (icosahedron)
    const coreGeo = new THREE.IcosahedronGeometry(1.18, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x818cf8 : 0x4f46e5,
      emissive: isDark ? 0x312e81 : 0x1e1b4b,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.55,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    // Outer wireframe cage
    const wireGeo = new THREE.IcosahedronGeometry(1.42, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0xc7d2fe : 0x312e81,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    rootGroup.add(wireMesh);

    // Orbital Rings representing weekly cycles
    const ringGeo1 = new THREE.TorusGeometry(2.05, 0.045, 16, 90);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: isDark ? 0x38bdf8 : 0x0ea5e9,
      roughness: 0.25,
      metalness: 0.7,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI / 3;
    ring1.rotation.y = Math.PI / 6;
    rootGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.42, 0.032, 16, 90);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: isDark ? 0xa78bfa : 0x6366f1,
      roughness: 0.3,
      metalness: 0.65,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = -Math.PI / 3.5;
    ring2.rotation.z = Math.PI / 5;
    rootGroup.add(ring2);

    // 7 Orbiting Day Cubes (Mon..Sun; Saturday highlighted in emerald/sky)
    const dayNodes = [];
    const cubeGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    for (let i = 0; i < 7; i += 1) {
      const isSat = i === 5;
      const mat = new THREE.MeshStandardMaterial({
        color: isSat ? 0x22c55e : (i % 2 === 0 ? 0x38bdf8 : 0x818cf8),
        roughness: 0.25,
        metalness: 0.6,
      });
      const node = new THREE.Mesh(cubeGeo, mat);
      const angle = (i / 7) * Math.PI * 2;
      node.userData = { angle, radius: isSat ? 2.42 : 2.05, speed: 0.55 };
      node.position.set(Math.cos(angle) * node.userData.radius, Math.sin(angle) * 0.65, Math.sin(angle) * node.userData.radius);
      rootGroup.add(node);
      dayNodes.push(node);
    }

    sceneObjectsRef.current = { coreMat, ringMat1, ringMat2, wireMat };

    let targetRotX = 0;
    let targetRotY = 0;
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = nx * 0.45;
      targetRotX = ny * 0.35;
    };
    container.addEventListener('pointermove', onPointerMove);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let frameId = 0;

    const renderFrame = () => {
      const t = clock.getElapsedTime();
      if (!reducedMotion) {
        coreMesh.rotation.y = t * 0.45;
        coreMesh.rotation.x = Math.sin(t * 0.4) * 0.25;
        wireMesh.rotation.y = -t * 0.22;
        ring1.rotation.z = t * 0.3;
        ring2.rotation.z = -t * 0.22;

        dayNodes.forEach((node) => {
          const a = node.userData.angle + t * node.userData.speed;
          node.position.x = Math.cos(a) * node.userData.radius;
          node.position.z = Math.sin(a) * node.userData.radius;
          node.position.y = Math.sin(a * 2 + t) * 0.48;
          node.rotation.x += 0.015;
          node.rotation.y += 0.02;
        });

        rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.06;
        rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.06;
      }

      renderer.render(scene, camera);
      if (!reducedMotion) {
        frameId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(frameId);
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      cubeGeo.dispose();
      sceneObjectsRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-label="Interactive 3D ChronoFlow schedule sculpture"
      style={{
        inlineSize: '100%',
        blockSize: '340px',
        cursor: 'grab',
        touchAction: 'pan-y',
      }}
    />
  );
}
