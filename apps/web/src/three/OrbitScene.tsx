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

/** Solar-cell pattern drawn once into a canvas, so the arrays read as panels up close (no image download). */
function useSolarTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 512;
    const g = c.getContext('2d')!;
    g.fillStyle = '#0a1830';
    g.fillRect(0, 0, c.width, c.height);
    const cell = 16;
    for (let y = 0; y < c.height; y += cell) {
      for (let x = 0; x < c.width; x += cell) {
        const shade = 22 + ((x * 7 + y * 13) % 9);
        g.fillStyle = `rgb(${shade - 8} ${shade + 6} ${shade + 34})`;
        g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }
    // Bus bars every eight cells and a frame.
    g.fillStyle = '#9a8a6a';
    for (let y = 0; y < c.height; y += cell * 8) g.fillRect(0, y, c.width, 2);
    g.fillRect(0, 0, 2, c.height);
    g.fillRect(c.width - 2, 0, 2, c.height);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, []);
}

/**
 * Veyra Station from primitives: pressurised core with docking nodes, a long truss,
 * four solar wings, radiators, a rotating habitation ring with lit windows, and a cupola.
 * Local axes: +Z toward Earth, X along the truss (orbit normal), Y along the direction of travel.
 */
function StationModel() {
  const ring = useRef<THREE.Group>(null);
  const solar = useSolarTexture();
  useFrame((_, dt) => {
    if (ring.current) ring.current.rotation.x += dt * 0.35;
  });
  const m = useMemo(
    () => ({
      hull: new THREE.MeshStandardMaterial({ color: '#dcd7cd', metalness: 0.35, roughness: 0.5 }),
      foil: new THREE.MeshStandardMaterial({ color: '#c9a062', metalness: 0.9, roughness: 0.32 }),
      dark: new THREE.MeshStandardMaterial({ color: '#3a3f48', metalness: 0.7, roughness: 0.4 }),
      truss: new THREE.MeshStandardMaterial({ color: '#a9a49a', metalness: 0.6, roughness: 0.45 }),
      radiator: new THREE.MeshStandardMaterial({ color: '#f2f0ea', metalness: 0.05, roughness: 0.7, side: THREE.DoubleSide }),
      panel: new THREE.MeshStandardMaterial({ map: solar, metalness: 0.25, roughness: 0.42, emissive: '#0b1a36', emissiveIntensity: 0.5, side: THREE.DoubleSide }),
      window: new THREE.MeshStandardMaterial({ color: '#f3d7ac', emissive: '#f0c88a', emissiveIntensity: 2.2 }),
      glass: new THREE.MeshStandardMaterial({ color: '#1a2233', metalness: 0.9, roughness: 0.08, emissive: '#e4b97f', emissiveIntensity: 0.35 }),
      red: new THREE.MeshBasicMaterial({ color: '#ff4d3d' }),
      green: new THREE.MeshBasicMaterial({ color: '#4dff9a' }),
    }),
    [solar],
  );

  const windows = useMemo(() => {
    const count = 40;
    return Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2);
  }, []);

  return (
    <group scale={0.068}>
      {/* Pressurised core along X */}
      <mesh material={m.hull}>
        <sphereGeometry args={[0.3, 32, 24]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh material={s > 0 ? m.foil : m.hull} position={[s * 0.62, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.22, 0.7, 32]} />
          </mesh>
          <mesh material={m.dark} position={[s * 0.98, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.235, 0.235, 0.04, 32]} />
          </mesh>
          <mesh material={m.hull} position={[s * 1.24, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.18, 0.2, 0.5, 32]} />
          </mesh>
          {/* Docking port */}
          <mesh material={m.dark} position={[s * 1.54, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.09, 0.12, 0.12, 24]} />
          </mesh>
        </group>
      ))}
      {/* Side modules on the core, along the direction of travel */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.hull} position={[0, s * 0.5, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.5, 28]} />
        </mesh>
      ))}

      {/* Truss, offset away from Earth */}
      <group position={[0, 0, -0.42]}>
        {[
          [0.07, 0.07],
          [0.07, -0.07],
          [-0.07, 0.07],
          [-0.07, -0.07],
        ].map(([y = 0, z = 0], i) => (
          <mesh key={i} material={m.truss} position={[0, y, z]}>
            <boxGeometry args={[6.4, 0.025, 0.025]} />
          </mesh>
        ))}
        {Array.from({ length: 33 }, (_, i) => -3.2 + i * 0.2).map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh material={m.truss} rotation={[Math.PI / 4, 0, 0]}>
              <boxGeometry args={[0.018, 0.2, 0.018]} />
            </mesh>
            <mesh material={m.truss} rotation={[-Math.PI / 4, 0, 0]}>
              <boxGeometry args={[0.018, 0.2, 0.018]} />
            </mesh>
          </group>
        ))}
        {/* Pylon to the core */}
        <mesh material={m.truss} position={[0, 0, 0.2]}>
          <boxGeometry args={[0.08, 0.08, 0.3]} />
        </mesh>

        {/* Solar wings: two per side, along the direction of travel */}
        {[-1, 1].map((s) =>
          [2.35, 2.95].map((x) => (
            <group key={`${s}${x}`} position={[s * x, 0, 0]}>
              <mesh material={m.dark} rotation={[0, 0, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 4.4, 8]} />
              </mesh>
              {[-1, 1].map((w) => (
                <mesh key={w} material={m.panel} position={[0, w * 1.25, 0]} rotation={[0.35, 0, 0]}>
                  <planeGeometry args={[0.5, 2.1]} />
                </mesh>
              ))}
            </group>
          )),
        )}
        {/* Radiators, edge-on to the sun line */}
        {[-1, 1].map((s) => (
          <mesh key={s} material={m.radiator} position={[s * 1.4, 0, -0.45]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.8, 0.5]} />
          </mesh>
        ))}
        {/* Navigation lights on the truss tips */}
        <mesh material={m.red} position={[-3.22, 0, 0]}>
          <sphereGeometry args={[0.035, 8, 8]} />
        </mesh>
        <mesh material={m.green} position={[3.22, 0, 0]}>
          <sphereGeometry args={[0.035, 8, 8]} />
        </mesh>
      </group>

      {/* Habitation ring around the core, spinning about the X axis */}
      <group ref={ring}>
        <mesh material={m.hull} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[1.05, 0.13, 24, 128]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} material={m.truss} rotation={[(i * Math.PI) / 2, 0, 0]} position={[0, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 2.1, 10]} />
          </mesh>
        ))}
        {windows.map((a) => (
          <mesh key={a} material={m.window} position={[0, Math.cos(a) * 1.18, Math.sin(a) * 1.18]} rotation={[a, 0, 0]}>
            <boxGeometry args={[0.07, 0.012, 0.05]} />
          </mesh>
        ))}
      </group>

      {/* Cupola facing Earth */}
      <group position={[0, 0, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh material={m.hull}>
          <cylinderGeometry args={[0.15, 0.17, 0.1, 24]} />
        </mesh>
        <mesh material={m.glass} position={[0, 0.05, 0]}>
          <sphereGeometry args={[0.13, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      </group>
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
  const orbitNormal = useMemo(() => new THREE.Vector3(0, 1, 0).applyQuaternion(orbitPlane), [orbitPlane]);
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
      x: new THREE.Vector3(),
      y: new THREE.Vector3(),
      z: new THREE.Vector3(),
      basis: new THREE.Matrix4(),
    }),
    [],
  );

  useFrame((state, dt) => {
    if (playing) orbitAngle.current += ORBIT_SPEED * dt;
    const a = orbitAngle.current;
    tmp.pos.set(Math.cos(a) * ORBIT_R, 0, Math.sin(a) * ORBIT_R).applyQuaternion(orbitPlane);
    if (station.current) {
      station.current.position.copy(tmp.pos);
      // Truss across the orbit (along its normal), cupola toward Earth.
      tmp.z.copy(tmp.pos).normalize().negate();
      tmp.x.copy(orbitNormal);
      tmp.y.crossVectors(tmp.z, tmp.x);
      tmp.basis.makeBasis(tmp.x, tmp.y, tmp.z);
      station.current.quaternion.setFromRotationMatrix(tmp.basis);
    }

    // Camera: wide shot, or chase view just behind and above the station.
    if (follow) {
      // Over-the-shoulder chase: behind the station along its direction of travel and a little
      // above it, looking ahead and down toward the curve of the planet.
      const outward = tmp.local.copy(tmp.pos).normalize();
      tmp.ahead.set(-Math.sin(a), 0, Math.cos(a)).applyQuaternion(orbitPlane); // orbit tangent
      tmp.camTarget.copy(tmp.pos).addScaledVector(outward, 0.2).addScaledVector(tmp.ahead, -0.52);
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
