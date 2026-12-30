import * as T from 'three'

// Two lengths of voile, gathered under the capitals. Fabric coordinates
// travel with the cloth, including its fine grain and folded selvedges.
const drape = `
 uniform float side;
 uniform vec2 wind;
 varying vec2 cloth;
 varying vec3 normalW;
 varying vec3 sight;
 varying float recess;

 const float PI=3.14159265;
 const float TAU=6.2831853;
 vec3 fold(float u,float v,out float ridge){
   float k=2.*u-1.;
   float slack=v*v*(2.-v);
   float t=wind.x+.76*side;
   // Moving pressure fronts travel downwards and across the free edges.
   float a=t-5.3*v+.75*k*side;
   float breeze=sin(a)+.29*sin(1.83*t-9.7*v-1.3*u)+.15*cos(2.6*t-14.*v+.9*k);
   float curl=sin(.62*t-7.2*v+.9*u);
   float bias=v*(.88*sin(4.7*v+3.*u)+.66*breeze+.30*sin(7.*v+11.*u-.84*t));
   float p=u+.013*sin(16.2*u+side)+.008*sin(35.*u+1.)+.011*v*sin(11.*u+4.*v-.7*t);
   float f=TAU*(6.42+.17*side)*p+bias+.34*v*cos(13.*u+5.3*v-t);
   float wisps=sin(2.64*f+5.4*v+.7*breeze);
   float flutes=sin(f)+.19*sin(2.*f-.61)+.42*sin(.53*f+.99*v+side)+.17*sin(1.66*f+.47);
   flutes+=.057*wisps+.065*sin(2.1*f+11.*v-t)+.22*cos(10.*u+5.3*v+t*.43)*v;
   float depth=.059+.118*sin(PI*.77*v)+.038*v;
   float corrugation=flutes*depth;
   ridge=flutes;
   float twist=.37*sin(5.6*v)+.4*slack*curl;
   float span=.455+.92*pow(max(0.,v),.86);
   float width=span*k+.047*v*sin(.83*f+1.1);
   float x=2.21+1.03*v+.245*sin(PI*v)+.09*v*side;
   x+=v*(.108*sin(11.*v+1.22*t+u*3.)+.042*sin(12.*u+9.*v+t));
   x+=width*cos(twist)-corrugation*sin(twist);
   x+=side*(.39*slack*breeze+.095*v*sin(1.27*t-8.1*v+u));
   float z=-6.448+.145*smoothstep(0.,.09,v)+.55*sin(PI*v)+.77*v;
   z+=corrugation*cos(twist)+width*sin(twist)+.38*slack*curl;
   z+=.048*v*sin(13.*v+7.*u-1.28*t)+.041*v*sin(19.*v-3.*u-1.85*t);
   // The inner corner brushes the marble. The outer hem catches the air.
   float freeEdge=smoothstep(.04,.98,u);
   float hem=.49+.26*freeEdge+.235*sin(6.*u+t*.62+side)+.155*cos(3.5*u-t);
   hem+=.105*sin(10.*u+t)-.61*smoothstep(.57,1.,u);
   float y=mix(5.077,hem,v)+v*(.062*flutes+.082*k*curl);
   y+=slack*(.085*cos(9.*v+7.*u+t)+.034*sin(17.*u+2.*t-14.*v));
   float radius=length(vec2(x,z+7.));
   float floorY=.573-.46*smoothstep(3.18,4.,radius)-.32*smoothstep(4.14,4.5,radius);
   y=floorY+.5*((y-floorY)+sqrt((y-floorY)*(y-floorY)+.004));
   return vec3(side*x,y,z);
 }
 void main(){
   cloth=uv;
   float tmp;
   vec3 p=fold(uv.x,uv.y,recess);
   vec3 across=fold(uv.x+.00065,uv.y,tmp)-fold(uv.x-.00065,uv.y,tmp);
   vec3 along=fold(uv.x,uv.y+.001,tmp)-fold(uv.x,uv.y-.001,tmp);
   normalW=normalize(cross(along,across))*side;
   sight=cameraPosition-p;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }
`

const organza = `
 uniform float dusk;
 uniform sampler2D fiber;
 varying vec2 cloth;
 varying vec3 normalW;
 varying vec3 sight;
 varying float recess;
 void main(){
   vec3 n=normalize(normalW);
   vec3 eye=normalize(sight);
   float cosine=abs(dot(n,eye));
   float facing=abs(dot(n,normalize(vec3(-.78,.9,.65))));
   float rim=pow(1.-cosine,2.);
   float valley=1.-smoothstep(-1.26,.73,recess);
   float edge=min(cloth.x,1.-cloth.x);
   float seam=max(1.-smoothstep(.002,.0055,edge),smoothstep(.993,.995,cloth.y));
   float stitch=(1.-smoothstep(.0005,.00155,abs(edge-.007)));
   float grain=texture2D(fiber,cloth*vec2(1.75,3.45)).r-.68;
   // More threads intercept light along a fold, or at the doubled hem.
   float density=.32+.135*(1.-cloth.y)+.19*valley+.22*grain+.245*seam+.19*stitch;
   float alpha=1.-exp(-density/max(.15,cosine));
   vec3 pearl=mix(vec3(.65,.60,.57),vec3(1.55,1.45,1.37),facing);
   pearl+=vec3(.36,.34,.33)*rim;
   pearl*=1.04-.32*valley+.22*grain+.08*seam;
   pearl*=mix(vec3(1.),vec3(.45,.52,.72),dusk);
   gl_FragColor=vec4(pearl,alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`

export function curtains(scene, fiber, wind) {
  // Draw in continuous vertical strips. Overlapping folds then blend in a
  // consistent order along their length, even where the hems roll back.
  const nx = 192,
    ny = 96
  const fabric = new T.PlaneGeometry(1, 1, nx, ny)
  const order = []
  for (let x = 0; x < nx; x++)
    for (let y = 0; y < ny; y++) {
      const a = y * (nx + 1) + x,
        b = a + nx + 1
      order.push(a, b, a + 1, b, b + 1, a + 1)
    }
  fabric.setIndex(order)
  const dusk = { value: 0 }
  const panels = [-1, 1].map((side) => {
    const mat = new T.ShaderMaterial({
      uniforms: { wind, dusk, side: { value: side }, fiber: { value: fiber } },
      vertexShader: drape,
      fragmentShader: organza,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
    })
    const panel = new T.Mesh(fabric, mat)
    panel.name = side < 0 ? 'West voile' : 'East voile'
    panel.frustumCulled = false
    panel.renderOrder = 2
    scene.add(panel)
    // Write depth only after blending the folds. Depth of field then follows
    // the fabric rather than blurring it at the distance of the sky behind.
    const depth = new T.Mesh(
      fabric,
      new T.ShaderMaterial({
        uniforms: mat.uniforms,
        vertexShader: drape,
        fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
        colorWrite: false,
        depthWrite: true,
        transparent: true,
        side: T.DoubleSide,
        forceSinglePass: true,
      }),
    )
    depth.renderOrder = 3
    depth.frustumCulled = false
    scene.add(depth)
    return [panel, depth]
  })
  return (progress, night) => {
    dusk.value = night
    for (const pair of panels) for (const panel of pair) panel.visible = progress < 3.66
  }
}
