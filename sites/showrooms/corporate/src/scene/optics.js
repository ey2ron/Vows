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
   void main(){
     float d=depth(coord);
     float blur=coc(d)*aperture;
     vec4 col=texture2D(source,coord);
     if(blur>.35){
       vec4 sum=col;
       float total=1.;
       float a=6.28318*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
       vec2 angle=vec2(cos(a),sin(a));
       for(int i=0;i<15;i++){
         angle=mat2(-.73737,.67549,-.67549,-.73737)*angle;
         vec2 p=coord+angle*sqrt((float(i)+.25)/15.)*px*blur;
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
     // Two rings of depth comparisons shade contacts while rejecting distant silhouettes.
     float occlusion=0.;
     if(d>.4 && d<34.){
       vec2 ray=vec2(.773,.635);
       for(int j=0;j<12;j++){
         ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
         float r=(float(j)+1.)*1.8;
         float delta=(d-depth(coord+ray*px*r))/d;
         occlusion+=smoothstep(.001,.009,delta)*(1.-smoothstep(.022,.16,delta));
       }
     }
     color*=1.-smoothstep(.4,1.4,d)*(1.-smoothstep(24.,34.,d))*min(.43,occlusion*.065);
     vec2 uv=coord*2.-1.;
     color*=1.035-.131*dot(uv,uv);
     color+=vec3(.001,.0007,.001);
     gl_FragColor=vec4(color,col.a);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
     gl_FragColor.rgb=(gl_FragColor.rgb+(grain-.5)*.018)*col.a;
   }`,
  })
  const quad = new T.PlaneGeometry(2, 2)
  screen.add(new T.Mesh(quad, pass))
  const u = pass.uniforms
  let disable = false
  return {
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
