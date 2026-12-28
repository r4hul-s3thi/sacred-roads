import * as T from '../vendor/three.module.min.js';

// Coordinates are in metres. The sky and reflected view share the same rays.
export const sun = new T.Vector3(0.055, 0.145, -1).normalize();

const screenVertex = `
varying vec2 uv0;
void main(){
  uv0 = uv;
  gl_Position = vec4(position.xy, 0., 1.);
  gl_Position.z = .999999;
}`;
const noise = `
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float n(vec2 p) {
 vec2 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
            mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 float r=0., a=.5;
 for(int i=0;i<7;i++){
   r+=a*n(p);
   p=mat2(1.63,1.26,-1.26,1.63)*p+11.32;
   a*=.5;
 }
 return r;
}
`;

function screen(uniforms, fragmentShader) {
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: screenVertex,
      fragmentShader,
      depthWrite: false,
      depthTest: false,
    })
  );
  quad.frustumCulled = false;
  quad.renderOrder = -100;
  return quad;
}

// Static, high-frequency cloud illumination and a succession of wooded ridges.
// Evaluated only when the scenery cache changes, never in the animation loop.
export function createSky(panoramic = false, river = false, region = 0) {
  return screen(
    { view: { value: new T.Vector4() }, sun: { value: sun } },
    `
 varying vec2 uv0;
 uniform vec4 view;
 uniform vec3 sun;
 ${noise}
 float ridge(float x, float layer){
    float t = (x-.05)*1.93+layer*7.23;
    float rise = smoothstep(.0,1.1,abs(x-.038));
    float h = .003 + .026*layer + (.115+.021*layer)*rise;
    h += (.057+.20*rise)*(fbm(vec2(t*3.,layer))-.53);
    float trees = .009*n(vec2(t*190.,.5))+.003*n(vec2(t*662.,1.));
    return h + trees*(1.-layer*.28);
 }
 void main() {
   ${
     panoramic
       ? `
   vec2 ang=(uv0-.5)*vec2(6.2831853,3.14159265);
   vec3 d=vec3(sin(ang.x)*cos(ang.y),sin(ang.y),-cos(ang.x)*cos(ang.y));
   vec2 p=ang;
   `
       : `
   vec2 p=uv0*view.xy+view.zw;
   vec3 d=normalize(vec3(p,-1.));`
   }
   float s=length(d-sun);
   float y=max(0.,d.y);
   float glow=exp(-3.8*s);
   vec3 lo = mix(vec3(1.1,.39,.19),vec3(2.5,.83,.21),glow);
   vec3 hi = mix(vec3(.052,.184,.348), vec3(.019,.104,.24),smoothstep(.26,.72,y));
   vec3 col=mix(lo,hi,smoothstep(.061,.337,y));
   col+=vec3(1.,.42,.095)*pow(glow,2.2)*1.1;

   // Thin cirrus, higher banks of cloud and light transmitted along their edges.
   vec2 u=d.xz/(y+.11);
   vec2 q=u*vec2(2.95,2.22)+vec2(50.35,14.7);
   float w=fbm(q*.43);
   float a=fbm(q+1.4*w);
   float b=fbm(q*3.+1.1*w);
   float density=(a*.76+b*.24)+.055*w;
   float cloud=smoothstep(.464,.598,density)*smoothstep(.01,.124,y);
   float rim=clamp((fbm(q+1.4*w+vec2(0.,.13))-a)*6.+.22,0.,1.);
   vec3 shade=mix(vec3(.87,.29,.17),vec3(.207,.19,.285),smoothstep(.07,.43,y));
   vec3 light=mix(vec3(2.6,1.05,.38),vec3(1.14,.449,.24),smoothstep(.07,.49,y));
   vec3 billow=mix(shade,light,clamp(1.-smoothstep(.50,.67,density)+rim*.51,0.,1.));
   col=mix(col,billow*(.77+glow*1.6),cloud*.92);
   col+=vec3(.82,.37,.15)*smoothstep(.49,.7,fbm(q*vec2(1.1,4.)+5.*a))*.45;
   // Aerial perspective increases near the valley floor.
   for(int j=3;j>=0;j--) {
     float f=float(j);
     float h=${river ? '(.0035+.005*f+.005*fbm(vec2(p.x*39.,f)) +.0028*n(vec2(p.x*537.,f)))' : 'ridge(p.x,f)'};
     if(p.y < h) {
       vec2 rock=vec2(p.x*8.+f*26.,p.y*4.);
       float fold=fbm(rock+fbm(rock*5.)*.43);
       float detail=fbm(rock*28.);
       float fog=clamp(.04+.19*f+exp(-max(p.y,0.)*22.)*.32,0.,.96);
       vec3 distant=mix(vec3(.135,.135,.222),vec3(1.22,.47,.225),glow);
       vec3 mountain=mix(vec3(.013,.024,.043),vec3(.155,.10,.087),fold*fold*(1.+detail));
       mountain+=vec3(.084,.064,.054)*detail*(1.-fold)*.4;
       vec3 haze=mix(mountain,distant,fog*fog+.031);
       col=mix(haze,col,smoothstep(h-.001,h,p.y));
     }
   }
   ${
     river
       ? `col=mix(col, vec3(1.45,.73,.43),.47*exp(-abs(d.y)*8.));
   col=mix(col,vec3(.17,.36,.59),.45*smoothstep(.17,.36,y));
   col+=vec3(.7,.28,.065)*smoothstep(.45,.66,fbm(q*vec2(2.,7.)+a))*glow;`
       : ''
   }
   ${
     region === 2
       ? `
   col=mix(vec3(.78,1.01,1.36),vec3(.059,.268,.66),smoothstep(.03,.5,y));
   col=mix(col,vec3(1.53,1.64,1.78),cloud*.87);
   for(int j=0;j<3;j++){
     float f=float(j);
     float m=p.x*6.+f*21.3;
     float h=.174+.071*cos(1.43*m+.64)+.068*sin(m*2.6)+.115*fbm(vec2(m*4.,.51))-.055*f;
     h+=.068*n(vec2(m*.71,2.))+.039*fbm(vec2(m*42.,.85));
     if(p.y<h){
       vec2 uv=vec2(m*2.6+p.y*11.,p.y*18.);
       float a=fbm(uv*1.46+fbm(uv*3.));
       float ridge=abs(a-.52)*2.;
       float crag=fbm(uv*vec2(13.,4.));
       float light=smoothstep(.33,.63,a+crag*.23);
       float snow=smoothstep(.16,.24,p.y+.17*crag-.075*f-.29*ridge);
       vec3 rock=mix(vec3(.042,.07,.124),vec3(.27,.26,.245),light);
       rock=mix(rock,mix(vec3(.45,.61,.87),vec3(1.97,1.81,1.64),light),snow);
       col=mix(rock,vec3(.73,.89,1.13),clamp(.32-.108*f+.83*exp(-y*10.)+.21*w,.0,1.));
     }
   }
   col+=vec3(.68,.8,.92)*smoothstep(.53,.7,fbm(vec2(p.x*14.,p.y*43.)))*(1.-smoothstep(.08,.23,y));
   `
       : region === 3
         ? `
   col=mix(vec3(.89,.25,.14),vec3(.027,.046,.162),smoothstep(.0,.195,y));
   col=mix(col,vec3(.22,.077,.163),cloud*.58);
   col+=vec3(.99,.34,.11)*exp(-s*6.);
   col+=smoothstep(.997,.9999,hash(floor(p*340.)))*smoothstep(.14,.3,y);
   `
         : region === 5
           ? `
   for(int j=0;j<4;j++){
     float l=float(j),h=.084-l*.056+.125*fbm(vec2(p.x*4.+l*71.,.6))+.069*sin(p.x*6.1+l*1.9);
     if(p.y<h)col=mix(vec3(.045,.094,.099),vec3(.68,.418,.271),clamp(.82-l*.236+.21*glow+.14*n(p*66.),0.,1.));
   }
   col=mix(col,vec3(1.33,.994,.79),smoothstep(.21,.73,fbm(p*vec2(7.,55.)))*(1.-smoothstep(.018,.116,abs(p.y-.048))));
   `
           : region === 4
             ? `col=mix(col,col*vec3(1.26,.49,.59)+vec3(.11,.022,.075),.79);`
             : ''
   }
   ${
     river
       ? ''
       : `
   float az=atan(d.y-sun.y,d.x-sun.x);
   float beams=.56+.26*n(vec2(13.*az,4.))+.18*n(vec2(az*37.,79.));
   col+=vec3(1.,.328,.078)*(glow*glow*1.02*beams+2.4*exp(-s*23.));
   col+=vec3(1.,.67,.16)*(.128/(.033+163.*s*s)+30.*(1.-smoothstep(${river ? '.012,.014' : '.024,.026'},s)));
   `
   }
   gl_FragColor=vec4(col,1.);
 }`
  );
}

