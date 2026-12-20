import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader';
import './CityModel.css';

// Final del recorrido: la ciudad en 3D (ciudad-pintada.glb) se superpone al último cuadro,
// con la misma cámara y el mismo recorte que la imagen, así el cambio no se nota.
// Con los controles se mueve el modelo; "Reset" lo devuelve a la pose del último cuadro.
//
// El glb sale de claude/bake_glb.py: cada manzana tiene su color final horneado en una textura
// y se muestra sin iluminar. La cámara es la del cuadro 1200 (glb_bake/camara_final.json).

// Cámara de Blender en el cuadro 1200 (Z arriba) y lente
const CAM = {
    location: [270.0, -150.0, 210.0],
    quaternion: [0.7594727873802185, 0.40745869278907776, 0.2397499829530716, 0.4468763470649719], // w, x, y, z
    lens: 28,
    sensor: 36,
    aspect: 16 / 9,
};
// El horneado guarda el color sin la luz nocturna ni la bruma azul del render. Esta corrección
// (color lineal: ganancia y valor fijo por canal) iguala la media y el contraste de cada canal
// del modelo con los del último cuadro (medidos con window.__cityCalib).
const GRADE = [
    [1.287, 0, 0, 0.115],
    [0, 1.241, 0, 0.129],
    [0, 0, 1.056, 0.25],
];
const TINT = new THREE.Color(1, 1, 1);
const FOG = { color: 0x1c2848, density: 0.0 };

const gradeRow = (r) => 'vec4(' + r.map((v) => v.toFixed(3)).join(', ') + ')';
function applyGrade(material) {
    material.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace(
            '#include <opaque_fragment>',
            '#include <opaque_fragment>\n' +
            '{ vec4 c = vec4(gl_FragColor.rgb, 1.0);\n' +
            '  gl_FragColor.rgb = max(vec3(dot(' + gradeRow(GRADE[0]) + ', c), dot(' + gradeRow(GRADE[1]) + ', c), dot(' + gradeRow(GRADE[2]) + ', c)), 0.0); }'
        );
    };
    material.customProgramCacheKey = () => 'city-grade';
}

const toRunic = (num) => {
    let seed = Math.floor(Math.abs(num) * 123456) + 789;
    const runes = 'ᚠᚢᚦᚨᚱᚲᚺᚾᛁᛃᛈᛉᛏᛒᛖᛗᛞᛟᛝᚩᚳᚷᛠ';
    let str = '';
    for (let i = 0; i < 4; i++) {
        seed = (seed * 16807) % 2147483647;
        str += runes[seed % runes.length];
    }
    return str;
};

const ZERO = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, s: 1 };
const runeStyle = { fontFamily: '"Noto Sans Runic", sans-serif', letterSpacing: '2px', fontSize: '1.2em' };
const radStyle = { fontSize: '0.6em', opacity: 0.7, fontFamily: 'monospace' };

function Slider({ label, value, min, max, step, onChange, rad }) {
    return (
        <label className="cm-slider">
            {label}: <span style={runeStyle}>{toRunic(value)}{rad && <span style={radStyle}> RAD</span>}</span>
            <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} />
        </label>
    );
}

// los muebles repetidos (árboles, faroles, bancos) pasan a InstancedMesh: pocas llamadas de dibujo
function instanceRepeats(root) {
    root.updateMatrixWorld(true);
    const groups = new Map();
    root.traverse((m) => {
        if (!m.isMesh || m.material.name.startsWith('web_')) return;
        const k = m.geometry.uuid + '|' + m.material.uuid;
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(m);
    });
    groups.forEach((list) => {
        if (list.length < 2) return;
        const im = new THREE.InstancedMesh(list[0].geometry, list[0].material, list.length);
        list.forEach((m, i) => { im.setMatrixAt(i, m.matrixWorld); m.parent.remove(m); });
        im.instanceMatrix.needsUpdate = true;
        root.add(im);
    });
}

