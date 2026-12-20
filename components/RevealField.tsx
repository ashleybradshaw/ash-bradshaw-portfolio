"use client";

import { useEffect, useRef, useState } from "react";

const VERT = `#version 300 es
in vec2 a;
void main(){gl_Position=vec4(a,0.0,1.0);}
`;

function fragSource(precision: "highp" | "mediump", lite = false) {
  return `#version 300 es
precision ${precision} float;
uniform sampler2D uTexture;
uniform vec2 uResolution;
uniform vec2 uImageSize;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseVel;
uniform float uScroll;
uniform float uScrollVel;
uniform vec3 uCover;
uniform vec2 uFocus;
uniform float uReveal;
uniform float uNoiseScale;
uniform float uSoftness;
uniform float uMagnify;
uniform float uRefract;
uniform float uChroma;
uniform float uCursorRadius;
uniform float uGrain;
uniform float uScrollStretch;
uniform float uBoxMode;
out vec4 fragColor;

vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x,289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod(i,289.0);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=1.0/7.0;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}

vec2 getCoverUV(vec2 uv, vec2 resolution, vec2 texSize){
  float rs=resolution.x/resolution.y;
  float ri=texSize.x/texSize.y;
  vec2 newUv=uv;
  if(rs>ri){
    float scale=ri/rs;
    newUv.y=uv.y*scale+(1.0-scale)*(1.0-uFocus.y);
  }else{
    float scale=rs/ri;
    newUv.x=uv.x*scale+(1.0-scale)*uFocus.x;
  }
  return newUv;
}

float revealField(vec2 p){
  float t=uTime*0.14;
  float scrollShift=uScroll*0.34;
  float stretch=1.0+uScrollStretch*min(abs(uScrollVel)*0.90,0.70);
  vec2 domain=vec2(p.x,(p.y-scrollShift)/stretch)*uNoiseScale;
  float n1=snoise(vec3(domain,t));
  float n2=snoise(vec3(domain*2.08+vec2(3.1,-1.7),t*1.35));
  float n3=snoise(vec3(domain*4.15+vec2(-2.4,4.3),t*1.8));
  float field=(n1*0.66+n2*0.25+n3*0.09)*0.5+0.5;
  vec2 c1=vec2(sin(t*1.1)*0.44,cos(t*0.85)*0.28);
  vec2 c2=vec2(cos(t*0.75+2.1)*0.48,sin(t*0.95+1.2)*0.30);
  float blob1=smoothstep(0.56,0.0,length(p-c1));
  float blob2=smoothstep(0.52,0.0,length(p-c2));
  field+=(blob1+blob2)*0.16;
  vec2 mouseAspect=(uMouse-0.5)*vec2(uResolution.x/uResolution.y,1.0);
  float dMouse=length(p-mouseAspect);
  float dynamicRadius=uCursorRadius*(1.0+min(uMouseVel*1.8,0.45));
  if(dynamicRadius>0.001){
    float cursorBlob=smoothstep(dynamicRadius,dynamicRadius*0.14,dMouse+(n2*0.055));
    field=max(field,mix(field,1.0,cursorBlob*0.90));
  }
  field+=min(abs(uScrollVel)*0.18,0.15);
  return field;
}

float hash12(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*0.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}

vec2 containUv(vec2 uv, out float inside){
  float rs=uResolution.x/max(uResolution.y,1.0);
  float ri=uImageSize.x/max(uImageSize.y,1.0);
  vec2 fitted=uv;
  inside=1.0;
  if(rs>ri){
    float scale=ri/rs;
    fitted.x=(uv.x-0.5)/scale+0.5;
    if(fitted.x<0.0||fitted.x>1.0) inside=0.0;
  }else if(ri>rs){
    float scale=rs/ri;
    fitted.y=(uv.y-0.5)/scale+0.5;
    if(fitted.y<0.0||fitted.y>1.0) inside=0.0;
  }
  return fitted;
}

void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  vec2 aspect=vec2(uResolution.x/uResolution.y,1.0);
  vec2 p=(uv-0.5)*aspect;
  float eps=0.004;
  float f0=revealField(p);
${lite ? "  // Lite (mobile): skip the two neighbour field evaluations; the rim gradient only drives subtle refraction." : ""}
  float fx=${lite ? "f0" : "revealField(p+vec2(eps,0.0))"};
  float fy=${lite ? "f0" : "revealField(p+vec2(0.0,eps))"};
  vec2 grad=${lite ? "vec2(0.0)" : "vec2(fx-f0,fy-f0)/eps"};
  float cutoff=1.0-uReveal;
  float mask=uReveal<=0.0?0.0:(uReveal>=1.0?1.0:smoothstep(cutoff-uSoftness,cutoff+uSoftness,f0));
  float rim=mask*(1.0-mask)*4.0;
  vec2 refractOffset=-grad*rim*uRefract*0.18;
  vec2 magnifyOffset=-grad*mask*uMagnify*0.14;
  float inside=1.0;
  vec2 baseUv;
  if(uBoxMode>0.5){
    baseUv=containUv(uv,inside);
  }else{
    baseUv=getCoverUV(uv,uResolution,uImageSize);
  }
  vec3 color=uCover;
  bool sampleImage=uBoxMode>0.5? (mask>0.0 && inside>0.5) : true;
  if(sampleImage){
    baseUv.y+=uScroll*0.045;
    vec2 displacedUv=clamp(baseUv+refractOffset+magnifyOffset,0.001,0.999);
    vec2 chromaShift=grad*(rim+min(abs(uScrollVel),0.55))*uChroma*0.16;
    float r=texture(uTexture,clamp(displacedUv+chromaShift,0.001,0.999)).r;
    float g=texture(uTexture,displacedUv).g;
    float b=texture(uTexture,clamp(displacedUv-chromaShift,0.001,0.999)).b;
    vec3 imageColor=vec3(r,g,b);
    imageColor+=rim*0.038;
    color=mix(uCover,imageColor,mask);
  }
  float grain=(hash12(gl_FragCoord.xy+fract(uTime)*100.0)-0.5)*uGrain;
  if(uBoxMode>0.5){
    float edge=smoothstep(0.0,0.06,uv.x)*smoothstep(0.0,0.06,1.0-uv.x);
    edge*=smoothstep(0.0,0.06,uv.y)*smoothstep(0.0,0.06,1.0-uv.y);
    grain*=edge;
  }
  color+=grain;
  fragColor=vec4(color,1.0);
}
`;
}

