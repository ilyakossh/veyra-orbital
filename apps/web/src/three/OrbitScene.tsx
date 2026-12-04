import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { atmosphereFragment, atmosphereVertex, earthFragment, earthVertex } from './shaders';

export interface Telemetry {
  lat: number;
  lon: number;
  daylight: boolean;
}

export interface SceneProps {
  /** Sun azimuth in radians — the "time of day" slider. */
  sunAngle: number;
  /** Camera rides alongside the station instead of looking at the whole planet. */
  follow: boolean;
  playing: boolean;
  onTelemetry: (t: Telemetry) => void;
}

const EARTH_R = 1;
const ORBIT_R = 1.32; // stylised: real LEO would be 1.064
const ORBIT_TILT = THREE.MathUtils.degToRad(51.6); // same inclination as the ISS
const ORBIT_SPEED = 0.16; // rad / s
const EARTH_SPEED = 0.025;

function sunVector(angle: number) {
  return new THREE.Vector3(Math.cos(angle), 0.25, Math.sin(angle)).normalize();
}

function Earth({ sunAngle, earthRef, dragRef }: { sunAngle: number; earthRef: React.RefObject<THREE.Group>; dragRef: React.MutableRefObject<DragState> }) {
  const uniforms = useMemo(() => ({ uSun: { value: sunVector(sunAngle) }, uTime: { value: 0 } }), []);
  const atmoUniforms = useMemo(() => ({ uSun: uniforms.uSun }), [uniforms]);

  useEffect(() => {
    uniforms.uSun.value.copy(sunVector(sunAngle));
  }, [sunAngle, uniforms]);

  useFrame((_, dt) => {
    uniforms.uTime.value += dt;
    const g = earthRef.current;
    if (!g) return;
    const d = dragRef.current;
    if (!d.active) {
      // Inertia, then fall back to the slow natural spin.
      d.vx *= 0.94;
      d.vy *= 0.94;
      g.rotation.y += d.vx + (d.autoSpin ? EARTH_SPEED * dt : 0);
      g.rotation.x = THREE.MathUtils.clamp(g.rotation.x + d.vy, -0.6, 0.6);
    }
  });

  return (
    <group ref={earthRef} rotation={[0.2, 0, 0]}>
      <mesh>
        <sphereGeometry args={[EARTH_R, 128, 128]} />
        <shaderMaterial vertexShader={earthVertex} fragmentShader={earthFragment} uniforms={uniforms} />
      </mesh>
      <mesh scale={1.07}>
        <sphereGeometry args={[EARTH_R, 64, 64]} />
        <shaderMaterial
          vertexShader={atmosphereVertex}
          fragmentShader={atmosphereFragment}
          uniforms={atmoUniforms}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/** Built from primitives: spine, habitation ring, cupola, solar wings. */
function StationModel() {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (ring.current) ring.current.rotation.z += dt * 0.6;
  });
  const hull = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d9d4ca', metalness: 0.55, roughness: 0.35 }), []);
  const panel = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#1b2a4a', metalness: 0.8, roughness: 0.25, emissive: '#0b1630', emissiveIntensity: 0.4 }),
    [],
  );
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f3d7ac', emissive: '#e4b97f', emissiveIntensity: 1.6 }), []);
  return (
    <group scale={0.075}>
      <mesh material={hull} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.18, 0.18, 2.6, 16]} />
      </mesh>
      <mesh ref={ring} material={hull} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.85, 0.11, 12, 48]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.55, 0, 0]}>
          <mesh material={panel} position={[0, 0.7, 0]}>
            <boxGeometry args={[0.5, 1.2, 0.02]} />
          </mesh>
          <mesh material={panel} position={[0, -0.7, 0]}>
            <boxGeometry args={[0.5, 1.2, 0.02]} />
          </mesh>
        </group>
      ))}
      <mesh material={glass} position={[0, -0.28, 0]}>
        <sphereGeometry args={[0.16, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
    </group>
  );
}

interface DragState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  autoSpin: boolean;
}

