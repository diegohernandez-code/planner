/* Atleta 3D. Malla derivada de MakeHuman (CC0). Los huesos se mueven con poses en metros: y arriba, z al frente, x a la izquierda. */
window.Atleta=async function(canvas,{quieto=false,aviso=()=>{}}={}){
async function baja(u,f){const r=await fetch(u);if(!r.ok)throw Error(u);const l=r.body.getReader(),p=[];let n=0;for(;;){const{done,value}=await l.read();if(done)break;p.push(value);n+=value.length;f(n)}return new TextDecoder().decode(await new Blob(p).arrayBuffer())}
const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=()=>new T.Quaternion(),rad=Math.PI/180;
const D=JSON.parse(await baja('atleta.json',aviso)),q=D.q;
const bin=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
const R=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const E=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,40);

/* ---- luz de estudio: paneles suaves reflejados en piel y ropa ---- */
const estudio=new T.Scene();{const p=(w,h,x,y,z,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,1,0);estudio.add(m)};
 estudio.background=new T.Color('#1b1d26');p(5,4,-4,5,4,'#fff6ea',5);p(2,6,6,2,-1,'#ffffff',5);p(2,6,-6,2,-3,'#ffffff',4);p(7,2,0,7,-1,'#ffffff',3);p(8,8,0,-5,0,'#555a6e',.6)}
const pm=new T.PMREMGenerator(R);E.environment=pm.fromScene(estudio,.04).texture;
const sol=new T.DirectionalLight('#fff1e0',2.4);sol.position.set(-2.4,4.6,3.2);sol.castShadow=true;sol.shadow.mapSize.set(1024,1024);sol.shadow.radius=7;sol.shadow.bias=-.0006;sol.shadow.normalBias=.012;Object.assign(sol.shadow.camera,{left:-1.9,right:1.9,top:2.4,bottom:-1.6,near:1,far:11});sol.target.position.set(0,.7,0);E.add(sol,sol.target);
const c1=new T.DirectionalLight('#fff',4),c2=new T.DirectionalLight('#fff',3.6);c1.position.set(3.4,2.2,-3);c2.position.set(-3.6,1.6,-2.6);E.add(c1,c2,new T.HemisphereLight('#ffffff','#8a6a5a',.55));

/* ---- esqueleto ---- */
const hue=D.bones.map(b=>{const o=new T.Bone();o.name=b.n;o.h=V(...b.h);o.t=V(...b.t);return o}),H={};hue.forEach((o,i)=>{const p=D.bones[i].p;H[o.name]=o;o.pa=p<0?null:hue[p];if(p<0)o.position.copy(o.h);else{o.position.copy(o.h).sub(hue[p].h);hue[p].add(o)}o.W=Q()});
const raiz=new T.Group();raiz.add(hue[0]);raiz.updateMatrixWorld(true);E.add(raiz);
const esq=new T.Skeleton(hue);
const uni={uG:{value:new T.Color('#fff')},uP:{value:0}};
/* todo lo pintado (cejas, dobladillos, brillo del músculo) se calcula en la pose de reposo */
function mat(o,cab,cuerpo,extra={}){const m=new T.MeshPhysicalMaterial(o);m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni,extra);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float zona;varying float vZ;varying vec3 vB;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=position;vZ=zona;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying float vZ;varying vec3 vB;vec3 vC=vec3(0.);uniform vec3 uG;uniform float uP;
 float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
 ${cab}`).replace('#include <color_fragment>',`#include <color_fragment>\n{vec3 b=vB;float ax=abs(b.x);vec3 c=diffuseColor.rgb;${cuerpo}diffuseColor.rgb=c;}`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(vC!=vec3(0.)){vec3 k=vC*vec3(13.,7.,13.);float a=ns(k+ns(k*.7)*1.6)*.0085+ns(vC*vec3(34.,13.,34.))*.0022;vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition);vec3 r1=cross(Y,normal),r2=cross(normal,X);float dt=dot(X,r1);vec3 gd=sign(dt)*(dFdx(a)*r1+dFdy(a)*r2);normal=normalize(abs(dt)*normal+gd);}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n{float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.5);totalEmissiveRadiance+=uG*vZ*(.34+.8*f)*uP;}`)};m.customProgramCacheKey=()=>cab+cuerpo;return m}