const HERO_REVEAL = {
  reveal: 0.3,
  noiseScale: 1.85,
  softness: 0.26,
  magnify: 0.03,
  refract: 0.018,
  chroma: 0.005,
  cursorRadius: 0.28,
  grain: 0.038,
  scrollStretch: 1,
  renderScale: 1,
  timeScale: 1,
  framing: "bleed" as "bleed" | "box",
};

const DEFAULT_COVER: [number, number, number] = [19 / 255, 1 / 255, 76 / 255];

function parseCssColor(value: string): [number, number, number] | null {
  const hex = value.trim();
  const short = /^#?([0-9a-f]{3})$/i.exec(hex);
  const digits = short
    ? short[1]
        .split("")
        .map((channel) => `${channel}${channel}`)
        .join("")
    : /^#?([0-9a-f]{6})$/i.exec(hex)?.[1];
  if (!digits) {
    return null;
  }
  const n = Number.parseInt(digits, 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

let shaderWarned = false;

function warnOnce(message: string) {
  if (shaderWarned) {
    return;
  }
  shaderWarned = true;
  console.warn(message);
}

type RevealFieldProps = {
  src: string;
  width: number;
  height: number;
  focus?: [number, number];
  className?: string;
};

export default function RevealField({
  src,
  width,
  height,
  focus = [0.5, 0.5],
  className = "",
}: RevealFieldProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const focusRef = useRef(focus);
  const [blocked, setBlocked] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    focusRef.current = focus;
  }, [focus]);

  useEffect(() => {
    if (blocked) {
      return;
    }

    const root = rootRef.current;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!root || !canvas || !img) {
      return;
    }

    let gl: WebGL2RenderingContext | null = null;
    let frame = 0;
    let visible = false;
    let cancelled = false;
    let texReady = false;
    let revealed = false;
    const imageSize: [number, number] = [width, height];
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vel: 0, inside: false };
    const scroll = { current: 0, field: 0, vel: 0 };
    const measureScroll = () => {
      const viewport = Math.max(window.innerHeight, 1);
      const y = window.scrollY;
      return {
        raw: y / viewport,
        field: Math.max(0, y) / viewport,
      };
    };
    const snapScroll = () => {
      const next = measureScroll();
      scroll.current = next.raw;
      scroll.field = next.field;
      scroll.vel = 0;
    };
    snapScroll();
    let cursorRadius = 0;
    let cover: [number, number, number] = DEFAULT_COVER;
    let lastAccent = "";
    const syncCover = () => {
      const accent = getComputedStyle(document.documentElement)
        .getPropertyValue("--hero-accent")
        .trim();
      if (accent === lastAccent) {
        return;
      }
      lastAccent = accent;
      cover = parseCssColor(accent) ?? DEFAULT_COVER;
    };
    const finePointer = window.matchMedia("(pointer: fine)");
    // Mobile / coarse pointers: leaner rendering. DPR 1 (about 2.25x fewer fragments than 1.5),
    // lite shader (one field evaluation per pixel instead of three), ~30fps ambient drift.
    const coarsePointer = window.matchMedia("(pointer: coarse)");
    const isLite = () => coarsePointer.matches || window.innerWidth < 768;
    const lite = isLite();
    // Touch scrub: a finger held on the portrait drives the cursor reveal; vertical scroll stays native (pan-y).
    let touchScrub = false;
    const pointerRevealOn = () => finePointer.matches || touchScrub;
    const startTime = performance.now();

    const stop = () => {
      if (!frame) {
        return;
      }
      window.cancelAnimationFrame(frame);
      frame = 0;
    };

    let program: WebGLProgram | null = null;
    let vs: WebGLShader | null = null;
    let fs: WebGLShader | null = null;
    let buffer: WebGLBuffer | null = null;
    let texture: WebGLTexture | null = null;
    let loc: Record<string, WebGLUniformLocation | null> = {};

    const release = (lose = false) => {
      stop();
      const context = gl;
      const deadProgram = program;
      const deadVs = vs;
      const deadFs = fs;
      const deadBuffer = buffer;
      const deadTexture = texture;
      gl = null;
      program = null;
      vs = null;
      fs = null;
      buffer = null;
      texture = null;
      if (!context || context.isContextLost()) {
        return;
      }
      if (deadProgram) {
        context.deleteProgram(deadProgram);
      }
      if (deadVs) {
        context.deleteShader(deadVs);
      }
      if (deadFs) {
        context.deleteShader(deadFs);
      }
      if (deadBuffer) {
        context.deleteBuffer(deadBuffer);
      }
      if (deadTexture) {
        context.deleteTexture(deadTexture);
      }
      if (lose) {
        context.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };

    const paint = (now: number) => {
      if (!gl || !program || !texReady || gl.isContextLost()) {
        return;
      }
      syncCover();
      const scale =
        (lite ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)) * HERO_REVEAL.renderScale;
      const viewWidth = Math.max(1, Math.floor(root.clientWidth * scale));
      const viewHeight = Math.max(1, Math.floor(root.clientHeight * scale));
      if (canvas.width !== viewWidth || canvas.height !== viewHeight) {
        canvas.width = viewWidth;
        canvas.height = viewHeight;
        gl.useProgram(program);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform3fv(loc.cover, cover);
      gl.uniform2f(loc.focus, focusRef.current[0], focusRef.current[1]);
      gl.uniform2f(loc.resolution, canvas.width, canvas.height);
      gl.uniform2f(loc.imageSize, imageSize[0], imageSize[1]);
      gl.uniform1f(loc.time, (now - startTime) * 0.001 * HERO_REVEAL.timeScale);

      const prevX = pointer.x;
      const prevY = pointer.y;
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      const instMouse = Math.hypot(pointer.x - prevX, pointer.y - prevY) * 18;
      pointer.vel += (instMouse - pointer.vel) * 0.12;

      const prevScroll = scroll.current;
      const nextScroll = measureScroll();
      scroll.current += (nextScroll.raw - scroll.current) * 0.09;
      const instScroll = (scroll.current - prevScroll) * 24;
      scroll.vel += (instScroll - scroll.vel) * 0.14;
      scroll.field += (nextScroll.field - scroll.field) * 0.09;

      const targetRadius =
        pointerRevealOn() && pointer.inside ? HERO_REVEAL.cursorRadius : 0;
      cursorRadius = pointerRevealOn()
        ? cursorRadius + (targetRadius - cursorRadius) * 0.08
        : cursorRadius + (0 - cursorRadius) * 0.08;

      gl.uniform2f(loc.mouse, pointer.x, pointer.y);
      gl.uniform1f(loc.mouseVel, pointer.vel);
      gl.uniform1f(loc.scroll, scroll.field);
      gl.uniform1f(loc.scrollVel, scroll.vel);
      gl.uniform1f(loc.reveal, HERO_REVEAL.reveal);
      gl.uniform1f(loc.noiseScale, HERO_REVEAL.noiseScale);
      gl.uniform1f(loc.softness, HERO_REVEAL.softness);
      gl.uniform1f(loc.magnify, HERO_REVEAL.magnify);
      gl.uniform1f(loc.refract, HERO_REVEAL.refract);
      gl.uniform1f(loc.chroma, HERO_REVEAL.chroma);
      gl.uniform1f(loc.cursorRadius, cursorRadius);
      gl.uniform1f(loc.grain, HERO_REVEAL.grain);
      gl.uniform1f(loc.scrollStretch, HERO_REVEAL.scrollStretch);
      gl.uniform1f(loc.boxMode, HERO_REVEAL.framing === "box" ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!revealed) {
        revealed = true;
        if (!cancelled) {
          setReady(true);
        }
      }
    };

    const LITE_FRAME_MS = 1000 / 30;
    let lastPaint = 0;
    const draw = (now: number) => {
      frame = 0;
      if (!visible || document.visibilityState !== "visible") {
        return;
      }
      // Lite: paint at ~30fps. The mist drifts slowly, so this halves GPU work without visible stepping.
      if (!lite || now - lastPaint >= LITE_FRAME_MS - 1) {
        lastPaint = now;
        paint(now);
      }
      frame = window.requestAnimationFrame(draw);
    };

    const start = () => {
      if (frame || !visible || document.visibilityState !== "visible" || !texReady) {
        return;
      }
      frame = window.requestAnimationFrame(draw);
    };

    const boot = () => {
      release(false);
      revealed = false;
      if (!cancelled) {
        setReady(false);
      }
      gl = canvas.getContext("webgl2", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      });
      if (!gl) {
        setBlocked(true);
        return;
      }

      const compile = (type: number, source: string) => {
        const shader = gl!.createShader(type);
        if (!shader) {
          return null;
        }
        gl!.shaderSource(shader, source);
        gl!.compileShader(shader);
        if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) {
          warnOnce(gl!.getShaderInfoLog(shader) || "Reveal shader failed to compile");
          gl!.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const format = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
      const precision = format && format.precision > 0 ? "highp" : "mediump";
      vs = compile(gl.VERTEX_SHADER, VERT);
      fs = compile(gl.FRAGMENT_SHADER, fragSource(precision, lite));
      if (!vs || !fs) {
        setBlocked(true);
        release();
        return;
      }
      program = gl.createProgram();
      if (!program) {
        setBlocked(true);
        release();
        return;
      }
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.bindAttribLocation(program, 0, "a");
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        warnOnce(gl.getProgramInfoLog(program) || "Reveal shader failed to link");
        setBlocked(true);
        release();
        return;
      }
      gl.useProgram(program);
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW,
      );
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      loc = {
        texture: gl.getUniformLocation(program, "uTexture"),
        resolution: gl.getUniformLocation(program, "uResolution"),
        imageSize: gl.getUniformLocation(program, "uImageSize"),
        time: gl.getUniformLocation(program, "uTime"),
        mouse: gl.getUniformLocation(program, "uMouse"),
        mouseVel: gl.getUniformLocation(program, "uMouseVel"),
        scroll: gl.getUniformLocation(program, "uScroll"),
        scrollVel: gl.getUniformLocation(program, "uScrollVel"),
        cover: gl.getUniformLocation(program, "uCover"),
        focus: gl.getUniformLocation(program, "uFocus"),
        reveal: gl.getUniformLocation(program, "uReveal"),
        noiseScale: gl.getUniformLocation(program, "uNoiseScale"),
        softness: gl.getUniformLocation(program, "uSoftness"),
        magnify: gl.getUniformLocation(program, "uMagnify"),
        refract: gl.getUniformLocation(program, "uRefract"),
        chroma: gl.getUniformLocation(program, "uChroma"),
        cursorRadius: gl.getUniformLocation(program, "uCursorRadius"),
        grain: gl.getUniformLocation(program, "uGrain"),
        scrollStretch: gl.getUniformLocation(program, "uScrollStretch"),
        boxMode: gl.getUniformLocation(program, "uBoxMode"),
      };

      texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(loc.texture, 0);
      syncCover();
      gl.uniform3fv(loc.cover, cover);

      const upload = () => {
        if (!gl || gl.isContextLost() || !img.naturalWidth) {
          return;
        }
        void createImageBitmap(img)
          .then((bitmap) => {
            if (!gl || gl.isContextLost()) {
              bitmap.close();
              return;
            }
            imageSize[0] = bitmap.width;
            imageSize[1] = bitmap.height;
            bitmap.close();
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            texReady = true;
            start();
          })
          .catch(() => {
            setBlocked(true);
          });
      };

      const arm = () => {
        const run = () => {
          if (img.decode) {
            void img.decode().then(upload).catch(upload);
          } else {
            upload();
          }
        };
        if (img.complete && img.naturalWidth) {
          run();
        } else {
          img.addEventListener("load", run, { once: true });
        }
      };
      arm();
    };

    // Cache the canvas rect so pointer moves never force layout mid-scroll.
    let cachedRect: DOMRect | null = null;
    const invalidateRect = () => {
      cachedRect = null;
    };
    const onPointer = (event: PointerEvent) => {
      if (!cachedRect) {
        cachedRect = canvas.getBoundingClientRect();
      }
      const rect = cachedRect;
      const boxWidth = Math.max(rect.width, 1);
      const boxHeight = Math.max(rect.height, 1);
      pointer.tx = (event.clientX - rect.left) / boxWidth;
      pointer.ty = 1 - (event.clientY - rect.top) / boxHeight;
      pointer.inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      if (visible) {
        start();
      } else {
        stop();
      }
    });
    io.observe(root);
    window.addEventListener("scroll", invalidateRect, { passive: true });
    window.addEventListener("resize", invalidateRect, { passive: true });

    const onVisibility = () => {
      if (document.visibilityState !== "visible") {
        stop();
      } else {
        start();
      }
    };

    const onLost = (event: Event) => {
      event.preventDefault();
      if (cancelled) {
        return;
      }
      stop();
      texReady = false;
      revealed = false;
      gl = null;
      setReady(false);
    };

    const onRestored = () => {
      if (!cancelled) {
        boot();
      }
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    const onTouchDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse") return;
      onPointer(event);
      if (pointer.inside) touchScrub = true;
    };
    const onTouchEnd = (event: PointerEvent) => {
      if (event.pointerType === "mouse") return;
      touchScrub = false;
      pointer.inside = false;
    };
    window.addEventListener("pointerdown", onTouchDown, { passive: true });
    window.addEventListener("pointerup", onTouchEnd, { passive: true });
    window.addEventListener("pointercancel", onTouchEnd, { passive: true });
    const previousTouchAction = root.style.touchAction;
    root.style.touchAction = "pan-y";
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    boot();

    return () => {
      cancelled = true;
      release(!canvas.isConnected);
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", invalidateRect);
      window.removeEventListener("resize", invalidateRect);
      window.removeEventListener("pointerdown", onTouchDown);
      window.removeEventListener("pointerup", onTouchEnd);
      window.removeEventListener("pointercancel", onTouchEnd);
      root.style.touchAction = previousTouchAction;
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
    };
  }, [blocked, height, src, width]);

  if (blocked) {
    return null;
  }

  return (
    <div ref={rootRef} className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={src}
        alt=""
        width={width}
        height={height}
        aria-hidden="true"
        decoding="async"
        className="pointer-events-none absolute size-0 opacity-0"
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 block h-full w-full"
        style={{
          opacity: ready ? 1 : 0,
          transition: "opacity 400ms ease-in-out",
        }}
      />
    </div>
  );
}