function Rig({ sunAngle, follow, playing, onTelemetry }: SceneProps) {
  const earth = useRef<THREE.Group>(null);
  const station = useRef<THREE.Group>(null);
  const orbitAngle = useRef(0.6);
  const lastEmit = useRef(0);
  const { camera, gl } = useThree();
  const drag = useRef<DragState>({ active: false, x: 0, y: 0, vx: 0, vy: 0, autoSpin: playing });
  drag.current.autoSpin = playing;

  const orbitPlane = useMemo(() => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), ORBIT_TILT), []);
  const orbitLine = useMemo(() => {
    const pts = Array.from({ length: 181 }, (_, i) => {
      const a = (i / 180) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * ORBIT_R, 0, Math.sin(a) * ORBIT_R).applyQuaternion(orbitPlane);
    });
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineDashedMaterial({ color: '#ece6da', transparent: true, opacity: 0.22, dashSize: 0.02, gapSize: 0.03 });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    return line;
  }, [orbitPlane]);

  // Pointer drag rotates the globe (custom, ~40 lines instead of pulling in OrbitControls).
  useEffect(() => {
    const el = gl.domElement;
    const d = drag.current;
    const down = (e: PointerEvent) => {
      d.active = true;
      d.x = e.clientX;
      d.y = e.clientY;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent) => {
      if (!d.active || !earth.current) return;
      const dx = (e.clientX - d.x) * 0.005;
      const dy = (e.clientY - d.y) * 0.003;
      d.x = e.clientX;
      d.y = e.clientY;
      d.vx = dx;
      d.vy = dy;
      earth.current.rotation.y += dx;
      earth.current.rotation.x = THREE.MathUtils.clamp(earth.current.rotation.x + dy, -0.6, 0.6);
    };
    const up = (e: PointerEvent) => {
      d.active = false;
      el.style.cursor = 'grab';
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    };
    el.style.cursor = 'grab';
    // Let vertical swipes scroll the page on touch; horizontal drags rotate.
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [gl]);

  const tmp = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      ahead: new THREE.Vector3(),
      local: new THREE.Vector3(),
      inv: new THREE.Quaternion(),
      camTarget: new THREE.Vector3(),
      look: new THREE.Vector3(),
      origin: new THREE.Vector3(),
      sun: new THREE.Vector3(),
    }),
    [],
  );

  useFrame((state, dt) => {
    if (playing) orbitAngle.current += ORBIT_SPEED * dt;
    const a = orbitAngle.current;
    tmp.pos.set(Math.cos(a) * ORBIT_R, 0, Math.sin(a) * ORBIT_R).applyQuaternion(orbitPlane);
    if (station.current) {
      station.current.position.copy(tmp.pos);
      station.current.lookAt(0, 0, 0);
    }

    // Camera: wide shot, or chase view just behind and above the station.
    if (follow) {
      // Over-the-shoulder chase: behind the station along its direction of travel and a little
      // above it, looking ahead and down toward the curve of the planet.
      const outward = tmp.local.copy(tmp.pos).normalize();
      tmp.ahead.set(-Math.sin(a), 0, Math.cos(a)).applyQuaternion(orbitPlane); // orbit tangent
      tmp.camTarget.copy(tmp.pos).addScaledVector(outward, 0.32).addScaledVector(tmp.ahead, -0.62);
      tmp.ahead.multiplyScalar(0.7).add(tmp.pos).addScaledVector(outward, -0.28);
      tmp.look.lerp(tmp.ahead, 0.08);
    } else {
      // Fit the whole orbit horizontally on portrait screens, vertically on wide ones.
      const halfTan = Math.tan(THREE.MathUtils.degToRad(19));
      const dist = Math.max(4.1, 1.55 / (halfTan * (state.size.width / state.size.height)));
      tmp.camTarget.set(0, 0.55 * (dist / 4.1), dist);
      tmp.look.lerp(tmp.origin, 0.08);
    }
    camera.position.lerp(tmp.camTarget, 1 - Math.pow(0.04, dt));
    camera.lookAt(tmp.look);

    // Sub-satellite point in the Earth's rotating frame → lat / lon readout, ~5 Hz.
    if (earth.current && state.clock.elapsedTime - lastEmit.current > 0.2) {
      lastEmit.current = state.clock.elapsedTime;
      tmp.inv.copy(earth.current.quaternion).invert();
      tmp.local.copy(tmp.pos).normalize().applyQuaternion(tmp.inv);
      const lat = THREE.MathUtils.radToDeg(Math.asin(tmp.local.y));
      const lon = THREE.MathUtils.radToDeg(Math.atan2(tmp.local.x, tmp.local.z));
      tmp.sun.copy(sunVector(sunAngle));
      const daylight = tmp.local.copy(tmp.pos).normalize().dot(tmp.sun) > -0.05;
      onTelemetry({ lat, lon, daylight });
    }
  });

  return (
    <>
      <ambientLight intensity={0.08} />
      <directionalLight position={sunVector(sunAngle).multiplyScalar(10)} intensity={2.6} color="#fff1dc" />
      <Earth sunAngle={sunAngle} earthRef={earth} dragRef={drag} />
      <primitive object={orbitLine} />
      <group ref={station}>
        <StationModel />
        <pointLight color="#f3d7ac" intensity={0.25} distance={0.4} />
      </group>
    </>
  );
}

export default function OrbitScene(props: SceneProps) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.55, 4.1], fov: 38, near: 0.01, far: 100 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      aria-label="Interactive 3D view of Earth and Veyra Station. Drag horizontally to rotate the planet."
      role="img"
    >
      <Rig {...props} />
    </Canvas>
  );
}
