import * as T from 'three'
import { ctx, texture, mesh, PI, smooth } from './kit.js'
import { designs, people } from '../invitations/designs'

export function LED(scene, k, faculty, time) {
  const slides = ctx(2048, 3072)
  const draw = (i) => {
    const g = slides
    g.save()
    g.translate((i % 2) * 1024, Math.floor(i / 2) * 1024)
    g.textAlign = 'center'
    g.fillStyle = '#fff9df'
    function line(str, y, size, face = 'Manrope') {
      g.font = size + 'px ' + face
      g.fillText(str, 512, y, 775)
    }
    if (i === 0) {
      line('A M I H A N    /    W E L C O M E', 429, 27)
      line(designs[0].name, 566, 148, 'Cormorant')
    } else if (i < 3) {
      g.save()
      g.beginPath()
      g.arc(512, 360, 188, 0, 2 * PI)
      g.clip()
      g.drawImage(
        faculty,
        ((i - 1) * faculty.width) / 2,
        0,
        faculty.width / 2,
        faculty.height / 2,
        324,
        172,
        376,
        376,
      )
      g.restore()
      line('N E X T    C U R R E N T', 630, 27)
      line(people[i - 1][0], 721, 82)
    } else if (i === 3) {
      line('FIELD NOTES', 353, 91)
      designs[2].options.forEach((o, j) => {
        g.fillStyle = ['#b0febe', '#fcbc81', '#b9d9fb'][j]
        g.fillRect(230, 420 + j * 94, 55, 55)
        g.textAlign = 'left'
        g.font = '37px Manrope'
        g.fillText(o, 325, 461 + j * 94)
      })
    } else if (i === 4) {
      line('O R B I T     /     0 1', 782, 32)
    } else {
      const grad = g.createLinearGradient(0, 180, 0, 768)
      ;['#d59946', '#fff4bd', '#c28b49', '#ffecae'].forEach((c, j) => grad.addColorStop(j / 3, c))
      g.fillStyle = grad
      line('25', 552, 494, 'Cormorant')
      line('Y E A R S    O F    H I R A Y A', 761, 32)
    }
    g.restore()
  }
  for (let i = 0; i < 6; i++) draw(i)
  const mat = new T.ShaderMaterial({
    uniforms: {
      clock: time,
      progress: { value: 0 },
      art: { value: texture(slides) },
    },
    vertexShader: `varying vec2 coord; void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 varying vec2 coord;
 uniform float clock,progress;
 uniform sampler2D art;
 float hash(vec2 p){return fract(sin(dot(p,vec2(52.41,11.52)))*13241.933);}
 vec4 slide(float n){return texture2D(art,(coord+vec2(mod(n,2.),2.-floor(n/2.)))/vec2(2.,3.));}
 float band(float n){return smoothstep(n-.49,n-.32,progress)*(1.-smoothstep(n+.325,n+.487,progress));}
 void main(){
  vec2 v=coord-.5;
  float t=clock*.53;
  float a=smoothstep(.793,.984,progress);
  float evening=smoothstep(5.38,5.55,progress);
  float launch=band(5.)*(1.-smoothstep(5.18,5.38,progress));
  float lineWidth=fwidth(v.y)*.62; vec3 color=mix(vec3(.004,.055,.064),vec3(.002,.012,.014),max(evening,launch));
  color+=vec3(.003,.12,.127)*(.4+v.x)*(.6+.32*cos(13.*v.y-7.*v.x+t))*(1.-evening);
  float line=0.;
  for(int i=0;i<35;i++){
   float u=float(i)/34.;
   float y=.235*sin(v.x*3.4+u*.65-.41+sin(t)*.18)+.076*cos(v.x*7.+u*2.6+t*.52)+.1*(u-.5);
   float d=abs(v.y-a*y);
   line+=.67*(1.-smoothstep(.00052,.0015+lineWidth,d))+.055*exp(-90.*d);
  }
  color+=vec3(.115,.75,.84)*min(line,2.)*(.65+.28*cos(t+v.x*5.))*(1.-.8*smoothstep(1.38,1.74,progress))*(1.-evening-launch);
  vec4 title=slide(0.)*band(2.)+mix(slide(1.),slide(2.),step(.0,sin(t-1.)))*smoothstep(.0,.145,abs(sin(t-1.)))*band(3.)+slide(3.)*band(4.)+slide(4.)*launch+slide(5.)*evening;
  // Clear text once the lens is close enough to crop the slide.
  float gap=min(min(abs(progress-2.),abs(progress-3.)),abs(progress-6.));
  title*=smoothstep(.12,.26,gap);
  float ring=length(vec2(v.x*(1.22+.16*sin(t)),v.y-.047));
  color+=vec3(.45,.7,.84)*launch*((1.-smoothstep(.0,.006,abs(ring-.201)))+.6*exp(-abs(ring-.148)*143.)+.4*step(.16,ring)*step(ring,.2)*(.5+.5*sin(atan(v.y-.047,v.x)*98.+t)));
  vec2 cells=v*29.-vec2(0.,clock*.46);
  float seed=hash(floor(cells));
  float dist=length(fract(cells)-(.23+.54*vec2(seed,fract(seed*19.))));
  color+=vec3(1.6,.75,.18)*evening*(step(.8,seed)*exp(-dist*18.)*(1.+sin(seed*100.+clock))+.34*exp(-abs(length(v)-.471)*250.));
  color=mix(color,title.rgb*1.8,title.a);
  color*=.965+.035*cos(coord.y*1100.);
  gl_FragColor=vec4(mix(vec3(.008,.013,.016),color,smoothstep(.76,.868,progress)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
  })
  const x = 0,
    y = 4.85,
    z = -11.21
  mesh(scene, new T.CylinderGeometry(4.14, 4.14, 0.28, 144), k.iron, x, y, z - 0.15).rotation.x =
    PI / 2
  mesh(scene, new T.TorusGeometry(4.115, 0.046, 10, 160), k.brass, x, y, z)
  mesh(scene, new T.CircleGeometry(4.08, 160), mat, x, y, z).castShadow = false
  const light = new T.PointLight(0x53f4ff, 0, 8, 1.48)
  light.position.set(0, 3.8, -10.26)
  scene.add(light)
  const teal = new T.Color(0x63eeff),
    gold = new T.Color(0xffb44b)
  return (p) => {
    mat.uniforms.progress.value = p
    light.color.copy(teal).lerp(gold, smooth(5.2, 5.8, p))
    light.intensity = smooth(0.7, 0.96, p) * (5 + 10 * smooth(5.4, 6, p))
  }
}