const col=c=>new T.Color(c),n3=a=>`vec3(${a.map(v=>v.toFixed(4)).join(',')})`;
const colr={kit:{value:col('#1b1c21')},kit2:{value:col('#ff2d14')},zap:{value:col('#26272d')}};
const arm=V(...q.el).sub(V(...q.sh)),al=arm.length();arm.normalize();
const brazo=`dot(vec3(ax,b.y,b.z)-${n3(q.sh)},${n3(arm.toArray())})/${al.toFixed(4)}`;
const top=q.top;
const piel=mat({color:'#b87750',roughness:.52,sheen:.5,sheenRoughness:.5,sheenColor:col('#ff9c6b'),clearcoat:.12,clearcoatRoughness:.45,envMapIntensity:.75},'',`
 float bz=${brazo};float cy=b.y-${(q.nk[1]-.045).toFixed(3)}+max(0.,b.z)*.35;if(b.y<${(q.an[1]+.012).toFixed(3)}||(b.y>.76&&b.y<1.2&&ax<.26)||(b.y>=1.2&&bz<.5&&(cy<(b.z<.03?-.008:-.028)||ax>.118)))discard;
 float t=ns(b*22.)*.5+ns(b*70.)*.5;c*=.93+.14*t;
 if(b.y>${(top-.30).toFixed(3)}){vec3 f=b-vec3(0.,${top.toFixed(3)},0.);
  float yo=(ax-.031)/.021;float arco=f.y+.098+.006*yo*yo-.004*yo;float ceja=smoothstep(.0050,.0022,abs(arco))*smoothstep(1.15,.8,abs(yo))*step(.09,b.z);
  c=mix(c,vec3(.035,.02,.014),ceja*.9*(.75+.5*ns(b*900.)));
  float barba=smoothstep(-.155,-.19,f.y)*smoothstep(-.262,-.235,f.y)*smoothstep(.035,.08,b.z);c=mix(c,c*vec3(.72,.70,.70),barba*.55);
  float cuero=smoothstep(.0,.028,f.y+.105+max(0.,.055-b.z)*.55-smoothstep(.09,.12,b.z)*.045+ (ns(b*300.)-.5)*.012);cuero*=smoothstep(.155,.10,b.z+max(0.,-.045-f.y)*1.2);
  c=mix(c,vec3(.03,.02,.016),cuero*.93);}
`);
const tela=ns=>`vC=b;float tr=ns(vec3(b.x*420.,b.y*420.,b.z*420.));c*=.92+.12*tr;`;
const M={piel,
 ojos:mat({color:'#f3efe9',roughness:.12,clearcoat:1},'','{vec3 e=b;float dx=ax-.0325;float r=length(vec2(dx,b.y-uOjo.y));c*=.80;c=mix(c,vec3(.10,.045,.02),smoothstep(0.0076,.0068,r));c=mix(c,vec3(.005),smoothstep(.0032,.0026,r));}',{}),
 playera:mat({color:'#fff',roughness:.86,side:2,sheen:.12,sheenRoughness:.5,sheenColor:col('#9aa0b0'),envMapIntensity:.55},'uniform vec3 kit,kit2;',`
  float br=${brazo};if(b.y>1.2&&br>.60&&ax>.2)discard;if(b.y<${(q.hip[1]-.045).toFixed(3)})discard;
  float cu=length((b.xz-vec2(0.,.02))*vec2(1.,1.1));float cy=b.y-${(q.nk[1]-.045).toFixed(3)}+max(0.,b.z)*.35;if(cy>0.&&cu<.105)discard;
  c=kit;${tela()}float bo=step(.565,br)*step(.2,ax)*step(1.2,b.y)+step(-.014,cy)*step(cu,.112);c=mix(c,kit2,min(1.,bo));
  float lado=smoothstep(.012,.010,abs(b.z+.005))*step(br,.05)*step(b.y,1.30);c=mix(c,kit2,lado*.0);`,colr),
 short:mat({color:'#fff',roughness:.62,side:2,sheen:.15,sheenColor:col('#8890b0'),envMapIntensity:.5},'uniform vec3 kit,kit2;',`
  float lar=${(q.kn[1]+.125).toFixed(3)};if(b.y<lar||b.y>${(q.hip[1]+.015).toFixed(3)})discard;c=vec3(.018,.02,.032);${tela()}
  float cent=mix(.150,.205,clamp((${(q.hip[1]+.05).toFixed(3)}-b.y)/.4,0.,1.));float raya=smoothstep(.016,.0145,abs(b.z+.004))*step(cent,ax);c=mix(c,kit2,raya);c=mix(c,kit2,step(b.y,lar+.008));`,colr),
 tenis:mat({color:'#f4f4f6',roughness:.45,clearcoat:.25,envMapIntensity:.8},'uniform vec3 kit,kit2,zap;',`
  float ho=step(b.y,.016);c=mix(zap,vec3(.93),ho);float on=smoothstep(.0,.002,abs(b.y-.018)-.0015);c*=mix(.35,1.,on);
  float fr=(b.z-${q.an[2].toFixed(3)});if(b.y>.016&&b.y<.026)c=kit2;if(b.y>.026&&fr<-.035)c=kit2;`,colr),
 pelo:mat({color:'#17100c',roughness:.55,side:2,sheen:.6,sheenRoughness:.35,sheenColor:col('#6b4a36'),envMapIntensity:.9},'',`
  vec3 f=b-vec3(0.,${top.toFixed(3)},0.);float bo=f.y+.062-smoothstep(.06,.14,b.z)*.016+max(0.,-b.z-.02)*.35+(ns(b*140.)-.5)*.022;if(bo<0.)discard;
  float me=ns(vec3(b.x*160.+ns(b*30.)*5.,b.z*46.,b.y*60.));c*=.55+1.0*me;`)};
