import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { LAND_MASK, MASK_H, MASK_W } from "@/lib/landMask";

export type GlobeMarker = { code: string; label: string; lat: number; lng: number; size: number };

const DEG = Math.PI / 180;
const R = 1;

function toVec(lat: number, lng: number, r = R) {
  const phi = (90 - lat) * DEG;
  const theta = (lng + 180) * DEG;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

const raw = (hex: string) => new THREE.Vector3(parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255);

let landCache: Uint8Array | null = null;
function isLand(lat: number, lng: number) {
  if (!landCache) landCache = Uint8Array.from(atob(LAND_MASK), (c) => c.charCodeAt(0));
  const x = Math.min(MASK_W - 1, Math.floor(((lng + 180) / 360) * MASK_W));
  const y = Math.min(MASK_H - 1, Math.floor(((90 - lat) / 180) * MASK_H));
  const i = y * MASK_W + x;
  return (landCache[i >> 3] >> (i & 7)) & 1;
}

function landDots(samples: number) {
  const out: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < samples; i++) {
    const y = 1 - (i / (samples - 1)) * 2;
    const lat = Math.asin(y) / DEG;
    const lng = ((((i * golden) / DEG) % 360) + 360) % 360 - 180;
    if (isLand(lat, lng)) out.push(toVec(lat, lng, R * 1.002));
  }
  return out;
}

