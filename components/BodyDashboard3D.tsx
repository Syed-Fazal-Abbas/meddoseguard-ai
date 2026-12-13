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

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 4.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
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
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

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
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [modelUrl]);

  return (
    <div className="relative w-full h-full min-h-[460px] flex flex-col items-center justify-center select-none">
      <div ref={containerRef} className="w-full h-[520px]" />

      <div className="mt-2 px-4 py-1.5 rounded-full border border-cyan-400/30 bg-slate-900/70 text-[11px] text-slate-300 tracking-wide">
        Drag to rotate · Scroll to zoom · Pins are illustrative
      </div>

      {onSelectOrgan && (
        <div className="mt-3 flex flex-wrap gap-2 justify-center">
          {(["heart", "stomach", "liver", "kidney"] as OrganPinId[]).map((org) => (
            <button
              key={org}
              type="button"
              onClick={() => onSelectOrgan(org)}
              className={`px-2.5 py-1 rounded-full text-xs capitalize border transition ${
                selectedOrgan === org
                  ? "bg-cyan-500/25 border-cyan-400 text-cyan-200"
                  : "bg-slate-900/60 border-slate-700 text-slate-400 hover:text-white"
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