export default function CityModel({ active, shownRef, currentLang }) {
    const es = currentLang === 'es';
    const canvasRef = useRef(null);
    const pivotRef = useRef(null);
    const [ready, setReady] = useState(false);
    const [showControls, setShowControls] = useState(false);
    const [t, setT] = useState(ZERO);
    const targetRef = useRef(ZERO);
    const activeRef = useRef(active);
    useEffect(() => { targetRef.current = t; }, [t]);
    // el 3D se ve sólo con los controles abiertos; en reposo queda el cuadro renderizado, que es idéntico
    const [engaged, setEngaged] = useState(false);
    useEffect(() => { activeRef.current = active; if (!active) { setShowControls(false); setEngaged(false); setT(ZERO); } }, [active]);
    useEffect(() => {
        if (showControls) { setEngaged(true); return undefined; }
        setT(ZERO); // vuelve a la pose del cuadro y recién ahí se funde con él
        const id = setTimeout(() => setEngaged(false), 900);
        return () => clearTimeout(id);
    }, [showControls]);

    useEffect(() => {
        const canvas = canvasRef.current;
        let alive = true;
        let raf;
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.NoToneMapping;

        const scene = new THREE.Scene();
        if (FOG.density > 0) scene.fog = new THREE.FogExp2(FOG.color, FOG.density);
        const camera = new THREE.PerspectiveCamera(50, CAM.aspect, 1, 6000);
        // Blender (Z arriba) -> three (Y arriba): (x, y, z) -> (x, z, -y)
        const [lx, ly, lz] = CAM.location;
        camera.position.set(lx, lz, -ly);
        const [w, x, y, z] = CAM.quaternion;
        const qb = new THREE.Quaternion(x, y, z, w);
        const toYup = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
        camera.quaternion.copy(toYup.multiply(qb));
        // sensor ajustado al ancho (16:9): campo vertical
        const hfov = 2 * Math.atan(CAM.sensor / 2 / CAM.lens);
        camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov / 2) / CAM.aspect));
        camera.updateProjectionMatrix();

        const pivot = new THREE.Group();
        scene.add(pivot);
        pivotRef.current = pivot;

        const draco = new DRACOLoader();
        draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
        const loader = new GLTFLoader();
        loader.setDRACOLoader(draco);
        loader.load(import.meta.env.BASE_URL + 'assets/ciudad-pintada.glb', (gltf) => {
            if (!alive) return;
            const root = gltf.scene;
            // sin luces: cada superficie ya trae su color final
            root.traverse((m) => {
                if (!m.isMesh) return;
                const old = m.material;
                const map = old.map || old.emissiveMap || null;
                const col = map ? TINT.clone() : (old.emissive && old.emissive.getHex() ? old.emissive.clone() : old.color.clone()).multiply(TINT);
                if (map) map.colorSpace = THREE.SRGBColorSpace;
                m.material = new THREE.MeshBasicMaterial({ map, color: col, name: old.name, side: THREE.DoubleSide });
                applyGrade(m.material);
                old.dispose();
            });
            instanceRepeats(root);
            pivot.add(root);
            renderer.compile(scene, camera);
            setReady(true);
        }, undefined, (err) => console.error('Error loading 3D model:', err));

        // tamaño y recorte iguales a la imagen del recorrido (cubre la pantalla, con zoom y paralaje)
        const fit = () => {
            const W = canvas.clientWidth, H = canvas.clientHeight;
            if (canvas.width !== Math.round(W * renderer.getPixelRatio())) renderer.setSize(W, H, false);
            const s = shownRef.current;
            if (s && s.w > 1) {
                const d = s.dpr || 1;
                camera.aspect = CAM.aspect;
                camera.setViewOffset(s.w / d, s.h / d, -s.x / d, -s.y / d, W, H);
            } else {
                camera.clearViewOffset();
                camera.aspect = W / H;
            }
            camera.updateProjectionMatrix();
        };

        const loop = () => {
            raf = requestAnimationFrame(loop);
            if (!activeRef.current || !pivotRef.current) return;
            const p = pivotRef.current, g = targetRef.current;
            // va suave hacia los valores de los sliders (en metros, sobre el centro de la ciudad)
            p.position.x += (g.px - p.position.x) * 0.12;
            p.position.y += (g.py - p.position.y) * 0.12;
            p.position.z += (g.pz - p.position.z) * 0.12;
            p.rotation.x += (g.rx - p.rotation.x) * 0.12;
            p.rotation.y += (g.ry - p.rotation.y) * 0.12;
            p.rotation.z += (g.rz - p.rotation.z) * 0.12;
            p.scale.setScalar(p.scale.x + (g.s - p.scale.x) * 0.12);
            fit();
            renderer.render(scene, camera);
        };
        loop();

        // herramienta de ajuste: compara el modelo con el último cuadro (window.__cityCalib())
        window.__cityCalib = () => ({ renderer, scene, camera, canvas });

        return () => {
            alive = false;
            cancelAnimationFrame(raf);
            draco.dispose();
            scene.traverse((o) => {
                if (o.isMesh) {
                    o.geometry.dispose();
                    if (o.material.map) o.material.map.dispose();
                    o.material.dispose();
                }
            });
            renderer.dispose();
            delete window.__cityCalib;
        };
    }, [shownRef]);

    const set = (k) => (v) => setT((prev) => ({ ...prev, [k]: v }));
    const visible = active && ready;
    const on = visible && engaged;

    return (
        <div className={`city-end ${active ? 'is-active' : ''}`}>
            <canvas ref={canvasRef} className={`city-end-canvas ${on ? 'is-on' : ''}`} />

            <div className="city-end-copy">
                <span className="city-model-kicker">// 3D_MODEL</span>
                <p className="city-model-text">
                    {es
                        ? 'Hecha en Blender: modelada, texturizada e iluminada. Abrí los controles para verla.'
                        : 'Made in Blender: modeled, textured and lit. Open the controls to explore it.'}
                </p>
            </div>

            <button type="button" className={`city-model-toggle ${showControls ? 'is-open' : ''}`} onClick={() => setShowControls((v) => !v)} disabled={!visible}>
                {showControls ? '✕ CLOSE' : visible ? 'CONTROLS' : (es ? 'CARGANDO…' : 'LOADING…')}
            </button>

            {showControls && (
                <div className="city-model-panel">
                    <h3>3D MODEL CONTROLS</h3>

                    <h4>POSITION</h4>
                    <Slider label="X" value={t.px} min="-150" max="150" step="1" onChange={set('px')} />
                    <Slider label="Y" value={t.py} min="-100" max="100" step="1" onChange={set('py')} />
                    <Slider label="Z" value={t.pz} min="-150" max="150" step="1" onChange={set('pz')} />

                    <h4>ROTATION</h4>
                    <Slider label="X" rad value={t.rx} min="-0.6" max="0.6" step="0.01" onChange={set('rx')} />
                    <Slider label="Y" rad value={t.ry} min="-3.14" max="3.14" step="0.01" onChange={set('ry')} />
                    <Slider label="Z" rad value={t.rz} min="-0.6" max="0.6" step="0.01" onChange={set('rz')} />

                    <h4>SCALE</h4>
                    <Slider label="Size" value={t.s} min="0.5" max="1.8" step="0.01" onChange={set('s')} />

                    <button type="button" className="city-model-reset" onClick={() => setT(ZERO)}>RESET TO DEFAULT</button>
                </div>
            )}
        </div>
    );
}
