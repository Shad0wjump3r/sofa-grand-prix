import * as THREE from '/vendor/three/three.module.js';

const lerp = (a, b, t) => a + (b - a) * t;

// Joins simple shapes into one mesh. A colour can be one value, or [bottom, top]
// for a gradient.
export class Shapes {
  constructor() { this.pos = []; this.nor = []; this.col = []; }

  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const [low, high] = (Array.isArray(color) ? color : [color, color]).map((c) => new THREE.Color(c));
    const p = g.attributes.position; const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      c.copy(low).lerp(high, max.y > min.y ? (p.getY(i) - min.y) / (max.y - min.y) : 0);
      this.col.push(c.r, c.g, c.b);
    }
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1),
    ));
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.nor.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    return this;
  }

  // Takes over all shapes of another set, moved by y and z.
  merge(other, y = 0, z = 0) {
    for (let i = 0; i < other.pos.length; i += 3) this.pos.push(other.pos[i], other.pos[i + 1] + y, other.pos[i + 2] + z);
    for (const v of other.nor) this.nor.push(v);
    for (const v of other.col) this.col.push(v);
  }

  // Box with sharp edges.
  box(w, h, d, color, x, y, z, { topX = 1, topZ = 1, rx = 0, ry = 0, rz = 0 } = {}) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * topX); p.setZ(i, p.getZ(i) * topZ); }
    g.computeVertexNormals();
    return this.add(g, color, x, y, z, rx, ry, rz);
  }

  // Box with rounded edges of radius r. topX/topZ narrow the top, front the front end.
  round(w, h, d, r, color, x, y, z, { topX = 1, topZ = 1, front = 1, rx = 0, ry = 0, rz = 0 } = {}) {
    const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6);
    const p = g.attributes.position; const n = g.attributes.normal;
    const half = [w / 2, h / 2, d / 2];
    const rad = Math.min(r, ...half);
    const place = [0, 1 - 1e-6, 0.42, 0]; // share of the radius left at 0, 1/3, 2/3 and 3/3 of the side
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const at = [p.getX(i), p.getY(i), p.getZ(i)];
      const inner = []; const off = [];
      for (let a = 0; a < 3; a++) {
        const k = Math.round((Math.abs(at[a]) / half[a]) * 3);
        const q = k === 0 ? 0 : Math.sign(at[a]) * (half[a] - rad * place[k]);
        inner[a] = Math.max(-(half[a] - rad), Math.min(half[a] - rad, q));
        off[a] = q - inner[a];
      }
      v.set(...off).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
      const px = inner[0] + v.x * rad; const py = inner[1] + v.y * rad; const pz = inner[2] + v.z * rad;
      const up = py / h + 0.5; const fwd = pz / d + 0.5;
      p.setXYZ(i, px * lerp(1, topX, up) * lerp(1, front, fwd), py, pz * lerp(1, topZ, up));
    }
    return this.add(g, color, x, y, z, rx, ry, rz);
  }

  ball(r, color, x, y, z, { sx = 1, sy = 1, sz = 1, detail = 12, part = Math.PI } = {}) {
    const g = new THREE.SphereGeometry(r, detail, Math.ceil(detail * 0.7), 0, Math.PI * 2, 0, part).scale(sx, sy, sz);
    return this.add(g, color, x, y, z);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    return g;
  }

  mesh(material = matte) {
    const m = new THREE.Mesh(this.geometry(), material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}
export const matte = new THREE.MeshLambertMaterial({ vertexColors: true });
export const glossy = new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#8c8c96', shininess: 48 });

export function texture(w, h, draw, { repeat = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
