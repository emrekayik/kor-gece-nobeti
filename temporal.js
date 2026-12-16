// Reproject the last linear HDR image. Reject disocclusions, then clamp
// history to the current neighbourhood before blending.
export const temporal = `
varying vec2 coord;
uniform sampler2D colorMap,depthMap,history;
uniform mat4 inverseP,reproject,projection;
uniform vec2 pixel;
uniform float valid,blurScale;
vec3 positionAt(vec2 uv){
 vec4 p=inverseP*vec4(uv*2.-1.,texture2D(depthMap,uv).x*2.-1.,1.);
 return p.xyz/p.w;
}
void main(){
 vec4 raw=texture2D(colorMap,coord);
 vec3 p=positionAt(coord),n=normalize(cross(dFdx(p),dFdy(p)));
 vec3 c=raw.rgb;
 if(raw.a>.35&&raw.a<.55&&p.z> -21.){
 vec3 ray=reflect(normalize(p),n);
 for(int i=1;i<=16;i++){
 float f=float(i);
 vec3 march=p+ray*(.052*f+.027*f*f);
 vec4 pp=projection*vec4(march,1.);
 vec2 uv=pp.xy/pp.w*.5+.5;
 if(pp.w<=0.||any(greaterThan(abs(uv-.5),vec2(.5))))break;
 float dz=positionAt(uv).z-march.z;
 if(dz>0.&&dz<.09+.035*f){
 float edge=1.-smoothstep(.34,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
 c=mix(c,texture2D(colorMap,uv).rgb,.27*edge*(1.-f/18.));break;
 }
 }
 }
 vec4 prior=reproject*vec4(p,1.);
 vec2 uv=prior.xy/prior.w*.5+.5;
 if(valid>.5&&prior.w>0.&&all(lessThan(abs(uv-.5),vec2(.5)))){
 vec4 last=texture2D(history,uv);
 vec3 lo=c,hi=c;
 for(int i=0;i<4;i++){
 vec2 dir=(i<2?vec2(pixel.x,0.):vec2(0.,pixel.y))*(i%2==0?1.:-1.);
 vec3 tap=texture2D(colorMap,coord+dir).rgb;
 lo=min(lo,tap);hi=max(hi,tap);
 }
 if(abs(last.a-prior.w)<.035*prior.w)c=mix(c,clamp(last.rgb,lo,hi),.68);
 vec2 velocity=clamp((coord-uv)*blurScale,vec2(-.012),vec2(.012));
 if(length(velocity)>pixel.x*1.4){
 vec3 streak=vec3(0.);
 for(int i=1;i<=4;i++)streak+=texture2D(colorMap,coord-velocity*float(i)*.25).rgb;
 c=mix(c,streak*.25,.36);
 }
 }
 gl_FragColor=vec4(c,-p.z);
}`;