M.ojos.onBeforeCompile=(f=>s=>{f(s);s.fragmentShader=s.fragmentShader.replace('uOjo.y',D.ojoY)})(M.ojos.onBeforeCompile);
const mallas={};let ojoY=0;
for(const k in D.m){const o=D.m[k],g=new T.BufferGeometry(),u=bin(o.p,Uint16Array),n=u.length,p=new Float32Array(n);for(let i=0;i<n;i++)p[i]=u[i]/65535*D.esc+D.min[i%3];
 if(k=='ojos'){let a=9,b=-9;for(let i=1;i<n;i+=3){a=Math.min(a,p[i]);b=Math.max(b,p[i])}D.ojoY=((a+b)/2).toFixed(4)}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(bin(o.n,Int8Array),3,true));g.setAttribute('skinIndex',new T.BufferAttribute(bin(o.i,Uint8Array),4));g.setAttribute('skinWeight',new T.BufferAttribute(bin(o.w,Uint8Array),4,true));g.setAttribute('zona',new T.BufferAttribute(new Float32Array(n/3),1));g.setIndex(new T.BufferAttribute(bin(o.f,Uint16Array),1));
 const m=new T.SkinnedMesh(g,M[k]);m.frustumCulled=false;m.castShadow=true;m.receiveShadow=k!='ojos';m.bind(esq,new T.Matrix4());E.add(m);mallas[k]=m}

