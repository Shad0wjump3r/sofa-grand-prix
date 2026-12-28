import * as THREE from '/vendor/three/three.module.js';

// three.js looks up a shader again each time one material goes from a single object to an
// instanced group and back, also for shadows. That took up to 13% of a frame. So every
// kind of object gets a material of its own, which still follows the original.
const kindOf = (o) => `${!!o.isInstancedMesh}${!!o.instanceColor}${o.geometry.attributes.color?.itemSize === 4}`;

function twin(m) {
  const t = m.clone();
  t.onBeforeCompile = m.onBeforeCompile;
  t.customProgramCacheKey = m.customProgramCacheKey;
  for (const k of ['color', 'emissive', 'uniforms']) if (m[k]) t[k] = m[k];
  for (const k of ['opacity', 'emissiveIntensity']) if (k in m) Object.defineProperty(t, k, { get: () => m[k], set() {} });
  return t;
}

export function separateMaterials(scene) {
  const seen = new Map(); const shadows = new Map();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const kind = kindOf(o);
    const own = (m) => {
      // See-through on both sides: once is enough, three draws it twice with two shader look-ups
      if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true;
      if (!seen.has(m)) seen.set(m, new Map([[kind, m]]));
      const kinds = seen.get(m);
      if (!kinds.has(kind)) kinds.set(kind, twin(m));
      return kinds.get(kind);
    };
    o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
    if (!o.isInstancedMesh || !o.castShadow || Array.isArray(o.material) || o.customDepthMaterial) return;
    const key = kind + (o.material.alphaTest > 0 ? o.material.uuid : '');
    if (!shadows.has(key)) shadows.set(key, new THREE.MeshDepthMaterial());
    o.customDepthMaterial = shadows.get(key);
  });
}
