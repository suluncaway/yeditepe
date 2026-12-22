// YEDİTEPE — bütün gölgelendiriciler (GLSL ES 3.00)
'use strict';
const SH = {};
SH.noise = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+5.1;a*=.5;}return s;}
`;
SH.light = `
uniform vec3 uEye,uSunDir,uSunCol,uSkyCol,uGndCol,uRimCol,uRimDir,uFogCol,uFogSun;uniform vec4 uFogP;
uniform vec4 uPL[10];uniform vec3 uPC[10];uniform int uNPL;uniform float uTime,uShOn;
uniform highp sampler2DShadow uShadow;uniform mat4 uShVP;
const vec2 PD[8]=vec2[8](vec2(-.33,-.79),vec2(.62,-.61),vec2(-.87,-.04),vec2(.08,.12),vec2(.93,.14),vec2(-.5,.62),vec2(.33,.83),vec2(-.1,-.35));
float shadowAt(vec3 p,vec3 n){if(uShOn<.5)return 1.;vec4 q=uShVP*vec4(p+n*.022,1.);vec3 s=q.xyz*.5+.5;if(s.x<.01||s.y<.01||s.x>.99||s.y>.99||s.z>1.)return 1.;float a=0.;float r=h21(gl_FragCoord.xy)*6.283;mat2 R=mat2(cos(r),sin(r),-sin(r),cos(r));for(int i=0;i<8;i++)a+=texture(uShadow,vec3(s.xy+R*PD[i]*.0011,s.z-.0012));return a*.125;}
vec3 envCol(vec3 d,float r){float u=d.y;vec3 c=mix(uGndCol,uSkyCol*1.25,smoothstep(-.25-r*.5,.35+r*.5,u));float hz=exp(-abs(u-.05)*(9.-6.*r));c+=uRimCol*.22*hz;float s=max(dot(d,uSunDir),0.);c+=uSunCol*(pow(s,mix(220.,6.,r))*mix(3.,.25,r));return c;}
vec3 fogIt(vec3 c,vec3 p){vec3 v=p-uEye;float d=length(v);v/=d;float f=1.-exp(-max(d-uFogP.z,0.)*uFogP.x*exp(-max(p.y,0.)*uFogP.y));float s=pow(max(dot(v,uRimDir),0.),8.);return mix(c,uFogCol+uFogSun*s,clamp(f,0.,1.)*uFogP.w);}
`;
// ------------------- karakter -------------------
SH.charVS = `#version 300 es
precision highp float;precision highp int;
layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNrm;layout(location=2)in vec4 aCol;layout(location=3)in vec4 aCol2;layout(location=4)in vec4 aMat;layout(location=5)in uvec4 aBone;layout(location=6)in vec4 aWgt;
uniform highp sampler2D uBones;uniform mat4 uVP,uWorld;uniform float uOut,uRigid,uTime,uSway;uniform vec3 uEye;
out vec3 vP,vN,vR,vRN;out vec4 vC,vC2;out vec4 vM;
void main(){vec3 p,n;
if(uRigid>.5){p=aPos;n=aNrm;}
else{vec4 r0=vec4(0),r1=vec4(0),r2=vec4(0);for(int i=0;i<4;i++){float w=aWgt[i];if(w>0.){int b=int(aBone[i]);r0+=w*texelFetch(uBones,ivec2(0,b),0);r1+=w*texelFetch(uBones,ivec2(1,b),0);r2+=w*texelFetch(uBones,ivec2(2,b),0);}}
p=vec3(dot(r0,vec4(aPos,1)),dot(r1,vec4(aPos,1)),dot(r2,vec4(aPos,1)));n=vec3(dot(r0.xyz,aNrm),dot(r1.xyz,aNrm),dot(r2.xyz,aNrm));}
if(uSway>0.){float h=max(aPos.y-.2,0.);p.x+=sin(uTime*2.2+uSway*17.)*.035*h;p.y+=abs(sin(uTime*(3.+uSway)+uSway*15.))*.045*step(.3,uSway);p.z+=cos(uTime*1.7+uSway*13.)*.03*h;}
vec4 w=uWorld*vec4(p,1);vec3 N=mat3(uWorld)*n;N=dot(N,N)<1e-10?vec3(0,1,0):normalize(N);
if(uOut>0.){float d=distance(uEye,w.xyz);w.xyz+=N*uOut*clamp(d*.17,.35,2.2)*(.35+.65*aCol.a);}
vP=w.xyz;vN=N;vR=aPos;vRN=aNrm;vC=aCol;vC2=aCol2;vM=vec4(floor(aMat.x*255.+.5),aMat.y,aMat.z,aMat.w*8.);gl_Position=uVP*w;}`;
SH.shadowFS = `#version 300 es
precision mediump float;void main(){}`;
SH.outFS = `#version 300 es
precision highp float;in vec3 vP,vN,vR,vRN;in vec4 vC,vC2,vM;uniform vec3 uOutCol;uniform vec4 uFxA;out vec4 o;
void main(){vec3 c=pow(max(vC.rgb,0.),vec3(2.2));c=mix(c*.10,uOutCol,.35);if(vM.x>16.5&&vM.x<17.5)c=pow(max(vC.rgb,0.),vec3(2.2))*1.6;if(vM.x>15.5&&vM.x<16.5)c=vec3(.03,.10,.16);if(vM.x>24.5)c=vec3(.0137,.0056,.0018);c=mix(c,uFxA.rgb,uFxA.a);o=vec4(c,0.);}`;
SH.charFS = `#version 300 es
precision highp float;precision highp int;
in vec3 vP,vN,vR,vRN;in vec4 vC,vC2,vM;out vec4 o;
uniform sampler2D uFace;uniform vec4 uFaceP;uniform vec2 uExpr;uniform vec4 uFxA,uFxB;uniform float uIsRefl,uOil;
${SH.noise}${SH.light}
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
void main(){
int pat=int(vM.x+.5);float rough=clamp(vM.y,0.,1.),spec=clamp(vM.z,0.,1.),emi=max(vM.w,0.),ps=vC2.a*8.,ao=clamp(vC.a,0.,1.);vec3 a=lin(vC.rgb),b=lin(vC2.rgb),N=normalize(vN+vec3(0.,1e-4,0.)),V=normalize(uEye-vP),R=vR;vec3 bn=vec3(0);float metal=0.,sss=0.,hair=0.;vec3 emC=vec3(0);
float wr=0.;
bool fc0=pat==2||pat==24||pat==26,ink=pat>24;if(pat==25)wr=.75;if(pat==24)pat=11;if(pat==1||pat==2){sss=uFaceP.w>1.?0.:1.;float n=vn3(R*70.);a*=.94+.12*n;float r=vn3(R*9.);a=mix(a,a*vec3(1.08,.9,.86),r*.5);bn=(vec3(vn3(R*210.),vn3(R*210.+9.),vn3(R*210.+17.))-.5)*.10;
}
else if(pat==3){float w=sin(R.x*900.)*sin(R.y*900.);a*=.96+.05*w;wr=1.;}
else if(pat==4){float s=smoothstep(.45,.55,abs(fract(R.y*ps*10.)-.5)*2.);a=mix(a,b,s);wr=1.;}
else if(pat==20){float s=smoothstep(.72,.8,abs(fract(atan(R.x,R.z+.0001)*ps*2.5)-.5)*2.);a=mix(a,b,s);wr=1.;}
else if(pat==5){vec2 q=vec2(atan(R.x,R.z)*.16+R.x*.4,R.y)*ps*10.;float s=.5*smoothstep(.45,.5,abs(fract(q.x)-.5)*2.)+.5*smoothstep(.45,.5,abs(fract(q.y)-.5)*2.);a=mix(a,b,s);wr=1.;}
else if(pat==6){vec2 q=vec2(R.x+R.z*.7,R.y+R.z*.2)*ps*9.;vec2 c=floor(q);for(int i=0;i<2;i++){vec2 cc=c;vec2 f=fract(q)-.5-(h22(cc+float(i)*9.)-.5)*.35;float an=atan(f.y,f.x),r=length(f);float pt=.24+.09*cos(an*5.+h21(cc)*6.);float fl=smoothstep(pt,pt-.05,r),ct=smoothstep(.09,.06,r);vec3 fc=h21(cc+3.)>.5?b:mix(b,vec3(.95,.85,.5),.7);a=mix(a,fc,fl);a=mix(a,vec3(.9,.6,.1),ct*fl);float lf=smoothstep(.05,.02,abs(r-.36+.05*sin(an*3.)))*step(.75,sin(an*2.+1.));a=mix(a,vec3(.05,.22,.07),lf*(1.-fl));q+=.5;c=floor(q);}wr=1.;}
else if(pat==7){vec2 q=vec2(atan(R.x,R.z)*.17*230.,R.y*150.);float k=abs(sin(q.x+sin(q.y*3.14)*1.2));a*=.72+.38*k;bn=N*0.+vec3(cos(q.x)*.25,cos(q.y*3.14)*.22,0.);a=mix(a,b,smoothstep(.9,.96,abs(fract(R.y*ps*4.)-.5)*2.)*step(.01,ps-1.01));}
else if(pat==8){float n=vn3(R*160.),m=vn3(R*45.);a*=.8+.35*m;bn=(vec3(vn3(R*160.+.4),n,vn3(R*160.+3.))-.5)*.35;}
else if(pat==9){metal=1.;float n=vn3(R*vec3(40.,300.,40.));a*=.85+.25*n;rough*=.8+.4*vn3(R*60.);}
else if(pat==10){hair=1.;float s=vn3(vec3(R.x*260.,R.y*22.,R.z*260.));a=mix(a*.62,mix(a*1.25,b,.25),s);bn=vec3(s-.5,0.,vn3(R*vec3(260.,22.,260.)+7.)-.5)*.5;}
else if(pat==11){hair=.4;float f=vn3(vec3(R.x*230.,R.y*70.,R.z*230.));float st=sin(R.y*ps*46.+vn3(R*vec3(14.,9.,14.))*7.+abs(R.x)*18.);a=mix(a,b,smoothstep(.25,.62,st)*.9);a*=.72+.5*f;bn=(vec3(f,vn3(R*150.),vn3(R*150.+4.))-.5)*.6;}
else if(pat==12){vec2 q=vec2(R.x+R.z*.6,R.y)*ps*8.;vec2 f=fract(q)-.5;float an=atan(f.y,f.x),r=length(f);float p1=smoothstep(.02,.0,abs(r-.30-.07*cos(an*8.))-.015),p2=smoothstep(.02,0.,r-.13-.05*cos(an*4.));a=mix(a,b,p1);a=mix(a,vec3(.62,.06,.03),p2);a=mix(a,b,smoothstep(.47,.49,max(abs(f.x),abs(f.y))));}
else if(pat==13){float w=sin((R.x+R.y+R.z)*700.);a*=.9+.14*w;a=mix(a,b,.35*smoothstep(.45,.8,vn3(R*11.)));wr=1.;}
else if(pat==14){float g=vn3(R*vec3(60.,7.,60.)),g2=sin(g*22.+R.y*8.);a=mix(a,b,.5+.5*g2*.6);a*=.85+.2*vn3(R*vec3(300.,20.,300.));}
else if(pat==15){vec2 q=vec2(atan(R.x,R.z)*9.+R.x*30.,R.y*52.+R.z*20.)*ps;q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-vec2(.5,.35);float r=length(f*vec2(1.,.85));a=mix(a*1.25,b,smoothstep(.28,.55,r));bn=vec3(f*smoothstep(.55,.2,r)*1.1,0.);spec=.9;rough=.3;}
else if(pat==16){float n=fbm3(vec3(R.xy*7.,R.z*7.)-vec3(0.,uTime*1.6,0.)),m=fbm3(R*vec3(18.,9.,18.)+vec3(uTime*.7,-uTime*2.4,0.));a=mix(a,b,smoothstep(.42,.72,n));float v=pow(smoothstep(.36,.0,abs(m-.5)),5.);emC=vec3(.25,.75,1.)*(pow(1.-clamp(dot(N,V),0.,.9999),2.)*1.3+v*.55)+vec3(.6,.9,1.)*pow(max(n-.5,0.)*2.4,3.)*2.;bn=(vec3(n,m,fbm3(R*11.+3.))-.5)*1.4;spec=1.;rough=.12;}
else if(pat==17){emC=a*emi;}
else if(pat==18){vec2 q=vec2(R.x+R.z*.0,R.y)*ps*10.;vec2 q2=vec2(R.z,R.y)*ps*10.;vec2 u=abs(vRN.x)>.7?q2:q;float s=mod(floor(u.x)+floor(u.y),2.);a=mix(a,b,s);wr=.5;}
else if(pat==19){vec3 q=R*ps*30.;vec3 c=floor(q);float s=0.;vec3 f=fract(q)-.5-(vec3(h31(c),h31(c+5.),h31(c+9.))-.5)*.5;s=smoothstep(.30,.22,length(f*vec3(1.,1.6,1.)));a=mix(a*(.7+.5*vn3(R*18.)),b,s);bn=f*s*1.6;}
else if(pat==21){float n=fbm3(R*9.),c=smoothstep(.035,.0,abs(fbm3(R*5.+n)-.5));a=mix(a,b,n*.6);a*=1.-.6*c;bn=(vec3(vn3(R*40.),vn3(R*40.+3.),vn3(R*40.+7.))-.5)*.45;}
else if(pat==22){vec2 q=vec2(R.x+R.z*.5,R.y)*ps*7.;float d=abs(fract(q.x)-.5)+abs(fract(q.y)-.5);float s=step(.5,fract(d*3.));vec3 c3=mix(vec3(.75,.5,.12),vec3(.03,.09,.25),step(.5,fract(floor(q.y)*.5+.1)));a=mix(a,mix(b,c3,step(.33,d)*step(d,.66)),s);a*=.85+.2*sin(R.y*800.);wr=.6;}
else if(pat==23){wr=.5;float s=vn3(R*vec3(20.,6.,20.));a*=.9+.25*s;spec=max(spec,.6);rough=min(rough,.42);}
if(fc0){vec2 u=(R.xy-uFaceP.xy)/uFaceP.z*.5+.5;if(vRN.z>.05&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec2 q=vec2(clamp((u.x+uExpr.x)*.25,uExpr.x*.25+.002,uExpr.x*.25+.248),1.-u.y);vec4 f=textureGrad(uFace,q,dFdx(u)*vec2(.25,1.),dFdy(u)*vec2(.25,1.));float m=f.a*smoothstep(.05,.3,vRN.z);vec3 fc=lin(f.rgb/max(f.a,.001));a=mix(a,fc,m);rough=mix(rough,.35,m*.5);sss*=1.-.7*m;hair*=1.-m;bn*=1.-m;emC+=fc*m*uFaceP.w*smoothstep(.25,.6,max(fc.r,fc.g));}}
if(wr>0.){vec3 q=R*vec3(15.,9.,15.);float e=.35;float n0=fbm3(q);bn+=vec3(fbm3(q+vec3(e,0,0))-n0,fbm3(q+vec3(0,e,0))-n0,fbm3(q+vec3(0,0,e))-n0)*1.7*wr;ao*=.86+.28*n0;}
float dist=distance(uEye,vP);N=normalize(N+bn*clamp(3.4/dist,.15,1.));
if(uOil>0.&&pat==1){rough=mix(rough,.18,uOil);spec=mix(spec,1.,uOil);}
// taş kesilme / buz efektleri
if(uFxB.x>0.){float n=fbm3(R*14.),c=smoothstep(.05,0.,abs(fbm3(R*7.+2.)-.5));float g=dot(a,vec3(.3,.6,.1));float k=smoothstep(uFxB.x*1.3-.3,uFxB.x*1.3-.45,n*.5+R.y*.42);a=mix(a,vec3(.36,.38,.35)*(.45+.7*n+g)*(1.-.75*c),1.-k);sss*=k;rough=mix(.95,rough,k);emC*=k;emC+=vec3(.35,1.,.3)*smoothstep(.12,.0,abs(k-.5))*2.*step(.01,uFxB.x)*step(uFxB.x,.98);}
if(uFxB.y>0.){float n=fbm3(R*11.);a=mix(a,vec3(.55,.8,.95)*(.7+.5*n),uFxB.y*.8);rough=mix(rough,.12,uFxB.y);spec=mix(spec,1.2,uFxB.y);emC+=vec3(.1,.35,.5)*pow(1.-clamp(dot(N,V),0.,.9999),2.)*uFxB.y;}
float ndl=dot(N,uSunDir),ndv=clamp(dot(N,V),0.,.9999);float sh=shadowAt(vP,normalize(vN));
float x=ndl*.5+.5;float lit=smoothstep(.46,.60,x)*.62+smoothstep(.60,.95,x)*.38;lit*=mix(1.,sh,.92);
vec3 hemi=mix(uGndCol,uSkyCol,N.y*.5+.5);
float aoc=ao*ao*.55+ao*.45;
vec3 dif=hemi*aoc+uSunCol*lit*mix(.55,1.,ao);
vec3 aoTint=mix(vec3(1.),vec3(1.12,.86,.78),sss*(1.-ao));
if(sss>0.){float tm=exp(-(x-.53)*(x-.53)*81.);dif+=uSunCol*vec3(.42,.09,.04)*tm*sss*.5*mix(.4,1.,sh);}
vec3 H=normalize(uSunDir+V);float ndh=max(dot(N,H),0.);float al=max(rough*rough,.02);float a2=al*al;float dn=ndh*ndh*(a2-1.)+1.;float D=a2/(3.1416*dn*dn);float sp=min(D*.25*(.3+.7*(1.-rough)),9.)*step(0.,ndl)*sh;
vec3 F0=mix(vec3(.045+.05*spec),a,metal);vec3 sc=uSunCol*F0*sp*spec*(metal>.5?4.:1.6);
if(hair>.0){vec3 T=normalize(vec3(0.001,1.,0.001)-N*N.y);float th=dot(T,H);float st=pow(sqrt(max(1.-th*th,0.)),70.)*smoothstep(-.2,.4,ndl);sc+=uSunCol*mix(a*2.5,vec3(.6),.3)*st*.55*hair*sh*ao;}
for(int i=0;i<uNPL;i++){vec3 l=uPL[i].xyz-vP;float d=length(l);l/=d;float at=1.-smoothstep(0.,uPL[i].w,d);at*=at;float n1=dot(N,l)*.5+.5;float q=smoothstep(.42,.68,n1);dif+=uPC[i]*q*at*ao;vec3 h2=normalize(l+V);float s2=pow(max(dot(N,h2),0.),mix(120.,10.,rough));sc+=uPC[i]*s2*at*F0*mix(9.,1.5,rough)*spec*ao;}
vec3 col=a*(1.-metal*.75)*dif*aoTint;
vec3 rf=reflect(-V,N);float fr=pow(1.-ndv,5.);col+=envCol(rf,rough)*mix(F0,vec3(1.),fr*.35*(1.-rough))*mix(.35*spec,1.35,metal)*ao;
float rim=pow(1.-ndv,2.6)*smoothstep(-.45,.45,dot(N,uRimDir));rim=smoothstep(.12,.5,rim);col+=uRimCol*rim*(.25+a*1.1)*mix(.5,1.,ao);
col+=sc+emC;if(pat!=17)col+=a*emi;
// mürekkep: düz renk, ışığa göre kalınlaşan tarama çizgisi, benek
if(ink){const vec3 W=vec3(.3,.5,.2);float E0=dot(uSunCol,W)*.62+dot(uSkyCol,W)*.6,li=dot(dif,W)/max(E0,.02);float on=pat==26?smoothstep(.6,.82,vRN.z):0.;
float dk=max(1.-smoothstep(.34,1.02,li),(1.-ao)*.85)*(1.-.8*on);dk=max(dk,smoothstep(.25,.8,-vRN.y)*.72);float EK=max(E0,.92);dk=min(dk,mix(.70,1.,smoothstep(.55,.88,E0)));
// tarama yönü yüzeye en dik düzlemden seçilir, yoksa çizgiler ağaç halkasına döner
vec3 d1=vec3(.54,.73,.42),d2=vec3(.54,.73,-.42),d3=vec3(.70,.05,.71);float q1=abs(dot(vRN,d1)),q2=abs(dot(vRN,d2)),q3=abs(dot(vRN,d3))+.12;vec3 hd=q1<q2&&q1<q3?d1:q2<q3?d2:d3,hc=normalize(cross(hd,vRN+vec3(1e-4)));hc=normalize(hc+hd*.55);
float s1=dot(R,hd)/.0128+(vn3(R*31.)-.5)*.5,s2=dot(R,hc)/.0128+(vn3(R*31.+9.)-.5)*.5;float a1=fwidth(s1),a2=fwidth(s2);
float t1=clamp(dk*.40,0.,.36)*(.72+.56*vn3(R*vec3(60.,18.,60.))),t2=clamp((dk-.62)*.62,0.,.24);float k1=smoothstep(t1+a1*.7,t1-a1*.7,abs(fract(s1)-.5))*smoothstep(.10,.26,dk),k2=smoothstep(t2+a2*.7,t2-a2*.7,abs(fract(s2)-.5))*smoothstep(.62,.72,dk);
k1=mix(k1,t1*1.7*smoothstep(.10,.26,dk),smoothstep(.32,.62,a1));k2=mix(k2,t2*1.7,smoothstep(.32,.62,a2));float kk=max(k1,k2)*.93;
vec3 q=R/.017,c=floor(q);float nk=smoothstep(.15,.09,length(fract(q)-.5-(vec3(h31(c),h31(c+5.),h31(c+9.))-.5)*.6))*step(.52,h31(c+2.))*(1.-smoothstep(.35,.8,fwidth(q.y)));kk=max(kk,nk*(.55+.3*on));
if(ps>1.5){float g=ps<2.5?atan(R.x,R.z-.008)*15.:ps<3.5?atan(R.z-.005,abs(R.x)*.743+R.y*.669-.956)*3.2:atan(abs(R.x)-.114,R.z+.012)*3.2;float ag=min(fwidth(g),.5);kk=max(kk,smoothstep(.16+ag,.16-ag,abs(fract(g)-.5))*.9);}
vec3 tn=mix(vec3(1.),dif/max(dot(dif,W),.001),.38);col=a*tn*EK*mix(.46,.70,smoothstep(.40,.50,li));col+=a*uRimCol*rim*.30+emC;col=mix(col,vec3(.0137,.0056,.0018)*(.6+E0*.4),kk);}
col=mix(col,uFxA.rgb*(1.+1.5*pow(1.-ndv,1.5)),uFxA.a);
col+=uFxB.z*vec3(1.,.72,.2)*pow(1.-ndv,1.8)*1.8;
if(uIsRefl>.5&&vP.y<uFxB.w)discard;
col=fogIt(col,vP);if(!(col.r+col.g+col.b<9e4))col=vec3(0.);o=vec4(clamp(col,0.,60.),0.);}`;
// ------------------- dünya -------------------
SH.worldVS = `#version 300 es
precision highp float;
layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNrm;layout(location=2)in vec4 aCol;layout(location=3)in vec2 aUV;layout(location=4)in vec4 aMat;layout(location=5)in vec4 aCol2;
uniform mat4 uVP,uWorld;uniform float uTime,uStorm;out vec3 vP,vN;out vec4 vC,vC2;out vec2 vU;out vec4 vM;out vec4 vS;
void main(){vec4 w=uWorld*vec4(aPos,1);vM=vec4(floor(aMat.x*255.+.5),aMat.y,aMat.z*16.,aMat.w);if(vM.x==17.){float h=aUV.y;w.x+=sin(uTime*1.7+w.y*2.+vM.w*20.)*.06*h;w.z+=sin(uTime*2.3+w.x*1.3+vM.w*30.)*.12*h;}if(vM.x==12.&&uStorm>0.){float k=smoothstep(-4.,-16.,w.z)*(1.-smoothstep(-120.,-185.,w.z));w.y+=uStorm*k*(sin(w.x*.16+uTime*1.1+w.z*.05)*1.1+sin(w.z*.24+uTime*1.5+w.x*.07)*.9+sin(w.x*.45-uTime*1.9+w.z*.3)*.35);}vP=w.xyz;vN=mat3(uWorld)*aNrm;vC=aCol;vC2=aCol2;vU=aUV;gl_Position=uVP*w;vS=gl_Position;}`;
SH.worldFS = `#version 300 es
precision highp float;precision highp int;
in vec3 vP,vN;in vec4 vC,vC2;in vec2 vU;in vec4 vM;in vec4 vS;out vec4 o;
uniform sampler2D uRefl,uSign;uniform float uReflOn,uWet,uClipY,uIsRefl,uWaterH,uCoc;uniform vec4 uBlob[2];uniform vec3 uWaterCol,uWaterDeep;uniform float uSnow;uniform float uStorm;uniform float uFar;
${SH.noise}${SH.light}
vec3 lin(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec4 brick(vec2 u,vec2 s,float m){vec2 q=u/s;q.x+=.5*mod(floor(q.y),2.);vec2 c=floor(q),f=fract(q);vec2 d=min(f,1.-f)*s;float e=smoothstep(m*.4,m,min(d.x,d.y));return vec4(c,e,h21(c));}
vec3 wnorm(vec2 p,float t,float s){vec2 e=vec2(.06,0.);
#define WH(q) (fbm2(q*vec2(.55,1.3)+vec2(t*.35,t*.5))*1.4+vn2(q*vec2(3.,5.)-vec2(t*.9,t*.4))*.28)
float h=WH(p),hx=WH(p+e.xy),hz=WH(p+e.yx);return normalize(vec3(-(hx-h)/e.x*s,1.,-(hz-h)/e.x*s));}
void main(){
if(uIsRefl>.5&&vP.y<uClipY)discard;
int m=int(vM.x+.5);float rough=vM.y,emi=vM.z,seed=vM.w;vec3 a=lin(vC.rgb),b=lin(vC2.rgb),N=normalize(vN),V=normalize(uEye-vP);float ao=clamp(vC.a,0.,1.),spec=.12,refl=0.,dist=distance(uEye,vP);vec3 em=vec3(0);vec2 u=vU;float bmp=0.;
float lod=clamp(1.-dist/70.,0.,1.);
if(m==12){ // su
 float t=uTime;vec2 wp=vP.xz;float st=mix(.10,.34,uStorm);vec3 n=wnorm(wp,t,st*mix(.5,1.,lod));
 float ndv=clamp(dot(n,V),0.,.9999);float fr=.03+.97*pow(1.-ndv,5.);fr=clamp(fr*1.1,0.,1.);
 vec2 s=vS.xy/vS.w*.5+.5;vec2 df=n.xz*vec2(.055,.16)*mix(.6,1.6,uStorm);vec3 r;
 if(uReflOn>.5){r=vec3(0);for(int i=0;i<4;i++){r+=textureLod(uRefl,clamp(s+df+vec2(0.,(float(i)-1.)*.012),.002,.998),1.+float(i)*.6).rgb;}r*=.25;}else r=envCol(reflect(-V,n),.2);
 vec3 deep=mix(uWaterDeep,uWaterCol,smoothstep(.45,.9,fbm2(wp*.4+t*.1)));vec3 h=normalize(V+uRimDir);float gl=pow(max(dot(n,h),0.),200.)*10.;vec3 c=mix(deep*(uSkyCol+uSunCol*.25),r,fr)+uRimCol*gl*.5;
 float foam=smoothstep(.62,.8,fbm2(wp*vec2(.5,1.4)+vec2(t*.5,t*.2)))*uStorm;c=mix(c,vec3(.55,.65,.7)*(uSkyCol+uSunCol*.4),foam*.6);
 o=vec4(max(fogIt(c,vP),0.),uCoc*smoothstep(6.,40.,dist));return;}
if(m==1){vec4 k=brick(u,vec2(.95,.42)*(seed>.5?1.6:1.),.02);float n=fbm2(u*3.+k.xy*3.);a*=(.68+.5*k.w)*(.75+.5*n);a=mix(a*.38,a,k.z);bmp=1.;a=mix(a,b,smoothstep(.55,.85,fbm2(u*.7+9.))*.5);}
else if(m==2){vec4 k=brick(u,vec2(.24,.075),.009);a*=(.6+.7*k.w)*(.8+.4*vn2(u*30.));a=mix(vec3(.32,.29,.25)*.6,a,mix(.8,k.z,lod));}
else if(m==3){ // cephe + pencereler
 vec2 cs=vec2(1.7,2.9);vec2 q=u/cs;vec2 c=floor(q),f=(fract(q)-.5)*cs;a*=.78+.4*fbm2(u*1.3+seed*50.);a*=mix(1.,.72,smoothstep(.5,0.,fract(q.y))*.4);
 vec2 d=abs(f-vec2(0.,.12))-vec2(.42,.78);float w=max(d.x,d.y);float fr=smoothstep(.16,.13,w),in1=smoothstep(.02,-.02,w);a=mix(a,b,fr*(1.-in1));a*=1.-.5*smoothstep(.0,.1,-f.y-.95)*step(-f.y,1.12)*step(abs(f.x),.62);
 float r=h21(c+seed*77.);float on=step(1.-emi*.12,r);vec3 wc=mix(vec3(1.,.62,.25),vec3(1.,.85,.6),h21(c+4.));wc=mix(wc,vec3(.45,.65,1.),step(.9,h21(c+8.)));
 float mul=step(.03,abs(f.x))*step(.025,abs(f.y-.35));float cur=.55+.45*sin(f.x*24.+h21(c)*9.);vec3 gl=mix(vec3(.02,.03,.045),uSkyCol*.35,.5);a=mix(a,gl,in1);rough=mix(rough,.12,in1);spec=mix(spec,.9,in1);
 em+=wc*in1*on*mul*(.8+1.2*h21(c+2.))*mix(1.,cur,.5)*1.5;a=mix(a,b*.7,in1*(1.-mul));
 float cor=step(.955,fract(q.y));a=mix(a,b,cor*.8);}
else if(m==4){vec2 q=u*vec2(4.6,3.2);float r=abs(sin(q.x*3.1416));float s=fract(q.y);a*=(.55+.5*r)*(.65+.45*s)*(.75+.5*h21(floor(q)));}
else if(m==5){float pw=.16;float c=floor(u.x/pw);float f=fract(u.x/pw);float g=vn2(vec2(u.x*40.,u.y*1.8+c*9.));a*=(.65+.6*h11(c+seed*9.))*(.72+.5*g);a*=mix(.3,1.,smoothstep(0.,.05,min(f,1.-f)));spec=.35;}
else if(m==6){ // parke taşı zemin
 vec2 q=vP.xz*vec2(3.4,3.4);q.x+=.5*mod(floor(q.y),2.)+.12*sin(q.y*1.7);vec2 c=floor(q),f=fract(q)-.5;float d=max(abs(f.x),abs(f.y));float r=h21(c);float jt=smoothstep(.5,.40,d+.03*vn2(q*6.));a*=(.62+.55*r)*(.8+.4*vn2(vP.xz*14.));a*=mix(.32,1.,jt);vec2 nn=f*smoothstep(.25,.5,d)*.9+(h22(c)-.5)*.10;N=normalize(N+vec3(nn.x,0.,nn.y));float pd=smoothstep(.44,.62,fbm2(vP.xz*.55+3.));refl=uWet*mix(.35*jt,1.,pd);N=normalize(mix(N,vec3(0,1,0),pd*uWet));a*=mix(1.,.45,uWet);spec=mix(.2,1.,uWet);rough=mix(rough,.1,uWet*pd);}
else if(m==7){ // büyük taş/mermer zemin
 vec2 q=vP.xz/vec2(1.25,1.25);vec2 c=floor(q),f=fract(q);vec2 d=min(f,1.-f);float j=smoothstep(.004,.018,min(d.x,d.y));float vn=fbm2(vP.xz*1.6+c*3.7);float ve=smoothstep(.06,0.,abs(vn-.5));a*=(.78+.3*h21(c))*(.82+.35*vn);a=mix(a,b,ve*.35);a*=mix(.35,1.,j);float pd=smoothstep(.40,.65,fbm2(vP.xz*.5+7.));refl=uWet*mix(.45,1.,pd)*j;a*=mix(1.,.6,uWet);spec=.8;rough=mix(.45,.08,uWet);N=normalize(N+vec3(vn2(vP.xz*8.)-.5,0.,vn2(vP.xz*8.+5.)-.5)*.05*(1.-pd));}
else if(m==23){float pw=.15;float c=floor(vP.z/pw),f=fract(vP.z/pw);float g=vn2(vec2(vP.x*1.8+c*9.,vP.z*40.));a*=(.65+.6*h11(c*1.7+3.))*(.7+.5*g);a*=mix(.25,1.,smoothstep(0.,.07,min(f,1.-f)));float pd=smoothstep(.36,.62,fbm2(vP.xz*vec2(.4,.8)+3.));refl=uWet*mix(.4,1.,pd);a*=.55;spec=1.;rough=mix(.3,.06,pd);N=normalize(N+vec3(vn2(vP.xz*9.+uTime*2.)-.5,0.,vn2(vP.xz*9.-uTime*2.)-.5)*.10*pd);}
else if(m==8){float r=abs(sin(u.x*3.14159));a*=.62+.45*smoothstep(0.,.25,r);a*=.82+.3*fbm2(u*4.);spec=.5;rough=.45;}
else if(m==9){a*=.85+.3*vn2(u*vec2(4.,60.));spec=1.;rough=max(rough,.2);}
else if(m==10){em=a*emi;a*=.2;}
else if(m==11){vec2 q=u*vec2(2.2,2.2);vec2 f=fract(q)-.5;float d=abs(f.x)+abs(f.y);float s=step(.5,fract(d*4.));vec3 c3=mix(vec3(.72,.42,.09),vec3(.02,.06,.2),step(.5,fract(floor(q.y)*.5+.1)));a=mix(a,mix(b,c3,step(.3,d)*step(d,.6)),s*.85);float ed=step(.42,abs(fract(u.x*.5)-.5));a=mix(a,b,ed*.6);a*=.8+.25*sin(u.y*420.)*lod;}
else if(m==13){vec4 t=texture(uSign,u);a=t.rgb*t.rgb;float fl=seed>.9?step(.12,fract(sin(floor(uTime*13.)*91.7)*4e3))*.8+.2:1.;em=a*emi*fl;a*=.35;if(t.a<.05&&rough>.8)discard;}
else if(m==14){float n=fbm2(u*7.+seed*30.);a*=.45+1.1*n;a=mix(a,b,smoothstep(.55,.75,n)*.6);bmp=.7;}
else if(m==15){vec2 q=u*1.6;vec2 f=fract(q)-.5;float an=atan(f.y,f.x),r=length(f);float p1=smoothstep(.02,.0,abs(r-.32-.08*cos(an*8.))-.02),p2=smoothstep(.02,0.,r-.12-.05*cos(an*4.)),p3=smoothstep(.02,0.,abs(abs(f.x)-abs(f.y))-.015)*step(.2,r);vec3 c=mix(a,b,max(p1,p3*.8));c=mix(c,vec3(.55,.05,.025),p2);c=mix(c,vec3(.02,.33,.36),smoothstep(.46,.48,max(abs(f.x),abs(f.y))));a=c;spec=1.;rough=.12;}
else if(m==16){ // uzak şehir: pencere ışıkları
 vec2 cs=vec2(1.3,1.6);vec2 c=floor(u/cs),f=fract(u/cs);float w=step(.28,f.x)*step(f.x,.72)*step(.3,f.y)*step(f.y,.75);float r=h21(c+seed*91.);float on=step(1.-emi*.1,r);a*=.8+.35*h11(seed*77.);vec3 wc=mix(vec3(1.,.55,.2),vec3(1.,.86,.62),h21(c+2.));em=wc*w*on*(.5+1.2*h21(c+5.));a=mix(a,a*.3,w);}
else if(m==17){a*=.8+.3*vn2(u*30.);float s=abs(dot(N,V));a*=.8+.3*s;}
else if(m==18){ // Kapalıçarşı kemer nakışı
 vec2 q=u*vec2(1.6,1.6);vec2 f=fract(q)-.5;float an=atan(f.y,f.x),r=length(f);float p1=smoothstep(.02,0.,abs(r-.3-.1*cos(an*6.))-.022),p2=smoothstep(.02,0.,r-.1-.05*cos(an*6.));vec3 bl=vec3(.03,.10,.30),rd=vec3(.42,.05,.03);a=mix(a,rd,p1);a=mix(a,bl,p2);a=mix(a,b,smoothstep(.47,.485,abs(f.y)));a*=.86+.2*fbm2(u*5.);}
else if(m==19){ // kar
 a*=.93+.1*fbm2(vP.xz*2.);float sp=step(.985,h21(floor(vP.xz*70.)))*lod;em=vec3(sp)*.35*max(dot(uSunDir,V)+.6,0.);N=normalize(N+vec3(fbm2(vP.xz*2.5)-.5,0.,fbm2(vP.xz*2.5+9.)-.5)*.55);rough=.9;}
else if(m==20){a*=.75+.5*fbm2(u*2.+seed*20.);bmp=.5;}
else if(m==21){ // renkli mozaik cam lamba
 vec2 q=u*vec2(9.,7.);vec2 c=floor(q),f=fract(q)-.5;float r=h21(c+seed*31.);vec3 k=r<.25?vec3(1.,.12,.05):r<.5?vec3(.05,.35,1.):r<.72?vec3(1.,.62,.08):r<.86?vec3(.05,.8,.55):vec3(.9,.9,.8);float g=smoothstep(.5,.38,max(abs(f.x),abs(f.y)));em=k*g*emi*(.7+.6*r);a=k*.1;}
else if(m==22){a*=.9;em=a*emi*.25;}
if(bmp>0.&&lod>0.){float e=.02;float n0=vn2(u*22.);N=normalize(N+vec3(vn2(u*22.+vec2(e*22.,0.))-n0,vn2(u*22.+vec2(0.,e*22.))-n0,0.)*bmp*1.1*lod);}
if(vC2.a>.004)em+=a*vC2.a*7.*vec3(1.,.70,.40)*(.28+.72*exp(-max(u.y,0.)*.055));
if(uSnow>0.&&m!=19&&m!=10&&m!=13&&m!=21){float s=smoothstep(.45,.72,N.y+.25*(fbm2(vP.xz*3.+vP.y)-.5))*uSnow;a=mix(a,vec3(.82,.88,.98),s);rough=mix(rough,.9,s);em*=1.-s;}
float ndl=dot(N,uSunDir);float sh=dist<26.?shadowAt(vP,N):1.;float lit=max(ndl,0.)*sh*mix(1.,uFar,smoothstep(14.,70.,dist));
vec3 hemi=mix(uGndCol,uSkyCol,N.y*.5+.5);vec3 dif=hemi*ao+uSunCol*lit*mix(.6,1.,ao);if(uFar<1.)dif+=uRimCol*max(dot(N,uRimDir),0.)*.35*smoothstep(14.,70.,dist);
vec3 H=normalize(uSunDir+V);float sp=pow(max(dot(N,H),0.),mix(200.,8.,rough))*lit*spec*mix(3.,.25,rough);vec3 sc=uSunCol*sp;
for(int i=0;i<uNPL;i++){vec3 l=uPL[i].xyz-vP;float d=length(l);l/=d;float at=1.-smoothstep(0.,uPL[i].w,d);at*=at;dif+=uPC[i]*max(dot(N,l)*.8+.2,0.)*at*ao;vec3 h2=normalize(l+V);sc+=uPC[i]*pow(max(dot(N,h2),0.),mix(160.,8.,rough))*at*spec*mix(1.6,.15,rough);}
if(N.y>.6&&vP.y<.08&&vP.y>-.08){for(int i=0;i<2;i++){vec2 d=(vP.xz-uBlob[i].xy)/vec2(.46,.34);dif*=1.-uBlob[i].z*.72*exp(-dot(d,d)*1.3);}}
vec3 c=a*dif+sc+em;float ndv=clamp(dot(N,V),0.,.9999);
if(refl>0.&&uReflOn>.5&&N.y>.7&&uIsRefl<.5){vec2 s=vS.xy/vS.w*.5+.5;vec2 q=clamp(s+N.xz*vec2(.10,.22),.002,.998);float fr=.10+.9*pow(1.-ndv,3.5);vec3 r=mix(textureLod(uRefl,q,1.).rgb,textureLod(uRefl,q,3.4).rgb,clamp(rough*2.+.15,0.,1.));c=mix(c,r,clamp(fr*refl*1.35,0.,.92));}
else if(m==3||m==9){c+=envCol(reflect(-V,N),rough)*(.04+.5*pow(1.-ndv,5.))*spec;}
c=fogIt(c,vP);if(!(c.r+c.g+c.b<9e4))c=vec3(0.);o=vec4(clamp(c,0.,60.),uCoc*smoothstep(4.,34.,dist-6.));}`;
// ------------------- gökyüzü -------------------
SH.fsVS = `#version 300 es
precision highp float;out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,.99999,1.);}`;
SH.skyFS = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform mat4 uIVP;uniform vec3 uEye,uTop,uHor,uLow,uSunDir,uSunC,uCloudC,uCloudD;uniform vec4 uSkyP;uniform float uTime,uCoc,uFlash;
${SH.noise}
void main(){vec4 p=uIVP*vec4(u*2.-1.,1.,1.);vec3 d=normalize(p.xyz/p.w-uEye);float y=d.y;vec3 c=mix(uHor,uTop,pow(clamp(y*1.35,0.,1.),.62));c=mix(c,uLow,smoothstep(0.,-.25,y));
float s=max(dot(d,uSunDir),0.);float moon=uSkyP.w;
if(y>-.02){
 if(uSkyP.y>0.){vec2 q=vec2(atan(d.z,d.x),asin(clamp(y,-1.,1.)))*90.;vec2 i=floor(q);vec2 h=h22(i);float st=smoothstep(.12,.0,length(fract(q)-.2-h*.6))*step(.86,h21(i+7.));c+=st*uSkyP.y*(.4+.8*h.x)*(.75+.25*sin(uTime*3.*h.y+h.x*40.))*smoothstep(0.,.25,y);}
 float cv=uSkyP.x;vec2 q=d.xz/(y+.13)*.85;float t=uTime*uSkyP.z;float n=fbm2(q+vec2(t,0.));n=fbm2(q*1.3+n*1.4+vec2(t*1.4,3.));float dn=smoothstep(1.-cv,1.35-cv*.75,n+.12);float ed=smoothstep(1.-cv,1.12-cv,n+.12)-dn;
 if(moon<.5){c+=uSunC*(pow(s,900.)*18.+pow(s,60.)*.55+pow(s,7.)*.20);}
 else{vec3 r=normalize(cross(vec3(0,1,0),uSunDir));vec3 v=cross(uSunDir,r);vec2 mq=vec2(dot(d,r),dot(d,v))/.062;float ml=length(mq);float disc=smoothstep(1.,.965,ml)*step(0.,dot(d,uSunDir));float cr=fbm2(mq*2.4+4.)*.55+.55;c=mix(c,uSunC*(1.7*cr),disc);c+=uSunC*(exp(-max(ml-1.,0.)*1.1)*.20+exp(-max(ml-1.,0.)*.22)*.07);}
 vec3 cc=mix(uCloudD,uCloudC,smoothstep(.2,1.,ed*1.6+pow(s,3.)*.8+.15));cc+=uSunC*ed*pow(s,4.)*1.3;cc+=uFlash*vec3(.7,.8,1.)*(.4+n*1.6);c=mix(c,cc,dn*smoothstep(0.,.16,y)*.94);}
o=vec4(max(c,0.),uCoc*.6);}`;
// ------------------- parçacık -------------------
SH.partVS = `#version 300 es
precision highp float;layout(location=0)in vec4 iP;layout(location=1)in vec4 iC;layout(location=2)in vec4 iV;uniform mat4 uVP;uniform vec3 uCR,uCU,uEye;out vec2 u;out vec4 c;flat out float ty;out float sd;out vec3 vP;
void main(){vec2 q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);u=q;float s=iP.w;vec3 R=uCR,U=uCU;float r=iV.x;vec2 k=vec2(cos(r),sin(r));vec3 X=R*k.x+U*k.y,Y=-R*k.y+U*k.x;ty=floor(iV.y+.5);if(ty==3.){X=vec3(1,0,0);Y=vec3(0,0,1);}
vec3 p=iP.xyz+X*q.x*s*iV.z+Y*q.y*s;c=iC;sd=iV.w;vP=p;gl_Position=uVP*vec4(p,1);}`;
SH.partFS = `#version 300 es
precision highp float;in vec2 u;in vec4 c;flat in float ty;in float sd;in vec3 vP;out vec4 o;uniform float uTime;
${SH.noise}
void main(){float r=length(u),a=0.;vec3 k=c.rgb;float add=1.;
if(ty==0.){a=pow(max(1.-r,0.),2.2);k*=1.+2.5*pow(max(1.-r*2.,0.),2.);} // kıvılcım
else if(ty==1.){float n=fbm2(u*1.7+sd*17.+vec2(0.,-uTime*.25));a=smoothstep(1.,.15,r+(n-.5)*.95)*.8;k*=.55+.9*n;add=0.;} // duman
else if(ty==2.||ty==3.){float w=.10+.06*sd;a=smoothstep(w,0.,abs(r-.86))+.25*smoothstep(.86,.5,r)*0.;a*=.7+.6*vn2(vec2(atan(u.y,u.x)*4.,sd*9.));} // halka
else if(ty==4.){float an=atan(u.y,u.x);float st=pow(abs(cos(an*(3.+floor(sd*3.))+sd*6.)),14.);a=pow(max(1.-r,0.),1.2)*st*1.5+pow(max(1.-r*2.4,0.),1.5)*2.;} // vuruş yıldızı
else if(ty==5.){vec2 q=u*vec2(1.,2.6);a=smoothstep(1.,.75,length(q));k*=.8+.3*u.x;add=0.;} // susam/yaprak/tüy
else if(ty==6.){a=smoothstep(1.,.0,abs(u.x))*smoothstep(1.,.6,abs(u.y))*.6;} // yağmur
else if(ty==7.){a=smoothstep(1.,.3,r);add=.0;k*=1.1;} // kar/damla
else if(ty==8.){float n=fbm2(vec2(u.x*2.2,u.y*1.4-uTime*2.2)+sd*20.);float f=smoothstep(1.,.2,length(u*vec2(1.25+u.y*.6,.95)+vec2(0.,.12))+(n-.5)*1.2);a=f;k=mix(k*vec3(1.,.35,.15),k*vec3(1.6,1.3,.8),smoothstep(.3,.9,f*n*1.8));} // alev
else if(ty==9.){float x=u.x+(vn2(vec2(u.y*4.+sd*30.,floor(uTime*30.)))-.5)*1.1;a=smoothstep(.16,.0,abs(x))*smoothstep(1.,.7,abs(u.y));a+=smoothstep(.9,0.,abs(x))*.18*smoothstep(1.,.3,abs(u.y));k*=2.;} // yıldırım
else if(ty==10.){vec2 q=abs(u);a=smoothstep(.9,.8,q.x+q.y)*(.55+.6*step(u.x*.4,u.y));add=.3;} // buz/kristal
else if(ty==11.){float d=abs(u.y);a=smoothstep(1.,0.,d)*smoothstep(1.,.1,abs(u.x))*(.7+.5*smoothstep(.25,.0,d));} // çizgi
else if(ty==12.){vec2 q=u;q.y+=.2;float h=smoothstep(.02,-.02,length(q*vec2(1.2,1.)-vec2(0.,-.35))-.38);float st=smoothstep(.02,-.02,abs(q.x-.27)-.07)*step(-.4,q.y)*step(q.y,.8);a=max(h,st);add=.4;} // nota
else if(ty==13.){float an=atan(u.x,u.y);float w=smoothstep(.55,.0,r-.45);a=w*(.25+.75*pow(vn2(vec2(an*3.+uTime*4.,sd*9.+r*2.)),1.2));} // aura
else if(ty==14.){float g=smoothstep(1.,.0,r);a=g*g;add=0.;} // yumuşak karartma
a*=c.a;if(!(a>.003))discard;o=vec4(k*a,a*(1.-add));}`;
SH.trailVS = `#version 300 es
precision highp float;layout(location=0)in vec3 p;layout(location=1)in vec4 t;uniform mat4 uVP;out vec4 v0;void main(){v0=t;gl_Position=uVP*vec4(p,1);}`;
SH.trailFS = `#version 300 es
precision highp float;in vec4 v0;out vec4 o;uniform vec3 uC;uniform float uTime;
${SH.noise}
void main(){vec4 v=clamp(v0,0.,1.);float e=smoothstep(0.,.2,v.y);float n=vn2(vec2(v.x*7.,v.y*16.+v.z*3.));float a=pow(v.x,1.4)*e*(.4+.9*n)*(.35+.65*smoothstep(.55,1.,v.y));float core=smoothstep(.86,1.,v.y)*pow(v.x,1.2);o=vec4((uC*a*1.7+vec3(1.)*core*1.3)*v.w,a*.18*v.w);}`;
// ------------------- son işlem -------------------
SH.downFS = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float uFirst;
void main(){vec4 a=texture(t,u+px*vec2(-1,-1)),b=texture(t,u+px*vec2(1,-1)),c=texture(t,u+px*vec2(-1,1)),d=texture(t,u+px*vec2(1,1)),e=texture(t,u);vec4 s=(a+b+c+d)*.18+e*.28;if(uFirst>.5){float l=max(s.r,max(s.g,s.b));s.rgb*=min(1.,30./max(l,.001));if(!(l<9e4))s=vec4(0.);}o=s;}`;
SH.upFS = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t,t2;uniform vec2 px;uniform float k;
void main(){vec4 s=texture(t,u)*4.;s+=(texture(t,u+px*vec2(1,0))+texture(t,u-px*vec2(1,0))+texture(t,u+px*vec2(0,1))+texture(t,u-px*vec2(0,1)))*2.;s+=texture(t,u+px)+texture(t,u-px)+texture(t,u+px*vec2(1,-1))+texture(t,u+px*vec2(-1,1));o=mix(texture(t2,u),s/16.,k);}`;
SH.rayFS = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;uniform vec2 sun;uniform float k;
void main(){vec2 d=(sun-u)/28.*.9;vec2 p=u;vec3 s=vec3(0);float w=1.,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);p+=d*j;for(int i=0;i<28;i++){vec3 c=texture(t,p).rgb;float l=max(c.r,max(c.g,c.b));s+=c*smoothstep(.8,2.5,l)*w;w*=.955;p+=d;}o=vec4(min(s/28.,vec3(4.))*k,1.);}`;
SH.compFS = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t,tB,tD,tR;uniform vec2 px;uniform vec4 uG1,uG2,uG3;uniform vec3 uTintS,uTintH;uniform float uTime,uAsp;uniform vec4 uImp;uniform vec3 uImpC;uniform vec4 uRad;
${SH.noise}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 samp(vec2 q){vec4 c=texture(t,q);vec4 d=texture(tD,q);float k=smoothstep(.05,.9,min(c.a,1.));return mix(c.rgb,d.rgb,k);}
void main(){vec2 q=u;vec2 cd=q-uRad.xy;float rl=length(cd*vec2(uAsp,1.));vec3 c;
float ca=uG1.w*(.3+rl*1.4)+uRad.z*.018;
if(uRad.z>.01){c=vec3(0);float j=h21(gl_FragCoord.xy)/9.;for(int i=0;i<9;i++){float f=1.-uRad.z*.16*rl*(float(i)/9.+j);vec2 p=uRad.xy+cd*f;c+=vec3(samp(p+cd*ca*.4).r,samp(p).g,samp(p-cd*ca*.4).b);}c/=9.;}
else if(ca>.0004){c=vec3(samp(q+cd*ca).r,samp(q).g,samp(q-cd*ca).b);}else c=samp(q);
vec3 bl=texture(tB,q).rgb;c=mix(c,bl,uG1.x*.26)+max(bl-.8,0.)*uG1.x*.85;c+=texture(tR,q).rgb*uG1.y;
c*=uG2.x;float vg=smoothstep(1.35,.22,length((q-.5)*vec2(1.05,1.25))*uG2.w*1.15);c*=mix(.32,1.,vg);
c=aces(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uG2.y);c=(c-.5)*uG2.z+.5;c=max(c,0.);c=mix(c*uTintS,c*uTintH,smoothstep(0.,.75,l));
if(uImp.x>0.){float an=atan(cd.y,cd.x*uAsp);float sp=vn2(vec2(an*26.,floor(uTime*24.)*7.));float ln=smoothstep(.62,.95,sp)*smoothstep(.38,.95,rl);c=mix(c,mix(uImpC,vec3(1),ln*.5),ln*uImp.x);}
if(uImp.y>0.){float b=step(.30,l+(vn2(gl_FragCoord.xy*.35)-.5)*.12);vec3 k=mix(uImpC*.16,vec3(1.,.98,.93),b);c=mix(c,uImp.w>.5?mix(vec3(1.,.98,.93),uImpC*.16,b):k,uImp.y);}
c=mix(c,vec3(1.),uImp.z);c=mix(c,vec3(0.),uRad.w);
c=pow(c,vec3(1./2.2));c+=(h21(gl_FragCoord.xy+fract(uTime)*311.)-.5)*uG3.x;o=vec4(c,1.);}`;
SH.blitFS = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;void main(){o=texture(t,u);}`;