/* ---- músculos que trabajan: manchas suaves en la pose de reposo ---- */
const sh=q.sh,me=[(sh[0]+q.el[0])/2,(sh[1]+q.el[1])/2,(sh[2]+q.el[2])/2];
const Z={pecho:[[.085,1.335,.12],[.095,.075,.085]],espalda:[[.10,1.27,-.09],[.09,.15,.085]],hombro:[[sh[0]+.02,sh[1]+.01,0],[.075,.075,.09]],'bíceps':[[me[0],me[1]+.01,.055],[.075,.08,.045]],'tríceps':[[me[0],me[1],-.045],[.08,.09,.05]],abdomen:[[.03,1.13,.11],[.085,.14,.08]],'glúteo':[[.09,.94,-.12],[.1,.1,.09]],'cuádriceps':[[.125,.77,.08],[.09,.17,.08]],femoral:[[.13,.74,-.07],[.085,.16,.07]],pantorrilla:[[.17,.40,-.045],[.06,.11,.065]]};
function zonas(l){for(const k of['piel','playera','short']){const g=mallas[k].geometry,p=g.attributes.position.array,z=g.attributes.zona.array;for(let i=0;i<z.length;i++){let v=0;const x=Math.abs(p[i*3]),y=p[i*3+1],w=p[i*3+2];for(const n of l){const[c,r]=Z[n],d=((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((w-c[2])/r[2])**2;v+=Math.exp(-d*1.1)}z[i]=Math.min(1,v)}g.attributes.zona.needsUpdate=true}}

/* ---- cinemática ---- */
const marco=(d,h)=>{const a=d.clone().normalize(),b=h.clone().addScaledVector(a,-h.dot(a)).normalize(),c=V().crossVectors(a,b);return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(a,b,c))};
const gira=(d0,h0,d1,h1)=>marco(d1,h1).multiply(marco(d0,h0).invert());
const rx=a=>Q().setFromAxisAngle(V(1,0,0),a*rad),dirA=(a,x=0)=>V(x,-Math.cos(a*rad),Math.sin(a*rad)).normalize();
const L={};for(const s of['L','R']){const g=s=='L'?1:-1,S=H['upperarm01.'+s].h,e=H['lowerarm01.'+s].h,w=H['wrist.'+s].h,h=H['upperleg01.'+s].h,k=H['lowerleg01.'+s].h,a=H['foot.'+s].h;
 const mano=H['finger3-1.'+s].h.clone().sub(w).normalize(),lat=H['finger2-1.'+s].h.clone().sub(H['finger5-1.'+s].h);let pn=V().crossVectors(lat,mano).multiplyScalar(-g).normalize();
 L[s]={g,S,e,w,h,k,a,ua:e.clone().sub(S),fa:w.clone().sub(e),hb:V().crossVectors(e.clone().sub(S),w.clone().sub(e)).normalize(),mu:k.clone().sub(h),pi:a.clone().sub(k),mano,pn,l1:S.distanceTo(e),l2:e.distanceTo(w),m1:h.distanceTo(k),m2:k.distanceTo(a)}}
function pon(b,W){b.W.copy(W);b.quaternion.copy(b.pa?b.pa.W.clone().invert().multiply(W):W)}
function dos(A,B,l1,l2,polo){const u=B.clone().sub(A);let d=u.length();u.normalize();const m=l1+l2-.0015;if(d>m){d=m;B=A.clone().addScaledVector(u,d)}const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a)),p=polo.clone().addScaledVector(u,-polo.dot(u)).normalize();return{C:A.clone().addScaledVector(u,a).addScaledVector(p,h),B,bis:V().crossVectors(p,u).normalize()}}
const giro=(q,eje,f)=>{const p=q.x*eje.x+q.y*eje.y+q.z*eje.z,t=new T.Quaternion(eje.x*p,eje.y*p,eje.z*p,q.w).normalize();if(t.w<0)t.set(-t.x,-t.y,-t.z,-t.w);return Q().slerp(t,f)};
const agarres={L:V(),R:V()},pies={L:V(),R:V()};
function posa(P){
 const c=L.L.h.clone().add(L.R.h).multiplyScalar(.5);
 const qp=rx(P.pp),qc=rx(P.cp);
 pon(H.root,qp);const of=H.root.h.clone().sub(c).applyQuaternion(qp);H.root.position.set(of.x,P.pel[0]+of.y,P.pel[1]+of.z);
 ['spine05','spine04','spine03','spine02','spine01'].forEach((n,i)=>pon(H[n],qp.clone().slerp(qc,[.15,.45,.75,.95,1][i])));
 const qh=rx(P.hp);pon(H.neck01,qc.clone().slerp(qh,.5));pon(H.head,qh);
 for(const s of['L','R']){const o=L[s],g=o.g,mx=a=>V(a[0]*g,a[1],a[2]);
  pon(H['clavicle.'+s],Q().setFromAxisAngle(V(0,0,1),(P.cl||0)*rad*g).premultiply(qc));
  raiz.updateMatrixWorld(true);
  const S=H['upperarm01.'+s].getWorldPosition(V());let hd,pn,W,polo;
  if(P.ua!=null){const u=dirA(P.ua,(P.ab||0)*g),f=dirA(P.fa,(P.fb||0)*g);W=S.clone().addScaledVector(u,o.l1).addScaledVector(f,o.l2);hd=f;pn=P.pa!=null?dirA(P.fa+P.pa):V(-g,0,0);polo=u.clone().sub(f);if(polo.length()<.09)polo=dirA(P.fa+(P.pa||-90)*-1).multiplyScalar(-(P.dob||1)*Math.sign(P.pa||-1)*-1);if(polo.length()<.09)polo=V(0,0,-1)}
  else{hd=mx(P.hd).normalize();pn=mx(P.pn);pn.addScaledVector(hd,-pn.dot(hd)).normalize();W=mx(P.mano).addScaledVector(hd,-.085).addScaledVector(pn,-.032);polo=mx(P.polo)}
  const r=dos(S,W,o.l1,o.l2,polo),u=r.C.clone().sub(S),f=r.B.clone().sub(r.C);
  const qu=gira(o.ua,o.hb,u,r.bis),ql=gira(o.fa,o.hb,f,r.bis),qs=Q().setFromUnitVectors(o.ua.clone().normalize().applyQuaternion(qc),u.clone().normalize()).multiply(qc);
  pon(H['upperarm01.'+s],qs.slerp(qu,.55));pon(H['upperarm02.'+s],qu);pon(H['lowerarm01.'+s],ql);
  pn=pn.clone().addScaledVector(hd,-pn.dot(hd)).normalize();const qw=gira(o.mano,o.pn,hd,pn),rel=qw.clone().multiply(ql.clone().invert());
  pon(H['lowerarm02.'+s],giro(rel,f.clone().normalize(),.6).multiply(ql));pon(H['wrist.'+s],qw);
  const cu=P.puno??1,ej=V().crossVectors(o.mano,o.pn).normalize();
  for(let i=1;i<=5;i++){const b1=H[`finger${i}-1.${s}`],d=b1.t.clone().sub(b1.h).normalize();
   if(i==1){/* pulgar: gira hacia la palma y cierra por encima de los dedos */
    const lad=d.clone().addScaledVector(o.mano,-d.dot(o.mano)).addScaledVector(o.pn,-d.dot(o.pn)).normalize();
    const meta=o.mano.clone().multiplyScalar(.62).addScaledVector(o.pn,.62).addScaledVector(lad,.42).normalize(),q1=Q().slerp(Q().setFromUnitVectors(d,meta),.15+.75*cu);
    const e=V().crossVectors(o.mano,lad).normalize();let d1=d.clone().applyQuaternion(q1);const ci=V().crossVectors(d1,lad.clone().negate().addScaledVector(o.pn,.25)).normalize();
    for(let k=1,ac=0;k<=3;k++){ac+=[0,34,38][k-1]*cu;pon(H[`finger1-${k}.${s}`],qw.clone().multiply(Q().setFromAxisAngle(ci,ac*rad)).multiply(q1))}continue}
   const pl=d.clone().addScaledVector(o.pn,-d.dot(o.pn)).normalize(),al=Q().slerp(Q().setFromUnitVectors(pl,o.mano),.55+.4*cu);
   for(let k=1,ac=0;k<=3;k++){ac+=[74,84,46][k-1]*cu+(1-cu)*(P.suelta??1)*[8,13,8][k-1]*(1+.12*(i-2));pon(H[`finger${i}-${k}.${s}`],qw.clone().multiply(Q().setFromAxisAngle(ej,ac*rad)).multiply(al))}}
  agarres[s].copy(r.B).addScaledVector(hd,.085).addScaledVector(pn,.032);
  const o2=s=='R'&&P.pie2,F=mx(o2?P.pie2:P.pie),fp=o2?P.fp2:P.fp,hp=H['upperleg01.'+s].getWorldPosition(V()),kp=mx((o2&&P.rod2)||P.rod||[.12,0,1]);
  const y=dos(hp,F,o.m1,o.m2,kp),eq=V(1,0,0),mu=y.C.clone().sub(hp),pi=y.B.clone().sub(y.C),qm=gira(o.mu,eq,mu,y.bis),qi=gira(o.pi,eq,pi,y.bis);
  pon(H['upperleg01.'+s],Q().setFromUnitVectors(o.mu.clone().normalize().applyQuaternion(qp),mu.clone().normalize()).multiply(qp).slerp(qm,.6));pon(H['upperleg02.'+s],qm);pon(H['lowerleg01.'+s],qi);pon(H['lowerleg02.'+s],qi);
  pon(H['foot.'+s],rx(fp).multiply(Q().setFromAxisAngle(V(0,1,0),-.12*g)));pies[s].copy(y.B)}
 raiz.updateMatrixWorld(true)}

