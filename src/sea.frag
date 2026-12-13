uniform vec3 sun,floatPos;
uniform vec4 period;
uniform float time,pulse,splashAge;
uniform sampler2D reflection,surface;
uniform mat4 projection;
varying vec3 world;
float ring(float r,float x,float w){
  return 1.-smoothstep(0.,w,abs(r-x));
}
vec3 wave(vec2 uv){
  return texture2D(surface,uv).rgb-.5;
}
void main(){
  vec2 pos=world.xz;
  vec3 ray=normalize(world-cameraPosition);
  float t=time*.37;
  float dist=length(cameraPosition-world);
  float fade=1.-smoothstep(32.,145.,dist);
  vec3 big=wave(pos*vec2(.049,.073)+vec2(t*.008,t*.021));
  vec3 mid=wave(pos*vec2(.099,.146)-vec2(t*.009,t*.041)+big.yz*.031);
  vec3 small=wave(pos*vec2(.197,.329)+vec2(-t*.017,t*.066)+mid.yz*.038);
  vec3 n=big*.72+mid*.54+small*.41;
  vec2 slope=n.yx*vec2(.244,.46);
  float night=period.z+period.y*.6;

  // Diffraction at the piles and the two sampans drawn up to the jetty.
  vec2 toPile=vec2(abs(pos.x)-1.88,pos.y-.22);
  vec2 boat=vec2(abs(pos.x)-8.,pos.y+10.27);
  boat=mat2(.86,-.51,.51,.86)*boat;
  boat.x-=clamp(boat.x,-1.83,1.83);
  float wake=abs(length(boat)-.65);
  float r=length(toPile)+small.z*.042;
  float caustic=pow(max(0.,sin(r*25.-time*2.+mid.x*1.9)),6.)*exp(-r*2.5);
  float crest=pow(max(0.,sin(wake*26.-time*2.35+mid.z*3.)),5.)*exp(-wake*2.8);
  slope+=normalize(toPile)*caustic*.115+normalize(boat+vec2(.0001))*crest*.083;

  vec2 toFloat=pos-floatPos.xz;
  float b=length(toFloat)+small.z*.04;
  float ripple=0.;
  if(abs(floatPos.y)<.4){
    float age=fract(time*.49);
    float s=splashAge;
    float sw=.028+.004*dist;
    ripple=ring(b,.16+age*1.05,sw)*(1.-age)+ring(b,.12+fract(age+.5)*1.05,sw)*(1.-fract(age+.5));
    ripple+=ring(b,.1+1.52*s,.12)*max(0.,1.-s*.65)*2.;
    ripple+=(.2+pulse)*ring(b,.22,.09);
    slope+=normalize(toFloat)*ripple*.17;
  }

  vec4 coord=projection*vec4(world,1.);
  vec2 uv=.5+.5*coord.xy/coord.w;
  float f=clamp(-ray.y,0.,1.);
  uv+=slope*vec2(.61,.87)*(.57+min(.92,f*2.55))*fade;
  uv.y=min(uv.y,.5+.5*coord.y/coord.w+.67*f);
  vec3 ref=texture2D(reflection,uv).rgb;
  vec3 haze=vec3(1.,.38,.18)*period.x+vec3(.81,.091,.21)*period.y+
            vec3(.045,.072,.165)*period.z+vec3(.93,.64,.475)*period.w;
  ref=mix(ref,haze,smoothstep(82.,175.,dist));
  // Grazing reflections give way to turquoise in the shadow of the jetty.
  float viewAngle=clamp(f-slope.y*.84,0.,1.);
  float fresnel=.095+.895*pow(1.-viewAngle,4.35);
  vec3 deep=vec3(.008,.098,.139)*period.x+vec3(.018,.045,.099)*period.y+
            vec3(.004,.026,.059)*period.z+vec3(.032,.169,.202)*period.w;
  vec3 col=mix(deep*(.79+.75*n.z),ref,fresnel);

  // The sun and moon form separate glitter paths at their actual azimuths.
  float x=ray.x-sun.x;
  float spread=.021+f*.214;
  float lane=exp(-abs(x)/spread)*fade;
  float spec=length(vec2(x,.083-f)+slope*vec2(1.64,3.1+f*7.));
  float hot=1.-smoothstep(.014,.086,spec);
  float spark=pow(max(0.,1.-abs(mid.x+big.y*.43)*4.6),6.);
  vec3 shine=vec3(1.,.348,.048)*period.x+vec3(.88,.114,.21)*period.y+vec3(.86,.522,.297)*period.w;
  col+=shine*(lane*(.17+4.4*spark)+hot*hot*3.7);
  col+=vec3(1.,.81,.47)*lane*hot*2.4*(period.x+period.w);
  col+=vec3(.35,.71,1.)*period.z*exp(-abs(ray.x+.135)/spread)*(.156+1.79*spark);
  col+=vec3(.91,.51,.19)*(caustic*.37+crest*.119)*(1.-night);
  col*=1.-.69*exp(-r*3.);
  col*=1.-smoothstep(.045,.36,ripple)*.21;
  col+=mix(vec3(1.,.71,.25),vec3(.13,.85,1.),night)*ripple*.912;
  vec2 starUV=pos*.38+vec2(.002*t,-.009*t);
  float plankton=texture2D(surface,starUV).b;
  col+=night*vec3(.03,.89,1.)*(smoothstep(.893,.99,plankton)*(.54+.51*sin(time*2.2+pos.x*6.))+caustic*.59+crest*.15+ripple*.4)*fade;
  col+=vec3(1.,.79,.47)*spark*2.7*smoothstep(.32,.5,small.b)*fade;
  gl_FragColor=vec4(max(col,vec3(0.)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
