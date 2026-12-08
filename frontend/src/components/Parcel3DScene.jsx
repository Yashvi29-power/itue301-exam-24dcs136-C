import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Interactive Three.js 3D WebGL Parcel & Orbital Telemetry Scene.
 * Responds dynamically to serviceType ('standard' | 'express'), weightKg, and pointer drag.
 */
export default function Parcel3DScene({
  mode = 'hero',
  serviceType = 'standard',
  weightKg = 2,
  height = 280,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({ serviceType, weightKg, mode });

  useEffect(() => {
    stateRef.current = { serviceType, weightKg, mode };
  }, [serviceType, weightKg, mode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 360;
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 5.1);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfef3c7, 1.8);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x22d3ee, 2.2, 16);
    rimLight.position.set(-3.5, 2.2, 2.5);
    scene.add(rimLight);

    const group = new THREE.Group();
    scene.add(group);

    // Main 3D Parcel Crate
    const boxGeom = new THREE.BoxGeometry(1.55, 1.2, 1.55);
    const boxMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.32,
      metalness: 0.45,
    });
    const crate = new THREE.Mesh(boxGeom, boxMat);
    group.add(crate);

    // Glowing Wireframe Edges
    const edgesGeom = new THREE.EdgesGeometry(boxGeom);
    const edgesMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
    });
    const crateEdges = new THREE.LineSegments(edgesGeom, edgesMat);
    crate.add(crateEdges);

    // Packing Tape Band (top & side)
    const tapeGeom = new THREE.BoxGeometry(1.59, 1.23, 0.28);
    const tapeMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.6,
    });
    const tape = new THREE.Mesh(tapeGeom, tapeMat);
    group.add(tape);

    // Shipping Label Plate on Front
    const labelGeom = new THREE.BoxGeometry(0.62, 0.4, 0.04);
    const labelMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.18,
      roughness: 0.4,
    });
    const label = new THREE.Mesh(labelGeom, labelMat);
    label.position.set(0.32, 0.14, 0.78);
    group.add(label);

    // Dual Orbital Telemetry Rings
    const ring1Geom = new THREE.TorusGeometry(1.95, 0.025, 16, 80);
    const ring1Mat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.5,
    });
    const ring1 = new THREE.Mesh(ring1Geom, ring1Mat);
    ring1.rotation.x = Math.PI / 2.6;
    ring1.rotation.y = 0.35;
    scene.add(ring1);

    const ring2Geom = new THREE.TorusGeometry(2.25, 0.018, 12, 80);
    const ring2Mat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.6,
    });
    const ring2 = new THREE.Mesh(ring2Geom, ring2Mat);
    ring2.rotation.x = -Math.PI / 3;
    ring2.rotation.z = 0.5;
    scene.add(ring2);

    // Floating Satellite Nodes
    const nodeGeom = new THREE.SphereGeometry(0.08, 16, 16);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.9,
    });
    const sat1 = new THREE.Mesh(nodeGeom, nodeMat);
    sat1.position.set(1.95, 0, 0);
    ring1.add(sat1);

    const sat2 = new THREE.Mesh(nodeGeom, ring1Mat);
    sat2.position.set(-2.25, 0, 0);
    ring2.add(sat2);

    // Background Particle Field
    const particleCount = 75;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
    }
    const particleGeom = new THREE.BufferGeometry();
    particleGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x94a3b8,
      size: 0.045,
      transparent: true,
      opacity: 0.7,
    });
    const particles = new THREE.Points(particleGeom, particleMat);
    scene.add(particles);

    // Pointer Drag Orbit Interaction
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let targetRotY = 0.45;
    let targetRotX = 0.15;

    const onPointerDown = (e) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerMove = (e) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      targetRotY += dx * 0.012;
      targetRotX = Math.max(-0.8, Math.min(0.8, targetRotX + dy * 0.01));
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const { serviceType: st, weightKg: wt, mode: m } = stateRef.current;
      const isExpress = st === 'express' || m === 'agent';

      // Dynamic color theme based on serviceType / agent mode
      const accentHex = isExpress ? 0x22d3ee : 0xf59e0b;
      const emissiveHex = isExpress ? 0x0891b2 : 0xb45309;
      edgesMat.color.setHex(accentHex);
      tapeMat.color.setHex(accentHex);
      tapeMat.emissive.setHex(emissiveHex);
      ring1Mat.color.setHex(isExpress ? 0xa78bfa : 0xf59e0b);
      ring1Mat.emissive.setHex(isExpress ? 0x7c3aed : 0xf59e0b);

      // Dynamic crate scale based on weightKg (0.1 to 30)
      const clampedW = Math.max(0.1, Math.min(30, Number(wt) || 2));
      const targetScale = m === 'preview' ? 0.72 + (clampedW / 30) * 0.52 : 1.0;
      group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.08);

      if (!isDragging) {
        targetRotY += isExpress ? 0.014 : 0.007;
      }
      group.rotation.y += (targetRotY - group.rotation.y) * 0.1;
      group.rotation.x += (targetRotX - group.rotation.x) * 0.1;
      group.position.y = Math.sin(t * (isExpress ? 2.6 : 1.6)) * 0.12;

      ring1.rotation.z += isExpress ? 0.018 : 0.006;
      ring2.rotation.z -= isExpress ? 0.015 : 0.005;
      particles.rotation.y = t * 0.04;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
    };
  }, [height]);

  return (
    <div className="parcel-3d-wrapper">
      <div ref={mountRef} className="parcel-3d-canvas" style={{ height: `${height}px` }} />
      <div className="parcel-3d-hint">
        <span className="pulse-dot" />
        <span>Interactive 3D Telemetry · Drag to orbit</span>
      </div>
    </div>
  );
}