/* ---- poses ---- */
const st={pel:[.945,-.01],pp:0,cp:0,hp:0,pie:[.12,.074,0],fp:0},sen={pel:[.115,-.05],pie:[.09,.115,.79],fp:-78,rod:[.05,1,0]};
const lag=(hy,hz,p)=>({pel:[hy,hz],pp:p,cp:p,hp:p-14}),pu=(h,z,p,x)=>({pel:[h,z],pp:p,cp:p,hp:-88,...x});
const barra={mano:[.36,2.25,0],hd:[0,1,0],pn:[0,0,1]};
const dom={A:{pel:[1.165,-.05],pp:4,cp:-2,hp:-12,cl:24,polo:[1,-.35,.25],pie:[.09,.40,-.30],fp:48,...barra},B:{pel:[1.565,-.17],pp:10,cp:-7,hp:-6,cl:4,polo:[.8,-1,.05],pie:[.09,.80,-.42],fp:48,...barra},rod:[.1,-.3,1],pr:'barra',ve:-38,mu:['espalda','bíceps']};
const push={A:lag(.545,-.415,63),B:lag(.337,-.342,77),cl:0,mano:[.29,.13,.02],hd:[0,-1,0],pn:[0,0,-1],polo:[.75,.45,-.85],pie:[.10,.135,-1.217],fp:72,pr:'soporte',ve:-62,mu:['pecho','tríceps','hombro']};
const remo={A:{...sen,pp:-4,cp:10,hp:4,ua:58,fa:72,cl:-2},B:{...sen,pp:-5,cp:-5,hp:-3,ua:-42,fa:86,ab:.18,cl:0},liga:'pie',ve:-58,mu:['espalda','bíceps']};
const X={dom,doml:{...dom,lento:1},lag:push,
 lagp:{...push,A:lag(.675,-.46,80),B:lag(.480,-.45,94),pie:[.10,.565,-1.345],pr:'silla'},
 jal:{A:{mano:[.33,1.55,.10],cl:22,polo:[1,-.3,.2],cp:0},B:{mano:[.36,1.07,.13],cl:0,polo:[.8,-1,-.1],cp:-5},pel:[.53,0],pp:0,hp:-8,hd:[0,1,0],pn:[0,0,1],pie:[.16,.074,.43],fp:0,liga:[0,1.98,.20],pr:'banco',ve:-34,mu:['espalda','bíceps']},
 rem:remo,remv:remo,
 pre:{...st,A:{mano:[.27,1.49,.10],polo:[.45,-1,.25],cl:0},B:{mano:[.21,2.03,.01],polo:[1,-.3,.25],cl:22},hd:[0,1,0],pn:[0,0,1],liga:'pie',ve:-28,mu:['hombro','tríceps']},
 bic:{...st,A:{ua:-2,fa:10},B:{ua:12,fa:138},ab:.10,fb:.04,pa:90,liga:'pie',ve:-42,mu:['bíceps']},
 tri:{...st,cp:8,hp:6,A:{ua:4,fa:118},B:{ua:2,fa:12},ab:.06,pa:-90,liga:[0,2.02,.45],ve:-48,mu:['tríceps']},
 par:{A:{pel:[.64,0]},B:{pel:[.63,0]},pp:0,cp:0,hp:0,pie:[.14,.074,.47],fp:0,ua:10,fa:56,ab:.10,pa:-90,puno:.06,pr:'pared',ve:-52,mu:['cuádriceps','glúteo']},
 pm:{A:{...st,pie:[.08,.074,0],pie2:[.10,.13,-.12],fp2:22,ua:4,fa:8},B:{pel:[.925,-.10],pp:76,cp:84,hp:62,pie:[.08,.074,0],fp:0,pie2:[.10,.99,-.965],fp2:88,ua:2,fa:2},rod2:[.1,-1,.4],ab:.02,pa:-90,liga:'pie1',ve:-66,mu:['femoral','glúteo']},
 pu1:{A:pu(.115,0,-90,{pie2:[.09,.40,.79]}),B:pu(.315,-.05,-117,{pie2:[.09,.70,.75]}),pie:[.10,.074,.40],fp:0,fp2:-60,rod:[.05,1,.2],ua:78,fa:86,ab:.32,fb:.1,pa:-90,puno:.05,ve:-58,mu:['glúteo','femoral']},
 pum:{A:pu(.115,0,-90),B:pu(.315,-.05,-117),pie:[.12,.074,.40],fp:0,rod:[.05,1,.2],ua:78,fa:86,ab:.32,fb:.1,pa:-90,puno:.05,pr:'mochila',ve:-58,mu:['glúteo','femoral']},
 pan:{A:{pel:[.945,-.01],pie:[.07,.074,0],fp:0,pie2:[.09,.46,-.36]},B:{pel:[1.008,.045],pie:[.07,.137,.055],fp:33,pie2:[.09,.52,-.31]},pp:0,cp:3,hp:0,fp2:58,mano:[.2,1.33,.55],hd:[0,1,.12],pn:[0,0,1],polo:[.5,-1,0],puno:0,suelta:.1,pr:'muro',ve:-122,mu:['pantorrilla']},
 pla:{A:{pel:[.275,-.35]},B:{pel:[.268,-.35]},pp:80,cp:80,hp:70,ua:4,fa:90,ab:.04,cl:-4,pie:[.10,.135,-1.232],fp:72,ve:-62,mu:['abdomen','hombro']},
 bra:{...st,A:{ua:4,fa:6,cl:0},B:{ua:172,fa:176,cl:24},ab:.12,puno:.1,ve:-32,mu:['hombro']},
 bis:{A:{...st,ua:4,fa:8},B:{pel:[.925,-.16],pp:60,cp:62,hp:42,pie:[.12,.074,0],fp:0,ua:20,fa:14},ab:.05,puno:.1,ve:-62,mu:['femoral','glúteo']}};
