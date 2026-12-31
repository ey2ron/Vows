import * as T from 'three'
// A small circle of confusion keeps the stationery legible. Focus follows world distance.
export function lens(renderer, scene, camera) {
  const hdr = !!renderer.extensions.get('EXT_color_buffer_float')
  const rt = new T.WebGLRenderTarget(8, 8, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(8, 8, T.UnsignedIntType),
    samples: Math.min(4, renderer.capabilities.maxSamples),
  })
  const screen = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const pass = new T.ShaderMaterial({
    uniforms: {
      source: { value: rt.texture },
      zbuf: { value: rt.depthTexture },
      px: { value: new T.Vector2() },
      focal: { value: 3 },
      aperture: { value: 1 },
      nearFar: { value: new T.Vector2(camera.near, camera.far) },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 coord;
     void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
   uniform sampler2D source,zbuf;
   uniform vec2 px,nearFar;
   uniform float focal,aperture;
   varying vec2 coord;
   float depth(vec2 xy) {
     float n=nearFar.x,f=nearFar.y;
     return n*f/(f-(f-n)*textureLod(zbuf,xy,0.).x);
   }
   float coc(float d){return smoothstep(.035,.8,abs(1.-focal/d));}
   // Compare opposing samples so smooth slopes stay clear. Only nearby
   // surfaces cast a contact shadow. Distant arches do not darken the print.
   float contact(vec2 q,float d,float r) {
     float a=d-depth(coord+q),b=d-depth(coord-q);
     float range=1.-smoothstep(r,3.*r,max(abs(a),abs(b)));
     return range*smoothstep(.014*r,.64*r,a+b);
   }
   void main(){
     float d=depth(coord);
     float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
     float phase=grain*5.18;
     vec2 spin=vec2(cos(phase),sin(phase));
     float blur=coc(d)*aperture;
     vec4 col=texture2D(source,coord);
     if(blur>.35){
       vec4 sum=col;
       float total=1.;
       vec2 angle=spin;
       for(int i=0;i<29;i++){
         angle=mat2(-.73737,.67549,-.67549,-.73737)*angle;
         vec2 p=coord+angle*sqrt((float(i)+grain)/29.)*px*blur;
         float s=depth(p);
         float w=s<d?mix(.025,1.,smoothstep(.03,.25,coc(s))):1.;
         vec4 c=textureLod(source,p,0.);
         w*=1.+smoothstep(.55,2.5,max(c.g,c.r))*.5;
         sum+=c*w;total+=w;
       }
       col=sum/total;
     }
     if(col.a<.001){gl_FragColor=vec4(0.);return;}
     vec3 color=col.rgb/max(.001,col.a);
     if(d<9. && blur<2.5){
       float strength=0.;
       vec2 offset=spin;
       for(int i=0;i<6;i++){
         offset=mat2(.36236,.93204,-.93204,.36236)*offset;
         float radius=(2.+float(i)*2.3)*min(1.45,.0013/px.y);
         strength+=contact(offset*px*radius,d,max(.005,1.63*radius*px.y*d));
       }
       color*=1.-.081*strength*(1.-smoothstep(.25,2.5,blur));
     }
     // Soft shoulder on intense flames and brass highlights.
     vec3 excess=max(color-.68,0.);
     color=min(color,.68)+excess/(1.+excess*2.5);
     vec2 uv=coord*2.-1.;
     color*=1.012-.163*dot(uv,uv);
     color+=vec3(.0006,.0003,.0006);
     gl_FragColor=vec4(color,col.a);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     gl_FragColor.rgb=(gl_FragColor.rgb+(grain-.5)*.009)*col.a;
   }`,
  })
  const quad = new T.PlaneGeometry(2, 2)
  screen.add(new T.Mesh(quad, pass))
  const u = pass.uniforms
  let disable = false
  return {
    prepare() {
      // Schedule the scene programs together, with the same output color
      // space as the first frame. The screen pass renders to the canvas.
      renderer.setRenderTarget(rt)
      renderer.compile(scene, camera)
      renderer.setRenderTarget(null)
      renderer.compile(screen, ortho)
    },
    resize() {
      const w = renderer.domElement.width,
        h = renderer.domElement.height
      rt.setSize(w, h)
      u.px.value.set(1 / w, 1 / h)
    },
    economy() {
      disable = true
      rt.dispose()
    },
    dispose() {
      if (!disable) rt.dispose()
      quad.dispose()
      pass.dispose()
    },
    draw(distance, radius) {
      if (disable) {
        renderer.render(scene, camera)
        return
      }
      u.focal.value = distance
      u.aperture.value = radius * Math.min(1.55, rt.height / 830)
      renderer.setRenderTarget(rt)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.render(screen, ortho)
    },
  }
}
