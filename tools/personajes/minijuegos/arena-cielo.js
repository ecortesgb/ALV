// Cielo con volumen: nubes que avanzan (se dibujan por franjas en una textura, no por cuadro) y rayos de sol.
const T = window.THREE, FRANJAS = 16;
const RUIDO3 = "float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float r3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}";

/** Nubes: tres texturas en domo; dos se ven mezcladas y la tercera se va llenando una franja por cuadro. */
export function crearNubes(renderer, { dedo, sol, uC }) {
  const lado = dedo ? 384 : 640, hace = () => new T.WebGLRenderTarget(lado, lado, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
  const u = { uN0: { value: null }, uN1: { value: null }, uNm: { value: 0 }, uNk: { value: 0 } };
  const mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { sol: { value: sol }, cB: uC.cB, cD: uC.cD, cubre: uC.cubre, uT: { value: 0 } },
    vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform vec3 sol,cB,cD;uniform float cubre,uT;${RUIDO3}
    float dens(vec3 p,int oct){vec3 q=p*1.7+vec3(uT*.035,0.,uT*.014);float s=0.,a=.5;for(int i=0;i<4;i++){if(i>=oct)break;s+=a*r3(q);q=q*2.1+7.3;a*=.5;}float h=clamp((p.y-1.)/.45,0.,1.),u0=.68-.2*cubre*cubre;return smoothstep(u0,u0+.16,s)*smoothstep(0.,.2,h)*(1.-smoothstep(.55,1.,h));}
    void main(){float r2=dot(v,v);vec3 d=vec3(2.*v.x,1.-r2,2.*v.y)/(1.+r2);if(d.y<.03||cubre<.01){gl_FragColor=vec4(0.);return;}
      float t0=1./d.y,paso=.45/d.y/12.,a=0.;vec3 c=vec3(0.);for(int i=0;i<12;i++){vec3 p=d*(t0+paso*(float(i)+.5));float k=dens(p,4);if(k<.01)continue;float luz=exp(-dens(p+sol*.14,3)*2.2);float al=(1.-exp(-k*paso*14.))*(1.-a);c+=mix(cB,cD,luz)*al;a+=al;if(a>.97)break;}
      float f=smoothstep(.03,.22,d.y);gl_FragColor=vec4(sqrt(c*f*.5),a*f);}` });
  const escena = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), lamina = new T.Mesh(new T.PlaneGeometry(2, 2), mat); lamina.frustumCulled = false; escena.add(lamina);
  let rt = null, franja = 0, tAhora = 0;
  function dibuja(destino, i, n) { const h = lado / n; destino.scissor.set(0, i * h, lado, h); destino.scissorTest = true; renderer.setRenderTarget(destino); renderer.render(escena, cam); }
  /** Las dos visibles, completas de una vez: al prender o al cambiar de clima. */
  function entera(t) { mat.uniforms.uT.value = tAhora = t; for (const r of rt) dibuja(r, 0, 1); franja = 0; u.uNm.value = 0; }
  return { u,
    /** Apagadas no cuestan: se sueltan las texturas. */
    pon(si, t = tAhora) { u.uNk.value = si ? 1 : 0; if (!si) { rt?.forEach(r => r.dispose()); rt = null; u.uN0.value = u.uN1.value = null; return; } if (!rt) rt = [hace(), hace(), hace()]; entera(t); [u.uN0.value, u.uN1.value] = [rt[0].texture, rt[1].texture]; },
    paso(t) {
      if (!rt) return; if (!franja) mat.uniforms.uT.value = tAhora = t; dibuja(rt[2], franja, FRANJAS); u.uNm.value = franja / FRANJAS;
      if (++franja === FRANJAS) { franja = 0; rt = [rt[1], rt[2], rt[0]]; [u.uN0.value, u.uN1.value] = [rt[0].texture, rt[1].texture]; u.uNm.value = 0; }
    },
  };
}
/** Lo que el cielo suma sobre su cubo cuando hay nubes con volumen. Se guardan en raíz para no perder sombras suaves. */
export const NUBES_EN_CIELO = "uniform sampler2D uN0,uN1;uniform float uNm,uNk;vec3 conNubes(vec3 c,vec3 d){if(uNk<.5||d.y<=0.)return c;vec2 q=d.xz/(1.+d.y)*.5+.5;vec4 n=mix(texture2D(uN0,q),texture2D(uN1,q),uNm);return c*(1.-n.a)+n.rgb*n.rgb*2.;}";

/** Rayos del sol: se jalan desde el sol, a un cuarto de resolución. Lo que tapa al sol corta el rayo. */
export const RAYOS_SOL = "uniform sampler2D a;uniform vec2 s;uniform float asp,k;void main(){vec2 p=u,d=(s-u)/32.;vec3 t=vec3(0.);float peso=1.;for(int i=0;i<32;i++){p+=d;vec3 c=min(texture2D(a,p).rgb,vec3(5.));float l=max(c.r,max(c.g,c.b));t+=c*smoothstep(.85,2.4,l)*smoothstep(.6,.05,length((p-s)*vec2(asp,1.)))*peso;peso*=.955;}gl_FragColor=vec4(t*k/18.,1.);}";