X.pus={...X.pum,pr:''};
X.ico={...st,cl:12,A:{mano:[.43,1.735,.03]},B:{mano:[.41,1.75,.03]},hd:[-.35,1,.05],pn:[-1,-.3,0],polo:[1,-.45,0],ve:-20,mu:['bíceps','hombro']};
X.icoe={...X.ico,ve:180,mu:['espalda','tríceps','hombro']};
const mez=(a,b,t)=>typeof a=='number'?a+(b-a)*t:Array.isArray(a)?a.map((v,i)=>mez(v,b[i],t)):t<.5?a:b;
function pose(id,t){const x=X[id],o={};for(const k in x)if(k!='A'&&k!='B')o[k]=x[k];for(const k in{...x.A,...x.B}){const a=x.A[k]??x[k],b=x.B[k]??x[k];o[k]=a==null?b:b==null?a:mez(a,b,t)}return o}

/* ---- equipo ---- */
const eq=new T.Group();E.add(eq);
const negro=new T.MeshPhysicalMaterial({color:'#15161d',roughness:.35,clearcoat:.6}),metal=new T.MeshPhysicalMaterial({color:'#e9ebf2',roughness:.22,metalness:.65}),vid=new T.MeshPhysicalMaterial({color:'#fff',roughness:.12,transparent:true,opacity:.20,clearcoat:1,side:2,depthWrite:false}),mliga=new T.MeshPhysicalMaterial({color:'#fff',roughness:.35,clearcoat:.5});
const caj=(w,h,d,r=.03)=>{const s=new T.Shape(),a=w/2-r,b=h/2-r;s.absarc(a,b,r,0,Math.PI/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.absarc(-a,-b,r,Math.PI,1.5*Math.PI);s.absarc(a,-b,r,1.5*Math.PI,2*Math.PI);const bv=Math.min(.012,d/3),g=new T.ExtrudeGeometry(s,{depth:d-2*bv,bevelSize:bv,bevelThickness:bv,bevelSegments:4,curveSegments:8});g.translate(0,0,-d/2+bv);return g};
const tubo=(a,b,r,m)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,1,18),m);une(o,a,b);o.castShadow=true;return o};
function une(o,a,b){const d=b.clone().sub(a);o.position.copy(a).addScaledVector(d,.5);o.scale.set(1,d.length(),1);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
const pz=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=m!=vid;o.receiveShadow=true;return o};
const EQ={barra(){const g=new T.Group();g.add(tubo(V(-1.15,2.25,0),V(1.15,2.25,0),.03,metal));for(const x of[-1.15,1.15])g.add(tubo(V(x,0,0),V(x,2.25,0),.03,metal),tubo(V(x,.02,0),V(x,.02,-.8),.024,metal),tubo(V(x,2.25,0),V(x,.02,-.8),.018,metal));return g},
 soporte(z=.02){const g=new T.Group();for(const s of[-1,1]){const x=.29*s;g.add(tubo(V(x-.085,.13,z),V(x+.085,.13,z),.017,negro));for(const k of[-.085,.085])g.add(tubo(V(x+k,.13,z),V(x+k,.012,z-.05),.011,metal),tubo(V(x+k,.13,z),V(x+k,.012,z+.05),.011,metal),tubo(V(x+k,.012,z-.075),V(x+k,.012,z+.075),.013,negro))}return g},
 silla(){const g=EQ.soporte();g.add(pz(caj(.46,.44,.05).rotateX(Math.PI/2),negro,0,.45,-1.46));for(const x of[-.19,.19])for(const z of[-1.28,-1.64])g.add(tubo(V(x,.43,z),V(x,0,z),.015,metal));for(const x of[-.19,.19])g.add(tubo(V(x,.45,-1.65),V(x,.90,-1.70),.015,metal));g.add(pz(caj(.46,.24,.03),negro,0,.80,-1.69));return g},
 banco(){const g=new T.Group();g.add(pz(caj(.62,.40,.09,.05).rotateX(Math.PI/2),negro,0,.385,-.03));for(const x of[-.24,.24])for(const z of[-.17,.11])g.add(tubo(V(x,.35,z),V(x*1.08,0,z*1.1),.017,metal));return g},
 pared(){const g=new T.Group();g.add(pz(caj(1.5,1.5,.05,.12),vid,0,.755,-.185));return g},
 muro(){const g=new T.Group();g.add(pz(caj(1.3,2.05,.05,.12),vid,0,1.03,.60));return g},
 mochila(){const g=new T.Group(),m=new T.Group();m.add(pz(caj(.30,.38,.17,.07),mliga,0,0,0),pz(caj(.22,.18,.05,.04),negro,0,-.05,.10),tubo(V(-.05,.20,0),V(.05,.20,0),.012,negro));m.rotation.x=-Math.PI/2;g.add(m);g.mueve=()=>{const p=H.root.getWorldPosition(V());const w=rx(pact.pp);m.position.set(0,.05,.185).applyQuaternion(w).add(V(0,pact.pel[0],pact.pel[1]));m.quaternion.copy(w)}
  return g}};