export function createLake(still, mirror, ripples) {
  return screen(
    {
      still: { value: still.texture },
      depthMap: { value: still.depthTexture },
      mirror: { value: mirror.texture },
      ripples: { value: ripples },
      tick: { value: 0 },
      sun: { value: sun },
      view: { value: new T.Vector4() },
      cache: { value: new T.Vector4() },
      reflection: { value: new T.Vector4() },
      eye: { value: 3.55 },
      detail: { value: 1 },
      boat: { value: null },
      boatView: { value: new T.Vector4() },
    },
    `
 varying vec2 uv0;
 uniform vec3 sun;
 uniform sampler2D still,depthMap,mirror,ripples,boat;
 uniform float tick,eye,detail;
 uniform vec4 view,cache,reflection,boatView;
 float wave(vec2 p){
   return texture2D(ripples,p).r-.50;
 }
 void main(){
   vec2 ray=uv0*view.xy+view.zw;
   vec2 uv=(ray-cache.zw)/cache.xy;
   vec3 col=texture2D(still,uv).rgb;
   float depth=texture2D(depthMap,uv).r;
   // Near and far planes match the camera. Compare eye space depths.
   float z=90./(900.-depth*899.9);
   float dz=-eye/min(-.00001,ray.y);
   float t=tick;
   vec3 dir=normalize(vec3(ray,-1.));
   float halo=distance(dir,sun);
   if(ray.y<0. && dz<z+.012){
     vec2 p=vec2(ray.x*dz,dz);
     vec2 a=p*vec2(.016,.079);
     vec2 velocity=vec2(.006*t,.016*t);
     float chop=wave(a*.32-velocity*.7);
     vec2 f=a+vec2(chop*.041,.025*chop);
     float r=wave(f+velocity);
     float r2=wave(f*vec2(2.6,2.0)-velocity*1.32);
     float r3=wave(f*5.5+velocity*1.62);
     vec2 N=vec2((r*.53-r2*.46+r3*.18)*.054,
        (chop*.65+r+r2*.55+r3*.32)*.207);
     N*=smoothstep(0.,.048,-ray.y)*(.58+.65*smoothstep(.014,.23,-ray.y));
     vec2 ref=(vec2(ray.x,-ray.y)+N-reflection.zw)/reflection.xy;
     vec3 reflectCol=texture2D(mirror,ref).rgb;
     if(detail>.4){
       vec2 stepY=vec2(.001,.0035+abs(r)*.012);
       reflectCol=.52*reflectCol+.24*(texture2D(mirror,ref+stepY).rgb+texture2D(mirror,ref-stepY).rgb);
     }
     vec2 boatUV=(vec2(ray.x,-ray.y)+.62*N-boatView.zw)/boatView.xy;
     vec4 wooden=texture2D(boat,boatUV);
     reflectCol=mix(reflectCol,wooden.rgb,wooden.a*.83);
     vec3 deep=mix(vec3(.065,.054,.049),vec3(.008,.038,.049),smoothstep(.025,.36,-ray.y));
     float fresnel=.39+.59*pow(1.+dir.y,3.1);
     col=mix(deep,reflectCol*vec3(.83,.88,.95),fresnel);
     vec2 light=normalize(vec3(ray.x+N.x,-ray.y+N.y,-1.)).xy-sun.xy;
     float sunpath =length(light*vec2(1.81,.20));
     float spark=pow(max(.0,r2+.53*r3+.54),6.);
     col+=vec3(1.,.402,.055)*exp(-sunpath*22.)*(.49+spark*32.);
     col+=vec3(1.,.58,.16)*max(.0,.68+r2+r3)*18.*exp(-length(light*vec2(3.,.21))*36.);
     col+=vec3(1.,.82,.47)*14.*exp(-length(light)*61.);
     vec2 bp=p-vec2(4.41+.08*sin(t*.34),15.4);
     vec2 shadow=mat2(.92,-.394,.394,.92)*bp;
     col*=1.-.94*exp(-dot(shadow*vec2(.36,.89),shadow*vec2(.36,.89)));
     col=mix(col,vec3(.025,.008,.006),.25*exp(-abs(z-dz)*.45));
   } else {
     // Screen-space contact shade from the cached depth field.
     if(z<108. && detail>.4){
       float occ=0.;
       for(int i=0;i<10;i++){
         float stepN=float(i)+.5;
         vec2 xy=vec2(cos(2.4*stepN),sin(2.4*stepN))*.00076*stepN/cache.xy;
         float d=90./(900.-texture2D(depthMap,uv+xy).r*899.9);
         occ+=smoothstep(.014,.21,z-d)*(1.-smoothstep(.5,4.2,z-d));
       }
       col*=mix(max(.4,1.-.079*occ),1.,smoothstep(83.,108.,z));
     }
     // Forward scattering washes over silhouettes nearest the sun.
     col+=vec3(1.,.405,.103)*(.086*exp(-halo*7.)+.49*exp(-halo*15.));
   }
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   gl_FragColor.rgb+=(grain-.5)*.013;
 }`
  );
}

export function makeRipples(rng) {
  const size = 256;
  const bytes = new Uint8Array(size * size);
  for (let i = 0; i < bytes.length; i++) bytes[i] = rng() * 256;
  const tex = new T.DataTexture(bytes, size, size, T.RedFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
