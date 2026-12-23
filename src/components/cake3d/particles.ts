import * as THREE from "three";
import { makePuffMaterial } from "./geometry";

/* =========================================================
   A lightweight soft-sprite particle system, shared by the
   candles' smoke and the celebration sparkles. Particles are
   recycled while the field is active and simply finish their
   life when it is switched off, so effects fade out on their
   own instead of popping.
   ========================================================= */

export interface PuffOptions {
  count: number;
  /** horizontal spread of the spawn point */
  spawnR: number;
  spawnY: number;
  rise: number;
  drift: number;
  lifeMin: number;
  lifeMax: number;
  sizeStart: number;
  sizeEnd: number;
  color: string;
  opacity: number;
}

export class PuffSystem {
  points: THREE.Points;
  private o: PuffOptions;
  private pos: Float32Array;
  private alpha: Float32Array;
  private size: Float32Array;
  private age: Float32Array;
  private life: Float32Array;
  private vel: Float32Array;
  private seed: Float32Array;
  private geo: THREE.BufferGeometry;
  private alive = false;

  constructor(o: PuffOptions) {
    this.o = o;
    const n = o.count;
    this.pos = new Float32Array(n * 3);
    this.alpha = new Float32Array(n);
    this.size = new Float32Array(n);
    this.age = new Float32Array(n);
    this.life = new Float32Array(n);
    this.vel = new Float32Array(n * 3);
    this.seed = new Float32Array(n);

    for (let i = 0; i < n; i++) this.respawn(i, true);

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("aAlpha", new THREE.BufferAttribute(this.alpha, 1));
    this.geo.setAttribute("aSize", new THREE.BufferAttribute(this.size, 1));

    this.points = new THREE.Points(this.geo, makePuffMaterial(o.color, o.opacity));
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.points.renderOrder = 3;
  }

  private respawn(i: number, spreadAge = false) {
    const o = this.o;
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * o.spawnR;
    this.pos[i * 3] = Math.cos(a) * r;
    this.pos[i * 3 + 1] = o.spawnY + (Math.random() - 0.5) * 0.02;
    this.pos[i * 3 + 2] = Math.sin(a) * r;
    this.life[i] = o.lifeMin + Math.random() * (o.lifeMax - o.lifeMin);
    this.age[i] = spreadAge ? Math.random() * this.life[i] : 0;
    this.vel[i * 3] = (Math.random() - 0.5) * o.drift;
    this.vel[i * 3 + 1] = o.rise * (0.7 + Math.random() * 0.6);
    this.vel[i * 3 + 2] = (Math.random() - 0.5) * o.drift;
    this.seed[i] = Math.random();
  }

  update(dt: number, active: boolean, strength: number) {
    const o = this.o;
    (this.points.material as THREE.ShaderMaterial).uniforms.uOpacity.value = strength * o.opacity;
    if (!active && !this.alive) {
      this.points.visible = false;
      return;
    }
    this.points.visible = true;

    let any = false;
    for (let i = 0; i < o.count; i++) {
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) {
        if (active) this.respawn(i);
        else {
          this.alpha[i] = 0;
          continue;
        }
      }
      const t = this.age[i] / this.life[i];
      const sway = Math.sin(t * 6.5 + this.seed[i] * 9) * 0.03;
      this.pos[i * 3] += (this.vel[i * 3] + sway) * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += (this.vel[i * 3 + 2] - sway * 0.6) * dt;

      const fade = t < 0.22 ? t / 0.22 : t > 0.5 ? Math.max(0, 1 - (t - 0.5) / 0.5) : 1;
      this.alpha[i] = fade * (0.55 + 0.45 * this.seed[i]);
      this.size[i] = o.sizeStart + (o.sizeEnd - o.sizeStart) * t;
      any = true;
    }
    this.alive = active && any;
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.aAlpha.needsUpdate = true;
    this.geo.attributes.aSize.needsUpdate = true;
  }
}
