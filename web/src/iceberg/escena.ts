/* La escena 3D del iceberg (Three.js puro). Se carga con import() recién cuando la sección se acerca a la pantalla.
   Composición "en corte": la cámara apenas arriba del agua; la superficie (animada) se extiende detrás del iceberg y
   termina en un borde recto adelante, así la masa sumergida se ve entera, con niebla de profundidad y haces de luz.
   - Geometría procedural (icosfera deformada con el perfil de forma.ts), facetas planas, material físico con
     reflejos de entorno, tinte bajo el agua, espuma en la línea de flotación y brillo rojo en la capa activa.
   - Dibuja solo mientras se ve y la pestaña está visible. Ajusta la resolución según el rendimiento.
   - destruir() libera todo (geometrías, materiales, texturas, renderer, eventos). */
import {
  ACESFilmicToneMapping, BackSide, Color, DirectionalLight, Group, HemisphereLight, IcosahedronGeometry, Mesh,
  MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Raycaster, Scene, ShaderMaterial,
  SphereGeometry, SRGBColorSpace, Vector2, Vector3, Vector4, WebGLRenderer, type Texture,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ANCLAS_Y, ANGULO_ANCLA, BANDAS, CIMA, FONDO, inclinacion, picos, radio, ruido } from "./forma";

export type Punto = { x: number; y: number };
export type OpcionesEscena = {
  canvas: HTMLCanvasElement;
  reducido: boolean;
  alElegir: (capa: number) => void;
  alProyectar: (puntos: Punto[]) => void;
  alListo: () => void;
  alFallar: () => void;
};
export type Escena = {
  activar: (capa: number) => void;
  setVisible: (v: boolean) => void;
  medir: (ancho: number, alto: number, movil: boolean) => void;
  destruir: () => void;
};

const FRENTE = 3.15; // z del borde de corte del agua

