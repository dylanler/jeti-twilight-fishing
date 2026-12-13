uniform vec4 period;
uniform float time;
uniform vec3 sun;
uniform sampler2D skyMap, surface;
varying vec3 world;
float hash(vec2 p) {
  vec3 p3=fract(p.xyx*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float stars(vec2 pos, float cutoff) {
  vec2 id=floor(pos);
  float h=hash(id);
  vec2 p=fract(pos)-.19-.62*vec2(hash(id+312.),hash(id-72.));
  float s=length(p);
  float blink=.79+.21*sin(time*1.3+h*542.);
  return step(cutoff,h)*blink*(1.-smoothstep(.0,.054+h*h*h*.047,s)+.08*exp(-s*12.));
}
void main(){
  vec3 d=normalize(world-cameraPosition);
  float y=asin(d.y);
  float azi=atan(d.x,-d.z);
  float dist=length(d-sun);
  vec2 uv=vec2(.5+azi*.25+.006*sin(time*.036)*smoothstep(.08,.32,dist),max(y,0.)/.7625);
  uv.x=1.-abs(mod(uv.x,2.)-1.);
  vec3 c=texture2D(skyMap,uv).rgb;
  float cloud=clamp(c.r-c.b*.78,0.,1.);
  float l=dot(c,vec3(.3,.6,.1));
  vec3 gold=mix(c,vec3(.085,.155,.295),smoothstep(.64,1.16,y));
  vec3 violet=mix(vec3(1.,.352,.334),vec3(.107,.103,.32),smoothstep(-.045,.413,y))*
      (.42+.71*l)+vec3(.08,.095,.225)*l;
  violet+=vec3(.25,.074,.045)*cloud*exp(-dist*3.);
  vec3 midnight=mix(vec3(.106,.213,.365),vec3(.024,.035,.128),smoothstep(-.1,.56,y))*
      (.33+.78*l)+vec3(.108,.059,.165)*cloud;
  vec3 dawn=mix(vec3(1.,.79,.58),vec3(.186,.489,.675),smoothstep(-.06,.54,y))*(.55+.55*l);
  dawn+=vec3(.047,.085,.114)*l;
  vec3 col=gold*period.x+violet*period.y+midnight*period.z+dawn*period.w;
  // Expand the painted palette into linear light before adding the solar disc.
  float warm=period.x*smoothstep(.53,1.,col.r);
  vec3 pigment=col*col;
  col=pigment*(.54+vec3(.074,.032,.022)/max(.09,1.08-col.r))+.037*col;
  col*=mix(vec3(1.),vec3(1.09,.82,.66),warm);
  float disk=1.-smoothstep(.037,.0386,dist);
  col+=(vec3(1.,.43,.084)*(.65*exp(-dist*9.)+1.21*exp(-dist*29.))+
        vec3(8.,6.5,2.6)*disk*step(0.,cameraPosition.y))*(period.x+period.w*.65);
  float night=period.z+.5*period.y;
  vec2 star=vec2(azi,y);
  col+=vec3(.51,.72,.92)*night*smoothstep(.012,.234,y)*
       (stars(star*76.,.885)+.23*stars(star*156.,.843));
  vec2 moon=star+vec2(.135,-.212);
  float occlusion=mix(1.,smoothstep(.032,.034,length(moon-vec2(.017,.013))),period.y);
  float maria=texture2D(surface,moon*vec2(4.,2.)+.2).b;
  col+=vec3(.54,.72,1.)*night*(exp(-length(moon)*17.)*.367+
    (1.-smoothstep(.0325,.0338,length(moon)))*occlusion*(1.75+maria*1.7));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
