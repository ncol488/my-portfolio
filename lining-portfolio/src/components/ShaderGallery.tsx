"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  images: string[];
  activeIndex: number;
  alt: string;
  className?: string;
};

const transitionDuration = 900;

const vertexSource = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const fragmentSource = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform vec2 uResolution;
uniform vec2 uSizeA;
uniform vec2 uSizeB;
uniform float uHasA;
uniform float uHasB;
uniform vec2 uMouse;
uniform float uHover;
uniform float uTime;
uniform float uProgress;
uniform float uDirection;
out vec4 outColor;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amplitude * noise(p);
    p *= 2.0;
    amplitude *= 0.5;
  }
  return value;
}
vec2 coverUv(vec2 uv, vec2 imageSize) {
  float canvasRatio = uResolution.x / uResolution.y;
  float imageRatio = imageSize.x / imageSize.y;
  vec2 scale = canvasRatio > imageRatio
    ? vec2(1.0, imageRatio / canvasRatio)
    : vec2(canvasRatio / imageRatio, 1.0);
  return (uv - 0.5) * scale + 0.5;
}
vec3 readImage(sampler2D tex, vec2 size, float loaded, vec2 uv, vec2 split) {
  if (loaded < 0.5) return vec3(0.72);
  vec2 point = coverUv(uv, size);
  vec2 offset = split / max(size, vec2(1.0));
  float r = texture(tex, coverUv(uv + offset, size)).r;
  float g = texture(tex, point).g;
  float b = texture(tex, coverUv(uv - offset, size)).b;
  return vec3(r, g, b);
}
void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 delta = (vUv - uMouse) * vec2(aspect, 1.0);
  float dist = length(delta);
  vec2 dir = dist > 0.0001 ? delta / dist : vec2(0.0);
  dir.x /= aspect;
  float falloff = exp(-6.0 * dist) * uHover;
  float ripple = sin(dist * 30.0 - uTime * 4.0) * 0.012 * falloff;
  vec2 uv = vUv + dir * ripple;
  vec2 split = dir * 0.005 * falloff;
  vec3 a = readImage(uTexA, uSizeA, uHasA, uv, split);
  vec3 b = readImage(uTexB, uSizeB, uHasB, uv, split);

  vec2 p = vec2(vUv.x * aspect, vUv.y);
  float s = uDirection > 0.0 ? vUv.x : 1.0 - vUv.x;
  float edge = s + (fbm(p * 4.0 + 3.0) - 0.5) * 0.4;
  float softness = 0.1;
  float front = mix(1.3, -0.3, uProgress);
  float mask = smoothstep(front - softness, front + softness, edge);
  vec3 color = mix(a, b, mask);
  color += mask * (1.0 - mask) * 0.4;
  outColor = vec4(color, 1.0);
}`;

function compile(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to create gallery shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) ?? "Shader compilation failed";
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export default function ShaderGallery({
  images,
  activeIndex,
  alt,
  className = "",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<(index: number) => void>(() => {});
  const initialIndex = useRef(activeIndex);
  const imagesKey = images.join("|");
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    requestRef.current(activeIndex);
  }, [activeIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || images.length === 0) return;

    const gl = canvas.getContext("webgl2");
    if (!gl) {
      setFallback(true);
      return;
    }

    let vertexShader: WebGLShader | null = null;
    let fragmentShader: WebGLShader | null = null;
    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let raf = 0;
    let resizeObserver: ResizeObserver | null = null;

    try {
      vertexShader = compile(gl, gl.VERTEX_SHADER, vertexSource);
      fragmentShader = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
      program = gl.createProgram();
      if (!program) throw new Error("Unable to create gallery program");
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) ?? "Program link failed");
      }
      gl.useProgram(program);
      const linkedProgram = program;

      vao = gl.createVertexArray();
      buffer = gl.createBuffer();
      if (!vao || !buffer) throw new Error("Unable to create gallery geometry");
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW,
      );
      const position = gl.getAttribLocation(program, "aPosition");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

      const uniform = (name: string) =>
        gl.getUniformLocation(linkedProgram, name);
      const resolution = uniform("uResolution");
      const sizeA = uniform("uSizeA");
      const sizeB = uniform("uSizeB");
      const hasA = uniform("uHasA");
      const hasB = uniform("uHasB");
      const mouseLocation = uniform("uMouse");
      const hoverLocation = uniform("uHover");
      const time = uniform("uTime");
      const progressLocation = uniform("uProgress");
      const directionLocation = uniform("uDirection");
      const texA = uniform("uTexA");
      const texB = uniform("uTexB");
      if (
        resolution === null ||
        sizeA === null ||
        sizeB === null ||
        hasA === null ||
        hasB === null ||
        mouseLocation === null ||
        hoverLocation === null ||
        time === null ||
        progressLocation === null ||
        directionLocation === null ||
        texA === null ||
        texB === null
      ) {
        throw new Error("Unable to find gallery shader uniforms");
      }
      gl.uniform1i(texA, 0);
      gl.uniform1i(texB, 1);

      const list = imagesKey.split("|");
      const textures = list.map(() => gl.createTexture());
      if (textures.some((texture) => !texture)) {
        throw new Error("Unable to create gallery textures");
      }
      const loaded = list.map(() => false);
      const sizes = list.map((): [number, number] => [1, 1]);
      const loaders = list.map((src, index) => {
        const image = new window.Image();
        image.onload = () => {
          const texture = textures[index];
          if (!texture) return;
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          sizes[index] = [image.naturalWidth, image.naturalHeight];
          loaded[index] = true;
          wake();
        };
        image.onerror = () => {
          console.error(`Unable to load gallery image: ${src}`);
          setFallback(true);
        };
        image.src = src;
        return image;
      });

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      let from = Math.min(initialIndex.current, list.length - 1);
      let to = from;
      let progress = 1;
      let direction = 1;
      let startTime = 0;
      let hover = 0;
      let hoverTarget = 0;
      let visible = false;
      const start = performance.now();
      const mouse = { x: 0.5, y: 0.5 };

      const render = (now: number) => {
        raf = 0;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = Math.floor(canvas.clientWidth * dpr);
        const height = Math.floor(canvas.clientHeight * dpr);
        if (!width || !height) return;
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        gl.viewport(0, 0, width, height);

        if (progress < 1) {
          const t = Math.min((now - startTime) / transitionDuration, 1);
          progress = reduceMotion ? 1 : ease(t);
          if (progress >= 1) from = to;
        }
        hover += (hoverTarget - hover) * 0.12;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textures[from]);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, textures[to]);
        gl.uniform2f(resolution, width, height);
        gl.uniform2f(sizeA, sizes[from][0], sizes[from][1]);
        gl.uniform2f(sizeB, sizes[to][0], sizes[to][1]);
        gl.uniform1f(hasA, loaded[from] ? 1 : 0);
        gl.uniform1f(hasB, loaded[to] ? 1 : 0);
        gl.uniform2f(mouseLocation, mouse.x, mouse.y);
        gl.uniform1f(hoverLocation, hover);
        gl.uniform1f(time, (now - start) / 1000);
        gl.uniform1f(progressLocation, progress);
        gl.uniform1f(directionLocation, direction);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        if (
          visible &&
          !reduceMotion &&
          (progress < 1 || hoverTarget > 0 || hover > 0.002)
        ) {
          raf = requestAnimationFrame(render);
        }
      };

      const wake = () => {
        if (!raf && visible) raf = requestAnimationFrame(render);
      };
      const request = (index: number) => {
        if (index === to || index < 0 || index >= list.length) return;
        if (reduceMotion) {
          from = to = index;
          progress = 1;
          wake();
          return;
        }
        if (progress < 1) from = progress > 0.5 ? to : from;
        const diff = (index - from + list.length) % list.length;
        direction = diff <= list.length / 2 ? 1 : -1;
        to = index;
        progress = 0;
        startTime = performance.now();
        wake();
      };
      requestRef.current = request;

      const onMove = (event: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
        mouse.y = Math.min(1, Math.max(0, 1 - (event.clientY - rect.top) / rect.height));
        wake();
      };
      const onEnter = () => {
        if (!reduceMotion) hoverTarget = 1;
        wake();
      };
      const onLeave = () => {
        hoverTarget = 0;
        wake();
      };
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerenter", onEnter);
      canvas.addEventListener("pointerleave", onLeave);
      resizeObserver = new ResizeObserver(wake);
      resizeObserver.observe(canvas);
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          if (reduceMotion) render(start);
          else wake();
        } else {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      });
      observer.observe(canvas);

      return () => {
        cancelAnimationFrame(raf);
        requestRef.current = () => {};
        resizeObserver?.disconnect();
        observer.disconnect();
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerenter", onEnter);
        canvas.removeEventListener("pointerleave", onLeave);
        loaders.forEach((image) => {
          image.onload = null;
          image.onerror = null;
        });
        textures.forEach((texture) => {
          if (texture) gl.deleteTexture(texture);
        });
        if (buffer) gl.deleteBuffer(buffer);
        if (vao) gl.deleteVertexArray(vao);
        if (program) gl.deleteProgram(program);
        if (vertexShader) gl.deleteShader(vertexShader);
        if (fragmentShader) gl.deleteShader(fragmentShader);
      };
    } catch (error) {
      console.error("Unable to initialize the project image gallery:", error);
      if (buffer) gl.deleteBuffer(buffer);
      if (vao) gl.deleteVertexArray(vao);
      if (program) gl.deleteProgram(program);
      if (vertexShader) gl.deleteShader(vertexShader);
      if (fragmentShader) gl.deleteShader(fragmentShader);
      setFallback(true);
    }
  }, [images.length, imagesKey]);

  if (fallback) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={images[activeIndex]}
        alt={alt}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={alt}
      className={`block ${className}`}
    />
  );
}