export function crearEscena(o: OpcionesEscena): Escena | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x0e0d0c, 1);

  const escena = new Scene();
  const camara = new PerspectiveCamera(30, 1, 0.1, 220);
  const pmrem = new PMREMGenerator(renderer);
  const entorno: Texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environment = entorno;

  // ---------- luces ----------
  escena.add(new HemisphereLight(0xc3ccd6, 0x0a0c0e, 0.55));
  const clave = new DirectionalLight(0xffffff, 2.4); clave.position.set(5, 7, 6); escena.add(clave);
  const contra = new DirectionalLight(0x9fb0c2, 1.3); contra.position.set(-7, 2.5, -5); escena.add(contra);

  // ---------- fondo: cielo de noche arriba, agua profunda abajo, haces de luz ----------
  const tiempo = { value: 0 };
  const fondoMat = new ShaderMaterial({
    side: BackSide, depthWrite: false, toneMapped: false,
    uniforms: { uTiempo: tiempo },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vDir; uniform float uTiempo;
      void main(){
        float h = vDir.y;
        vec3 cielo = mix(vec3(0.115,0.12,0.13), vec3(0.055,0.051,0.047), smoothstep(0.0, 0.32, h));
        vec3 agua = mix(vec3(0.075,0.095,0.11), vec3(0.03,0.034,0.038), smoothstep(-0.02, -0.42, h));
        float rayos = pow(max(0.0, sin(vDir.x * 15.0 + sin(vDir.x * 5.0 + uTiempo * 0.12) * 1.6 + vDir.y * 4.0)), 8.0);
        rayos *= smoothstep(-0.45, -0.04, h) * 0.05;
        vec3 c = h > 0.0 ? cielo : agua + vec3(0.6,0.68,0.75) * rayos;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const fondo = new Mesh(new SphereGeometry(120, 32, 16), fondoMat);
  fondo.renderOrder = -2;
  escena.add(fondo);

  // ---------- el iceberg ----------
  const grupo = new Group();
  escena.add(grupo);
  const detalle = matchMedia("(max-width: 760px)").matches ? 10 : 14;
  const geo = new IcosahedronGeometry(1, detalle);
  const pos = geo.attributes.position;
  const v = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const y0 = FONDO + ((v.y + 1) / 2) * (CIMA - FONDO);
    const ang = Math.atan2(v.z, v.x);
    const r = radio(y0, ang) * (1 + (ruido(v.x * 5 + 2, v.y * 5, v.z * 5) - 0.5) * 0.07);
    const x = Math.cos(ang) * r, z = Math.sin(ang) * r;
    const y = y0 + picos(x, y0, z);
    pos.setXYZ(i, x + inclinacion(y0), y, z);
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  const brillo = { value: new Vector4(0, 0, 0, 0) };
  const meta = new Vector4(1, 0, 0, 0);
  const uRojo = { value: new Color(0xe0533f) };
  const uProfundo = { value: new Color(0x0b1117) };
  const uTinte = { value: new Color(0x98a6b1) };
  const hielo = new MeshPhysicalMaterial({
    color: 0xe8edf1, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.14, ior: 1.31,
    flatShading: true, envMapIntensity: 0.75,
  });
  hielo.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBrillo: brillo, uRojo, uProfundo, uTinte, uTiempo: tiempo });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMundo; varying vec3 vLocal;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvLocal = transformed; vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vMundo; varying vec3 vLocal;
        uniform vec4 uBrillo; uniform vec3 uRojo; uniform vec3 uProfundo; uniform vec3 uTinte; uniform float uTiempo;
        float banda(float y, float a, float b){ return smoothstep(a - 0.08, a + 0.12, y) * (1.0 - smoothstep(b - 0.12, b + 0.08, y)); }`)
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>
        {
          vec3 c = gl_FragColor.rgb;
          float ola = 0.025 * sin(vMundo.x * 2.3 + uTiempo * 1.1) + 0.02 * sin(vMundo.z * 3.1 - uTiempo * 0.9);
          float bajo = 1.0 - smoothstep(ola - 0.02, ola + 0.03, vMundo.y);
          float prof = clamp(-vMundo.y / 5.4, 0.0, 1.0);
          vec3 vista = normalize(vViewPosition);
          float fres = pow(1.0 - abs(dot(normal, vista)), 2.2);
          c += vec3(0.42, 0.5, 0.58) * fres * 0.1 * (1.0 - bajo);
          // bajo el agua: el hielo toma el color del agua, se oscurece con la profundidad y conserva las facetas
          float lum = dot(c, vec3(0.299, 0.587, 0.114));
          float k = lum / (1.0 + lum);
          vec3 sumergido = uTinte * (0.18 + 0.82 * k) + vec3(0.05, 0.07, 0.09) * fres;
          sumergido = mix(sumergido, uProfundo, 0.22 + 0.72 * prof);
          c = mix(c, sumergido, bajo);
          float y = vLocal.y;
          float g = uBrillo.x * banda(y, ${BANDAS[0][0].toFixed(2)}, ${BANDAS[0][1].toFixed(2)})
                  + uBrillo.y * banda(y, ${BANDAS[1][0].toFixed(2)}, ${BANDAS[1][1].toFixed(2)})
                  + uBrillo.z * banda(y, ${BANDAS[2][0].toFixed(2)}, ${BANDAS[2][1].toFixed(2)})
                  + uBrillo.w * banda(y, ${BANDAS[3][0].toFixed(2)}, ${BANDAS[3][1].toFixed(2)});
          c += uRojo * g * (0.035 + 0.95 * fres * fres + 0.25 * fres) * (0.6 + 0.4 * bajo);
          float l = (1.0 - smoothstep(0.0, 0.028, abs(y - (${BANDAS[1][0].toFixed(2)})))) + (1.0 - smoothstep(0.0, 0.028, abs(y - (${BANDAS[2][0].toFixed(2)}))));
          c += vec3(0.5, 0.58, 0.66) * l * 0.12 * bajo;
          float espuma = 1.0 - smoothstep(0.0, 0.07, abs(vMundo.y - ola));
          c += vec3(0.8, 0.86, 0.92) * espuma * 0.5;
          gl_FragColor.rgb = c;
        }`);
  };
  const iceberg = new Mesh(geo, hielo);
  grupo.add(iceberg);

  // ---------- superficie del agua (detrás del iceberg, hasta el borde de corte) ----------
  const aguaGeo = new PlaneGeometry(240, 120, 1, 1);
  aguaGeo.rotateX(-Math.PI / 2);
  aguaGeo.translate(0, 0, FRENTE - 60);
  const aguaOpacidad = { value: 1 };
  const aguaMat = new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { uTiempo: tiempo, uOpacidad: aguaOpacidad },
    vertexShader: `varying vec3 vMundo; void main(){ vec4 m = modelMatrix * vec4(position,1.0); vMundo = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }`,
    fragmentShader: `
      varying vec3 vMundo; uniform float uTiempo; uniform float uOpacidad;
      void main(){
        vec2 p = vMundo.xz; float t = uTiempo;
        vec2 g = vec2(cos(p.x * 1.2 + t * 0.8), sin(p.y * 1.05 - t * 0.6)) * 0.06
               + vec2(cos(p.x * 0.6 - p.y * 0.9 + t * 0.55), sin(p.x * 0.45 + p.y * 1.5 + t * 0.7)) * 0.05
               + vec2(sin(p.x * 3.3 + p.y * 2.1 + t * 1.6), cos(p.x * 2.6 - p.y * 3.4 + t * 1.25)) * 0.018;
        vec3 n = normalize(vec3(g.x, 1.0, g.y));
        vec3 vista = normalize(cameraPosition - vMundo);
        float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, vista), 0.0), 5.0);
        vec3 refl = mix(vec3(0.07,0.075,0.08), vec3(0.2,0.215,0.23), fres);
        vec3 luz = normalize(vec3(0.35, 0.5, -1.0));
        float brillo = pow(max(dot(reflect(-luz, n), vista), 0.0), 90.0);
        vec3 c = mix(vec3(0.045,0.06,0.07), refl, fres) + vec3(0.75,0.8,0.86) * brillo * 0.5;
        float d = length(vMundo.xz - cameraPosition.xz);
        c = mix(c, vec3(0.115,0.12,0.13), smoothstep(16.0, 70.0, d));
        float borde = 1.0 - smoothstep(0.0, 0.07, ${FRENTE.toFixed(2)} - vMundo.z);
        c += vec3(0.55,0.6,0.66) * borde * 0.6;
        gl_FragColor = vec4(c, 0.94 * uOpacidad);
      }`,
  });
  const agua = new Mesh(aguaGeo, aguaMat);
  agua.renderOrder = 2;
  escena.add(agua);

  // ---------- volumen de agua adelante: niebla de profundidad y haces de luz ----------
  const volGeo = new PlaneGeometry(240, 14, 1, 1);
  volGeo.translate(0, -7, FRENTE);
  const volMat = new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { uTiempo: tiempo, uOpacidad: aguaOpacidad },
    vertexShader: `varying vec3 vMundo; void main(){ vec4 m = modelMatrix * vec4(position,1.0); vMundo = m.xyz; gl_Position = projectionMatrix * viewMatrix * m; }`,
    fragmentShader: `
      varying vec3 vMundo; uniform float uTiempo; uniform float uOpacidad;
      void main(){
        float prof = clamp(-vMundo.y / 6.0, 0.0, 1.0);
        float rayo = pow(max(0.0, sin(vMundo.x * 0.9 + vMundo.y * 0.55 + sin(uTiempo * 0.18 + vMundo.x * 0.3) * 0.8)), 10.0);
        rayo *= (1.0 - prof) * 0.07;
        float a = 0.06 + 0.5 * prof * prof;
        vec3 c = mix(vec3(0.07,0.09,0.105), vec3(0.03,0.033,0.036), prof) + vec3(0.7,0.76,0.82) * rayo;
        float linea = 1.0 - smoothstep(0.0, 0.035, -vMundo.y);
        c += vec3(0.6,0.66,0.72) * linea * 0.5;
        gl_FragColor = vec4(c, clamp(a + rayo + linea * 0.45, 0.0, 0.9) * uOpacidad);
      }`,
  });
  const volumen = new Mesh(volGeo, volMat);
  volumen.renderOrder = 3;
  escena.add(volumen);

  // ---------- anclas de los conectores (en coordenadas locales del iceberg) ----------
  const anclas = ANCLAS_Y.map((y) => {
    const r = radio(y, ANGULO_ANCLA) * 0.98;
    return new Vector3(Math.cos(ANGULO_ANCLA) * r + inclinacion(y), y, Math.sin(ANGULO_ANCLA) * r);
  });

  // ---------- estado ----------
  let ancho = 1, alto = 1, movil = false;
  let visible = false, corriendo = false, cuadro = 0, listo = false, destruido = false;
  const t0 = performance.now();
  let ultimo = t0;
  let entrada = o.reducido ? 1 : 0;
  const dprMax = Math.min(window.devicePixelRatio || 1, matchMedia("(max-width: 760px)").matches ? 1.6 : 1.75);
  let dpr = dprMax;
  const tiempos: number[] = [];
  const raton = new Vector2(0, 0), ratonSuave = new Vector2(0, 0);
  const objetivo = new Vector3(0, -1.6, 0);
  const tmp = new Vector3();

  const encuadrar = () => {
    camara.aspect = ancho / alto;
    const tanV = Math.tan((camara.fov * Math.PI) / 360);
    const necesitoAlto = (CIMA - FONDO) + 1.35;
    const necesitoAncho = 5.9;
    const dist = Math.max(necesitoAlto / (2 * tanV), necesitoAncho / (2 * tanV * camara.aspect));
    camara.position.set(0, 1.2, dist);
    // en PC el iceberg va a la izquierda (los rótulos ocupan la derecha)
    const mitadAncho = dist * tanV * camara.aspect;
    grupo.position.x = movil ? 0 : -mitadAncho * 0.42;
    objetivo.set(0, -1.62, 0);
    camara.lookAt(objetivo);
    camara.updateProjectionMatrix();
  };

  const proyectar = () => {
    grupo.updateMatrixWorld();
    const pts = anclas.map((a) => {
      tmp.copy(a).applyMatrix4(grupo.matrixWorld).project(camara);
      return { x: (tmp.x * 0.5 + 0.5) * ancho, y: (-tmp.y * 0.5 + 0.5) * alto };
    });
    o.alProyectar(pts);
  };

  const dibujar = (ahora: number) => {
    if (destruido) return;
    const dt = Math.min(0.05, (ahora - ultimo) / 1000);
    ultimo = ahora;
    const t = (ahora - t0) / 1000;
    tiempo.value = o.reducido ? 8 : t;

    // entrada: el iceberg gira y crece desde la línea de flotación (y = 0 no se mueve) mientras aparece el agua.
    // Es solo el lienzo: los textos ya están en la página.
    if (entrada < 1) entrada = Math.min(1, entrada + dt / 2.2);
    const e = 1 - Math.pow(1 - entrada, 3);
    aguaOpacidad.value = 0.35 + 0.65 * e;
    grupo.scale.setScalar(0.9 + 0.1 * e);
    const flotar = o.reducido ? 0 : Math.sin(t * 0.7) * 0.03;
    grupo.position.y = flotar;
    grupo.rotation.y = (o.reducido ? 0.15 : 0.15 + Math.sin(t * 0.13) * 0.16) - (1 - e) * 0.6;
    grupo.rotation.z = o.reducido ? 0 : Math.sin(t * 0.45) * 0.008;

    // brillo de la capa activa (sube y baja suave)
    const k = 1 - Math.exp(-dt * 7);
    brillo.value.x += (meta.x - brillo.value.x) * k;
    brillo.value.y += (meta.y - brillo.value.y) * k;
    brillo.value.z += (meta.z - brillo.value.z) * k;
    brillo.value.w += (meta.w - brillo.value.w) * k;

    // paralaje suave con el mouse (solo PC, sin movimiento reducido)
    if (!o.reducido && !movil) {
      ratonSuave.lerp(raton, 1 - Math.exp(-dt * 2.5));
      camara.position.x = ratonSuave.x * 0.45;
      camara.position.y = 1.2 + ratonSuave.y * 0.18;
      camara.lookAt(objetivo);
    }

    renderer.render(escena, camara);
    proyectar();
    if (!listo) { listo = true; o.alListo(); }

    // resolución adaptativa
    tiempos.push(dt * 1000);
    if (tiempos.length >= 50) {
      const prom = tiempos.reduce((a, b) => a + b, 0) / tiempos.length;
      tiempos.length = 0;
      if (prom > 24 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); renderer.setSize(ancho, alto, false); }
      else if (prom < 13 && dpr < dprMax) { dpr = Math.min(dprMax, dpr + 0.25); renderer.setPixelRatio(dpr); renderer.setSize(ancho, alto, false); }
    }

    cuadro = requestAnimationFrame(dibujar);
  };

  const arrancar = () => {
    if (corriendo || destruido || !visible || document.hidden) return;
    corriendo = true; ultimo = performance.now();
    cuadro = requestAnimationFrame(dibujar);
  };
  const parar = () => { corriendo = false; cancelAnimationFrame(cuadro); };
  const alCambiarVisibilidad = () => (document.hidden ? parar() : arrancar());
  document.addEventListener("visibilitychange", alCambiarVisibilidad);

  // ---------- elegir una capa tocando el iceberg ----------
  const rayo = new Raycaster();
  const puntero = new Vector2();
  const capaEn = (ev: PointerEvent) => {
    const b = o.canvas.getBoundingClientRect();
    puntero.set(((ev.clientX - b.left) / b.width) * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1);
    rayo.setFromCamera(puntero, camara);
    const hit = rayo.intersectObject(iceberg, false)[0];
    if (!hit) return -1;
    const yLocal = iceberg.worldToLocal(hit.point.clone()).y;
    return BANDAS.findIndex(([a, b2]) => yLocal >= a && yLocal < b2);
  };
  let abajo: { x: number; y: number } | null = null;
  const alBajar = (ev: PointerEvent) => { abajo = { x: ev.clientX, y: ev.clientY }; };
  const alSoltar = (ev: PointerEvent) => {
    if (!abajo || Math.hypot(ev.clientX - abajo.x, ev.clientY - abajo.y) > 8) { abajo = null; return; }
    abajo = null;
    const c = capaEn(ev);
    if (c >= 0) o.alElegir(c);
  };
  let pendiente = false;
  const alMover = (ev: PointerEvent) => {
    const b = o.canvas.getBoundingClientRect();
    raton.set(((ev.clientX - b.left) / b.width) * 2 - 1, -(((ev.clientY - b.top) / b.height) * 2 - 1));
    if (ev.pointerType !== "mouse" || pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => { pendiente = false; o.canvas.style.cursor = capaEn(ev) >= 0 ? "pointer" : ""; });
  };
  o.canvas.addEventListener("pointerdown", alBajar);
  o.canvas.addEventListener("pointerup", alSoltar);
  o.canvas.addEventListener("pointermove", alMover);

  const alPerderContexto = (ev: Event) => { ev.preventDefault(); parar(); o.alFallar(); };
  o.canvas.addEventListener("webglcontextlost", alPerderContexto);

  return {
    activar(capa) {
      meta.set(capa === 0 ? 1 : 0, capa === 1 ? 1 : 0, capa === 2 ? 1 : 0, capa === 3 ? 1 : 0);
    },
    setVisible(vis) {
      visible = vis;
      if (vis) arrancar(); else parar();
    },
    medir(w, h, esMovil) {
      ancho = Math.max(1, Math.round(w)); alto = Math.max(1, Math.round(h)); movil = esMovil;
      renderer.setPixelRatio(dpr);
      renderer.setSize(ancho, alto, false);
      encuadrar();
      if (!corriendo) { renderer.render(escena, camara); proyectar(); }
    },
    destruir() {
      destruido = true;
      parar();
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
      o.canvas.removeEventListener("pointerdown", alBajar);
      o.canvas.removeEventListener("pointerup", alSoltar);
      o.canvas.removeEventListener("pointermove", alMover);
      o.canvas.removeEventListener("webglcontextlost", alPerderContexto);
      [geo, aguaGeo, volGeo, fondo.geometry].forEach((g) => g.dispose());
      [hielo, aguaMat, volMat, fondoMat].forEach((m) => m.dispose());
      entorno.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