const ligas=[0,1].map(()=>{const o=new T.Mesh(new T.CylinderGeometry(.0105,.0105,1,12),mliga);o.castShadow=true;E.add(o);return o});
const mango=[0,1].map(()=>{const o=new T.Mesh(new T.CapsuleGeometry(.017,.10,6,14),negro);o.castShadow=true;E.add(o);return o});
/* base con aro de luz y piso pulido que refleja */
const maro=new T.MeshBasicMaterial({color:'#ff3a22',toneMapped:false}),PI=new T.Scene(),mpi=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{d:{value:new T.Vector2(0,1)},c:{value:new T.Vector2()}},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:'varying vec3 w;uniform vec2 d,c;void main(){vec2 p=w.xz-c;float r=length(p);float a=mix(.70,1.,smoothstep(.35,2.1,r))*smoothstep(-4.2,-.9,dot(p,d));gl_FragColor=vec4(vec3(.022,.022,.026)*a,a);}'});mpi.premultipliedAlpha=true;mpi.blending=T.CustomBlending;mpi.blendSrc=T.OneFactor;mpi.blendDst=T.OneMinusSrcAlphaFactor;{const o=new T.Mesh(new T.CircleGeometry(9,48).rotateX(-Math.PI/2),mpi);o.frustumCulled=false;PI.add(o)}
const base=new T.Group();E.add(base);{const d=new T.Mesh(new T.CylinderGeometry(1,1,.035,96),new T.MeshPhysicalMaterial({color:'#fff',transparent:true,opacity:.05,roughness:.18,clearcoat:1,depthWrite:false}));d.position.y=-.0185;const a=new T.Mesh(new T.TorusGeometry(1,.0028,8,160),maro);a.rotation.x=Math.PI/2;const s=new T.Mesh(new T.CircleGeometry(1,96),new T.ShadowMaterial({opacity:.6}));s.rotation.x=-Math.PI/2;s.position.y=.001;s.receiveShadow=true;base.add(d,a,s)}
let act=null,prop=null,pact=null,yaw=-40,yawM=0,pitch=8,mide=null,rect=null,cen=V(0,.9,0),radio=[1,1],cenA=null,radA=null,brillo=0;
function elige(id){if(act==id)return;act=id;const x=X[id];if(prop)eq.remove(prop);prop=x.pr?EQ[x.pr]():null;if(prop)eq.add(prop);zonas(x.mu);brillo=0;
 const b=new T.Box3();for(const t of[0,.5,1]){posa(pact=pose(id,t));for(const o of hue)b.expandByPoint(o.getWorldPosition(V()));b.expandByPoint(H.head.getWorldPosition(V()).add(V(0,x.A.pp>50||x.pp>50||x.A.pp<-50?.06:.17,x.A.pp>50||x.pp>50?.16:0)))}
 if(Array.isArray(x.liga))b.expandByPoint(V(...x.liga));if(x.pr=='barra')b.max.y=Math.max(b.max.y,2.34);if(x.pr=='silla')b.min.z=-1.72;b.min.y=-.03;b.expandByScalar(.05);
 cen=b.getCenter(V());const s=b.getSize(V());radio=[s.x,s.y,s.z];base.scale.setScalar(Math.max(.62,Math.max(s.z,s.x*.8)/2+.12));base.scale.y=1;base.position.set(0,0,cen.z);yawM=0;yaw=x.ve}
