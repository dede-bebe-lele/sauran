// Ойын стиліндегі пост-эффект: жұмсақ түс сатылары (posterize), тереңдік бойынша контур, ашық палитра.
import { Effect, EffectAttribute } from 'postprocessing';
import { Uniform, Vector2 } from 'three';
const frag = /* glsl */ `
uniform vec2 uRes; uniform float uOutline;
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec3 c = inputColor.rgb;
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  // «сиқырлы» түс: көлеңке — көгілдір, жарық — алтын (split toning)
  c *= mix(vec3(0.97, 0.99, 1.05), vec3(1.03, 1.0, 0.95), smoothstep(0.1, 0.7, l));
  // жұмсақ S-қисық контраст
  vec3 sc = clamp(c, 0.0, 1.0); c = mix(c, sc * sc * (3.0 - 2.0 * sc), 0.22);
  // қанықтық
  float g = dot(c, vec3(0.333)); c = mix(vec3(g), c, 1.04);
  // контур: көрші пикселдердің тереңдік айырмасы
  vec2 px = 1.0 / uRes; float z0 = getViewZ(depth);
  float zl = getViewZ(readDepth(uv - vec2(px.x, 0.0))), zr = getViewZ(readDepth(uv + vec2(px.x, 0.0)));
  float zu = getViewZ(readDepth(uv + vec2(0.0, px.y))), zd = getViewZ(readDepth(uv - vec2(0.0, px.y)));
  float e = (abs(zl - z0) + abs(zr - z0) + abs(zu - z0) + abs(zd - z0)) / max(-z0, 1.0);
  float line = smoothstep(0.05, 0.16, e) * uOutline * step(depth, 0.9999) * smoothstep(80.0, 20.0, -z0);
  c = mix(c, c * vec3(0.42, 0.33, 0.3), line * 0.85);
  outputColor = vec4(c, inputColor.a);
}`;
export class ToonEffect extends Effect {
  constructor({ outline = 1 } = {}) {
    super('ToonEffect', frag, { attributes: EffectAttribute.DEPTH, uniforms: new Map([['uRes', new Uniform(new Vector2(1, 1))], ['uOutline', new Uniform(outline)]]) });
  }
  setSize(w, h) { this.uniforms.get('uRes').value.set(w, h); }
}
