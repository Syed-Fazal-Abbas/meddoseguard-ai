"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type OrganPinId = "heart" | "stomach" | "liver" | "kidney";

interface BodyDashboard3DProps {
  modelUrl?: string;
  selectedOrgan?: OrganPinId | null;
  onSelectOrgan?: (organ: OrganPinId) => void;
}

export default function BodyDashboard3D({
  modelUrl = "/models/body.glb",
  selectedOrgan = null,
  onSelectOrgan,
}: BodyDashboard3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const getSize = () => {
      const w = Math.max(container.clientWidth || 300, 220);
      const h = Math.max(container.clientHeight || 340, 240);
      return { w, h };
    };

    const { w: initialW, h: initialH } = getSize();

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, initialW / initialH, 0.1, 100);
    camera.position.set(0, 0.15, 4.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(initialW, initialH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(2.5, 4, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rimLight.position.set(-3, 2, -2);
    scene.add(rimLight);

    // Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0, 0);
    controls.update();

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Fallback model while loading or if GLB is missing
    const fallbackGroup = new THREE.Group();
    const fallbackMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.45,
      metalness: 0.08,
      transparent: true,
      opacity: 0.72,
    });
    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.42, 1.05, 12, 24),
      fallbackMat
    );
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 24), fallbackMat);
    head.position.set(0, 1.05, 0);
    fallbackGroup.add(torso, head);
    rootGroup.add(fallbackGroup);

    // Load GLB model and auto-center/auto-scale
    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        rootGroup.remove(fallbackGroup);

        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const targetSize = 2.75;
        const scale = targetSize / maxDim;

        model.scale.setScalar(scale);
        model.position.set(
          -center.x * scale,
          -center.y * scale,
          -center.z * scale
        );

        rootGroup.add(model);
      },
      undefined,
      () => {
        // Fallback remains visible if GLB cannot be loaded
      }
    );

    const handleResize = () => {
      if (!container) return;
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener("resize", handleResize);

    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [modelUrl]);

  return (
    <div className="relative flex w-full max-w-full flex-col items-center justify-center select-none overflow-hidden">
      <div
        ref={containerRef}
        className="w-full max-w-full h-[340px] sm:h-[460px] lg:h-[520px]"
      />

      <div className="mt-2 max-w-full rounded-full border border-cyan-400/30 bg-slate-900/70 px-3 py-1.5 text-center text-[10px] tracking-wide text-slate-300 sm:px-4 sm:text-[11px]">
        Drag to rotate · Scroll to zoom · Pins are illustrative
      </div>

      {onSelectOrgan && (
        <div className="mt-3 flex w-full max-w-full flex-wrap justify-center gap-1.5 sm:gap-2">
          {(["heart", "stomach", "liver", "kidney"] as OrganPinId[]).map((org) => (
            <button
              key={org}
              type="button"
              onClick={() => onSelectOrgan(org)}
              className={`rounded-full border px-2.5 py-1 text-xs capitalize transition ${
                selectedOrgan === org
                  ? "border-cyan-400 bg-cyan-500/25 text-cyan-200"
                  : "border-slate-700 bg-slate-900/60 text-slate-400 hover:text-white"
              }`}
            >
              {org === "heart" ? "Heart / BP" : org}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}