function cuadro(id,t,ms){elige(id);const x=X[id];posa(pact=pose(id,t));prop?.mueve?.();
 ['L','R'].forEach((s,i)=>{const l=x.liga,o=ligas[i],on=!!l;o.visible=on;mango[i].visible=on;if(on){const p=Array.isArray(l)?V(...l):l=='pie1'?pies.L.clone().add(V(0,-.055,.07)):x.pie||x.A.pie?pies[s].clone().add(act.startsWith('rem')?V(0,.09,.07):V(0,-.055,.06)):V();une(o,agarres[s],p);mango[i].position.copy(agarres[s]);mango[i].quaternion.copy(H['wrist.'+s].W).multiply(Q().setFromUnitVectors(V(0,1,0),V().crossVectors(L[s].mano,L[s].pn).normalize()))}});
 brillo+=(1-brillo)*.06;uni.uP.value=quieto?1:brillo*(.72+.28*Math.sin(ms/420));
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const dp=Math.min(devicePixelRatio||1,api.dpr);if(canvas.width!=Math.round(w*dp)||canvas.height!=Math.round(h*dp)){R.setPixelRatio(dp);R.setSize(w,h,false)}
 const r=rect||{x:0,y:0,w,h},yw=(yaw+yawM+(quieto?0:Math.sin(ms/4200)*7))*rad,an=Math.abs(Math.cos(yw))*radio[0]+Math.abs(Math.sin(yw))*radio[2],al=radio[1]+Math.sin(pitch*rad)*Math.max(radio[0],radio[2])*.7;
 const tan=Math.tan(cam.fov*rad/2),dist=Math.max(al/2/(tan*r.h/h),an*1.16/2/(tan*r.w/h))*.96+Math.min(radio[0],radio[2])*.2;
 const o=[cen.x,cen.y,cen.z,dist];cenA=cenA&&!quieto?cenA.map((v,i)=>v+(o[i]-v)*.12):o;
 const c=V(cenA[0],cenA[1],cenA[2]),pr=pitch*rad;cam.position.set(c.x+Math.sin(yw)*Math.cos(pr)*cenA[3],c.y+Math.sin(pr)*cenA[3],c.z+Math.cos(yw)*Math.cos(pr)*cenA[3]);cam.lookAt(c);cam.aspect=w/h;
 cam.setViewOffset(w,h,w/2-(r.x+r.w/2),h/2-(r.y+r.h/2),w,h);R.autoClear=false;R.setClearColor(0,0);R.clear();
 if(api.espejo&&api.dpr>1){base.visible=false;E.scale.y=-1;E.updateMatrixWorld(true);esq.update();esq.frame=R.info.render.frame;R.shadowMap.autoUpdate=false;R.render(E,cam);E.scale.y=1;base.visible=true;R.shadowMap.autoUpdate=true;R.clearDepth();mpi.uniforms.c.value.set(cen.x,cen.z);mpi.uniforms.d.value.set(Math.sin(yw),Math.cos(yw));R.render(PI,cam);R.clearDepth();E.updateMatrixWorld(true);esq.update()}
 R.render(E,cam)}
/* girar con el dedo o el mouse */
let ar=null;function agarra(el){el.addEventListener('pointerdown',e=>{if(e.target.closest('button,input,a,.vid'))return;ar=[e.clientX,yawM];el.setPointerCapture?.(e.pointerId)});el.addEventListener('pointermove',e=>{if(ar)yawM=ar[1]-(e.clientX-ar[0])*.45});for(const k of['pointerup','pointercancel'])el.addEventListener(k,()=>ar=null)}
const api={cam,E,R,H,cuadro,agarra,X,dpr:2,espejo:true,marco(r){rect=r},musculos:id=>X[id].mu,
 color({kit,kit2,luz,liga,zap='#26272d',aro='#ff3a22'}){colr.zap.value.set(zap);maro.color.set(aro);colr.kit.value.set(kit);colr.kit2.value.set(kit2);c1.color.set(luz[0]);c2.color.set(luz[1]);uni.uG.value.set(luz[2]);mliga.color.set(liga)}};
return api};