export default function GlobeCanvas({ markers, onReady }: { markers: GlobeMarker[]; onReady?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current!;
    const tipEl = tip.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.copy(toVec(22, 5, 3.75));

    const disposables: { dispose: () => void }[] = [];
    const keep = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);

    const ocean = new THREE.Mesh(
      keep(new THREE.SphereGeometry(R, 96, 96)),
      keep(
        new THREE.ShaderMaterial({
          uniforms: { uBase: { value: raw("#2a2340") }, uRim: { value: raw("#4a3f86") } },
          vertexShader: `varying vec3 vN; varying vec3 vV;
            void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
          fragmentShader: `uniform vec3 uBase; uniform vec3 uRim; varying vec3 vN; varying vec3 vV;
            void main(){ float rim = pow(1.0 - max(dot(vN, vV), 0.0), 2.2); gl_FragColor = vec4(mix(uBase, uRim, rim), 1.0); }`,
        })
      )
    );
    scene.add(ocean);

    const glow = new THREE.Mesh(
      keep(new THREE.SphereGeometry(R * 1.13, 64, 64)),
      keep(
        new THREE.ShaderMaterial({
          uniforms: { uColor: { value: raw("#6d5cff") } },
          vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
          fragmentShader: `uniform vec3 uColor; varying vec3 vN;
            void main(){ float i = pow(max(0.0, 0.62 - dot(vN, vec3(0.0,0.0,1.0))), 2.6); gl_FragColor = vec4(uColor, 1.0) * i * 1.5; }`,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        })
      )
    );
    scene.add(glow);

    const pts = landDots(window.innerWidth < 700 ? 26000 : 38000);
    const dotMat = keep(
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: raw("#a69cf0") } },
        vertexShader: `varying float vFace;
          void main(){
            vec4 c = modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0);
            vFace = dot(normalize(c.xyz), normalize(cameraPosition));
            gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position,1.0);
          }`,
        fragmentShader: `uniform vec3 uColor; varying float vFace;
          void main(){ gl_FragColor = vec4(uColor, smoothstep(0.02, 0.5, vFace) * 0.95); }`,
        transparent: true,
        depthWrite: false,
      })
    );
    const dots = new THREE.InstancedMesh(keep(new THREE.CircleGeometry(0.0062, 6)), dotMat, pts.length);
    const o = new THREE.Object3D();
    pts.forEach((p, i) => {
      o.position.copy(p);
      o.lookAt(p.clone().multiplyScalar(2));
      o.updateMatrix();
      dots.setMatrixAt(i, o.matrix);
    });
    scene.add(dots);

    const n = Math.max(1, markers.length);
    const spots = new THREE.InstancedMesh(keep(new THREE.CircleGeometry(1, 28)), keep(new THREE.MeshBasicMaterial({ color: "#ff6fb5" })), n);
    const hit = new THREE.InstancedMesh(keep(new THREE.CircleGeometry(1, 12)), keep(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })), n);
    const ringGeo = keep(new THREE.RingGeometry(0.72, 1, 40));
    ringGeo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, () => Math.random())), 1));
    const ringMat = keep(
      new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 }, uColor: { value: raw("#ff6fb5") } },
        vertexShader: `uniform float uT; attribute float aPhase; varying float vA; varying float vFace;
          void main(){
            float k = fract(uT * 0.45 + aPhase);
            vA = 1.0 - k;
            vec4 c = modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0);
            vFace = dot(normalize(c.xyz), normalize(cameraPosition));
            gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position * (1.0 + k * 1.8), 1.0);
          }`,
        fragmentShader: `uniform vec3 uColor; varying float vA; varying float vFace;
          void main(){ gl_FragColor = vec4(uColor, vA * vA * 0.75 * smoothstep(0.05, 0.4, vFace)); }`,
        transparent: true,
        depthWrite: false,
      })
    );
    const rings = new THREE.InstancedMesh(ringGeo, ringMat, n);
    const spotPos: THREE.Vector3[] = [];
    markers.forEach((m, i) => {
      const p = toVec(m.lat, m.lng, R * 1.004);
      spotPos.push(p);
      o.position.copy(p);
      o.lookAt(p.clone().multiplyScalar(2));
      o.scale.setScalar(m.size);
      o.updateMatrix();
      spots.setMatrixAt(i, o.matrix);
      rings.setMatrixAt(i, o.matrix);
      o.scale.setScalar(Math.max(0.055, m.size * 1.7));
      o.updateMatrix();
      hit.setMatrixAt(i, o.matrix);
    });
    spots.count = rings.count = hit.count = markers.length;
    scene.add(rings, spots, hit);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.rotateSpeed = 0.55;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.3;
    controls.maxPolarAngle = Math.PI - 0.3;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.autoRotate = !still;
    controls.autoRotateSpeed = 0.55;
    let resume: ReturnType<typeof setTimeout> | undefined;
    const onStart = () => {
      clearTimeout(resume);
      controls.autoRotate = false;
      el.classList.add("grabbing");
    };
    const onEnd = () => {
      el.classList.remove("grabbing");
      if (!still) resume = setTimeout(() => (controls.autoRotate = true), 2500);
    };
    controls.addEventListener("start", onStart);
    controls.addEventListener("end", onEnd);

    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let picked = -1;
    let down: { x: number; y: number } | null = null;
    const pick = (cx: number, cy: number) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const h = ray.intersectObject(hit).find((x) => x.point.dot(camera.position) > 0);
      return h?.instanceId ?? -1;
    };
    const setPicked = (i: number) => {
      picked = i;
      el.style.cursor = i >= 0 ? "pointer" : "";
      if (i >= 0) tipEl.textContent = markers[i].label;
      tipEl.classList.toggle("on", i >= 0);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.buttons === 0) setPicked(pick(e.clientX, e.clientY));
    };
    const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
    const onUp = (e: PointerEvent) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) {
        const i = pick(e.clientX, e.clientY);
        setPicked(i === picked && e.pointerType !== "mouse" ? -1 : i);
      }
      down = null;
    };
    const onLeave = () => setPicked(-1);
    const c = renderer.domElement;
    c.addEventListener("pointermove", onMove);
    c.addEventListener("pointerdown", onDown);
    c.addEventListener("pointerup", onUp);
    c.addEventListener("pointerleave", onLeave);

    const size = () => {
      const w = el.clientWidth || 300;
      renderer.setSize(w, w, false);
      camera.aspect = 1;
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    let visible = true;
    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting), { rootMargin: "100px" });
    io.observe(el);

    const t0 = performance.now();
    const tmp = new THREE.Vector3();
    renderer.setAnimationLoop(() => {
      if (!visible) return;
      ringMat.uniforms.uT.value = (performance.now() - t0) / 1000;
      controls.update();
      renderer.render(scene, camera);
      if (picked >= 0) {
        const p = spotPos[picked];
        const facing = p.dot(camera.position.clone().normalize());
        if (facing < 0.15) setPicked(-1);
        else {
          tmp.copy(p).project(camera);
          tipEl.style.transform = `translate(${((tmp.x + 1) / 2) * el.clientWidth}px, ${((1 - tmp.y) / 2) * el.clientHeight}px) translate(-50%, calc(-100% - 14px))`;
        }
      }
    });
    onReady?.();

    return () => {
      renderer.setAnimationLoop(null);
      clearTimeout(resume);
      ro.disconnect();
      io.disconnect();
      controls.removeEventListener("start", onStart);
      controls.removeEventListener("end", onEnd);
      controls.dispose();
      c.removeEventListener("pointermove", onMove);
      c.removeEventListener("pointerdown", onDown);
      c.removeEventListener("pointerup", onUp);
      c.removeEventListener("pointerleave", onLeave);
      dots.dispose();
      spots.dispose();
      rings.dispose();
      hit.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      c.remove();
    };
  }, [markers, onReady]);

  return (
    <div className="lp-globe-gl" ref={box}>
      <div className="lp-globe-tip" ref={tip} role="status" />
    </div>
  );
}
