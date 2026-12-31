import * as T from 'three'

// Keep the texture and ridges of the lily registered on both sides of the
// waterline. Coordinates are distances along and across the macro petal.
export const silkDetail = `
  float veins(vec2 p) {
    float phase=p.y/(.4+p.x)*780.+2.2*sin(p.x*12.+p.y*63.);
    return pow(.5+.5*cos(phase),6.)*.082;
  }
`

export const waterVertex = `
  varying vec3 wp,N;
  #ifdef DROPLET
  varying vec3 center,axes;
  uniform vec2 radii;
  #else
  varying vec2 q;
  #endif
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    wp=p.xyz;
    #ifdef DROPLET
    center=modelMatrix[3].xyz;
    axes=vec3(modelMatrix[0].x,modelMatrix[1].y,modelMatrix[2].z);
    // Only the main drop has vertex deformation. Secondary beads
    // and airborne spray carry their shape in the model transform.
    if(axes.x>.03) axes*=radii.xyx;
    #else
    q=uv;
    #endif
    N=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
    gl_Position=projectionMatrix*viewMatrix*p;
  }`

export function dew(canopy, botany, origin) {
  return new T.ShaderMaterial({
    uniforms: {
      forest: { value: canopy },
      silk: { value: botany },
      origin: { value: origin },
      // Local tangent plane under the rolling bead and its two principal radii.
      bed: { value: new T.Vector4() },
      radii: { value: new T.Vector2(1, 1) },
    },
    defines: { DROPLET: 1 },
    vertexShader: waterVertex,
    fragmentShader:
      silkDetail +
      `
    varying vec3 wp,N,center,axes;
    uniform sampler2D forest,silk;
    uniform vec2 origin;
    uniform vec4 bed;

    // Sample a distant garden and its much darker reflection in the pond.
    vec3 garden(vec3 d, float blur){
      vec2 uv=vec2(.52+.57*d.x,.27+.91*abs(d.y));
      uv+=.16*(center.xy-vec2(origin.x+.525,.254));
      vec3 leaves=texture2D(forest,uv,blur).rgb;
      vec3 sky=leaves*vec3(.9,1.07,1.04);
      sky+=vec3(.46,.64,.81)*smoothstep(.54,.95,d.y);
      vec3 pool=vec3(.012,.054,.046)+leaves*vec3(.21,.34,.30);
      return mix(pool,sky,smoothstep(-.09,.04,d.y));
    }

    // Intersect the lily in world space. Ignore rays that clear either edge
    // of the narrowing tip, including those passing beneath it after release.
    vec4 petal(vec3 start,vec3 d){
      float gap=dot(bed.xyz,start)+bed.w;
      float slope=dot(bed.xyz,d);
      float t=clamp(gap/max(.0001,-slope),0.,.16);
      vec2 p=start.xz+t*d.xz-origin;
      float u=clamp(p.x/.86,0.,1.);
      float w=(.256-.084*u*u)*pow(max(0.,sin(u*3.141593)),.68)*(1.32-.56*u)+.002;
      float cover=(1.-smoothstep(w-.075,w+.064,abs(p.y)))
        *(1.-smoothstep(.81,.877,p.x))*smoothstep(.0,.05,p.x)
        *smoothstep(.0,.045,-slope)*smoothstep(-.003,.001,gap);
      vec2 uv=vec2(.75+.241*clamp(p.y/w,-1.,1.),.509+.482*u);
      vec3 fiber=texture2D(silk,uv,.45).rgb*(1.-veins(p));
      return vec4(fiber,cover*(1.-smoothstep(.0,.129,t)));
    }

    float spot(vec3 r,vec3 light,float power){
      return pow(max(0.,dot(r,normalize(light))),power);
    }
    void main(){
      vec3 n=normalize(N), v=normalize(cameraPosition-wp);
      float nv=clamp(dot(n,v),0.,1.);
      vec3 r=reflect(-v,n);
      vec3 ray=refract(-v,n,1./1.333);

      // The front normal comes from the animated mesh. Intersect the far
      // wall in unit sphere space, then transform its gradient back to world.
      vec3 local=normalize((wp-center)/axes);
      vec3 direction=ray/axes;
      float lengthInWater=max(.0,-2.*dot(local,direction)/dot(direction,direction));
      vec3 back=wp+lengthInWater*ray;
      vec3 normalOut=normalize((local+direction*lengthInWater)/axes);
      float cosine=max(0.,dot(ray,normalOut));
      float critical=1.-1.333*1.333*(1.-cosine*cosine);
      vec3 exitRay=1.333*(ray-normalOut*cosine)+normalOut*sqrt(max(0.,critical));
      // At grazing incidence the back wall mirrors the sky inside the drop.
      vec3 bounce=reflect(ray,normalOut);
      float transmit=smoothstep(-.025,.055,critical);
      vec3 through=mix(bounce,exitRay,transmit);
      vec3 c=garden(through,1.1);
      c=mix(c,vec3(dot(c,vec3(.22,.68,.1))),.22);
      vec4 floorHit=petal(back,through);
      c=mix(c,floorHit.rgb*.76,floorHit.a);
      vec4 base=petal(wp,ray);
      float depth=dot(back,bed.xyz)+bed.w;
      float footprint=base.a*(1.-smoothstep(-.007,.009,depth));
      vec2 offsetXZ=wp.xz-center.xz;
      float focus=length(offsetXZ/axes.xz+vec2(.46,-.70));
      c=mix(c,base.rgb*(.49+5.1*exp(-focus*focus*7.)),footprint);
      c*=vec3(.93,1.,1.)*(.046+.954*smoothstep(.21,.77,nv));

      vec4 silkReflection=petal(wp,r);
      // Reflections span a much wider angle than the transmitted view.
      vec3 view=normalize(r+vec3(-.31,-.12,.08));
      vec2 canopyUV=vec2(.42+.64*view.x,.22+.57*view.y-.25*view.z);
      canopyUV+=.37*(center.xy-vec2(origin.x+.525,.254));
      vec3 reflection=texture2D(forest,canopyUV,1.).rgb;
      reflection+=texture2D(forest,vec2(.61+.44*r.x,.25+.45*r.y+.26*r.z),.84).rgb*.81;
      vec3 reflected=mix(reflection,silkReflection.rgb,silkReflection.a);
      reflected*=.76+5.7*smoothstep(.43,.94,reflected.g)*smoothstep(.03,.36,r.y);
      float fresnel=.0204+.9796*pow(1.-nv,5.);
      c=mix(c,reflected,.058+.942*fresnel);
      float contact=1.-(1.-smoothstep(.0,.008,abs(dot(wp,bed.xyz)+bed.w)))*footprint;
      c*=.18+.82*contact;
      c+=vec3(.91,.98,.92)*pow(1.-nv,16.)*.39;
      float inner=exp(-pow(abs(nv-.49)*7.,2.))*smoothstep(.15,.75,-n.y);
      c+=vec3(.92,.96,.72)*inner*.78;
      // The same morning sun that lights the petal produces a sharp image on
      // the near surface and a smaller, inverted caustic through the far wall.
      vec3 sun=vec3(5.1,7.,-6.4);
      vec3 fill=vec3(.47,.86,.37);
      float key=spot(r,fill,950.)*12.+spot(r,fill,140.)*.47
               +spot(r,sun,2900.)*13.+spot(r,sun,185.)*.85;
      float glint=spot(through,sun,260.)*4.+spot(through,sun,23.)*.67;
      c+=vec3(1.,.89,.65)*(key+glint*(1.-footprint)*(1.-floorHit.a));
      float windowLight=spot(r,vec3(-.85,.92,.25),46.);
      c+=vec3(.83,.94,1.)*windowLight*(.1+reflected*.13);
      c+=vec3(.93,.98,1.)*spot(r,vec3(-.82,.81,.36),1140.)*6.5;
      // Lose the lower interface as the drop joins the pond.
      float pool=1.-smoothstep(.0,.038,wp.y);
      c=mix(c,vec3(.016,.097,.078)+garden(r,1.2)*.37,pool);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
}
