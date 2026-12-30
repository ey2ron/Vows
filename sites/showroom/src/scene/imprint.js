import * as T from 'three'

// The heading and drawing stay on the paper, in the same two areas of an
// ink mask, from the first view of a lectern through to the live cover.
export function imprint(material, print) {
  const { mask, ink, metal, stock, art, names } = print
  const u = {
    printMask: { value: mask },
    stockColor: { value: new T.Color(stock) },
    lineColor: { value: new T.Color(metal) },
    inkColor: { value: new T.Color(ink) },
    drawing: { value: new T.Vector4() },
    signature: { value: new T.Vector4() },
    clearMargins: { value: 0 },
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    shader.fragmentShader =
      `
     uniform sampler2D printMask;
     uniform vec3 stockColor, lineColor, inkColor;
     uniform vec4 drawing, signature;
     uniform float clearMargins;
     float pigment(vec2 uv, vec4 box, float row) {
       vec2 local=(uv-box.xy)*box.zw;
       vec2 sampleAt=vec2(.5,row)+vec2(local.x,.5*local.y);
       float ink=texture2D(printMask,sampleAt).a;
       return ink*step(max(abs(local.x),abs(local.y)),.5);
     }
   ` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
     vec2 paperUv=vec2(vMapUv.x,1.-vMapUv.y);
     float fiber=texture2D(bumpMap,vBumpMapUv*3.7).r-.51;
     vec3 cotton=stockColor*(1.+fiber*.21);
     vec3 paper=mix(texture2D(map,vMapUv).rgb,cotton,clearMargins);
     paper=mix(paper,lineColor,pigment(paperUv,drawing,.25));
     float letters=pigment(paperUv,signature,.75);
     paper=mix(paper,inkColor,mix(letters,smoothstep(.05,.95,letters),clearMargins*.62));
     diffuseColor.rgb*=paper;
   `,
        )
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=paper;')
  }

  // Sizes are fractions of the viewport height. Compensate for the lens
  // magnification so neither motif shoots past its final size, even on a wide screen.
  function register(box, item, frame, y, width) {
    let cy = item.y,
      w = item.width
    if (frame) {
      const { z, start, scale, aspect } = frame
      const endWidth = Math.min(width, aspect * item.limit) * item.padding
      cy = ((cy - 0.5) * start * (1 - z) + ((y - 0.5) * z) / 1.47) / scale + 0.5
      w = (w * start * (1 - z) + (endWidth * z) / 1.026) / scale
    }
    box.set(0.5, cy, 1 / w, (2 * 1.47) / (1.026 * w))
  }
  return (frame) => {
    register(u.drawing.value, art, frame, 0.327, art.size)
    register(u.signature.value, names, frame, 0.552, names.size)
    u.clearMargins.value = frame ? T.MathUtils.smootherstep(frame.z, 0.07, 0.6) : 0
  }
}
