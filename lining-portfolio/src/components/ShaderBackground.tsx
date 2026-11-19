"use client";

import { useEffect, useRef } from "react";

const vertexSource = `#version 300 es
in vec2 aPosition;

void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const fragmentSource = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uTime;
uniform vec3 uBase;
uniform vec3 uTint;

out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  vec2 m = vec2(uMouse.x * aspect, uMouse.y);

  float wave = sin(p.x * 3.0 + uTime * 0.5) + sin(p.y * 4.0 - uTime * 0.35);
  wave = wave * 0.25 + 0.5;

  float glow = exp(-3.0 * distance(p, m));
  float amount = 0.1 * wave + 0.35 * glow;
  outColor = vec4(mix(uBase, uTint, amount), 1.0);
}`;

const palettes = {
  light: {
    base: new Float32Array([0.906, 0.906, 0.906]),
    tint: new Float32Array([0.55, 0.62, 1.0]),
  },
  dark: {
    base: new Float32Array([0.035, 0.035, 0.08]),
    tint: new Float32Array([0.12, 0.16, 0.58]),
  },
};

function compile(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error("Unable to create WebGL shader");
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) ?? "Shader compilation failed";
    gl.deleteShader(shader);
    throw new Error(message);
  }

  return shader;
}

export default function ShaderBackground({
  variant = "light",
}: {
  variant?: keyof typeof palettes;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2");
    if (!gl) return;

    let vertexShader: WebGLShader | null = null;
    let fragmentShader: WebGLShader | null = null;
    let program: WebGLProgram | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let buffer: WebGLBuffer | null = null;

    try {
      vertexShader = compile(gl, gl.VERTEX_SHADER, vertexSource);
      fragmentShader = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
      program = gl.createProgram();
      if (!program) throw new Error("Unable to create WebGL program");

      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) ?? "Program link failed");
      }

      gl.useProgram(program);
      vao = gl.createVertexArray();
      buffer = gl.createBuffer();
      if (!vao || !buffer) throw new Error("Unable to create WebGL geometry");

      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW,
      );

      const positionLocation = gl.getAttribLocation(program, "aPosition");
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

      const resolutionLocation = gl.getUniformLocation(program, "uResolution");
      const mouseLocation = gl.getUniformLocation(program, "uMouse");
      const timeLocation = gl.getUniformLocation(program, "uTime");
      const baseLocation = gl.getUniformLocation(program, "uBase");
      const tintLocation = gl.getUniformLocation(program, "uTint");
      if (
        resolutionLocation === null ||
        mouseLocation === null ||
        timeLocation === null ||
        baseLocation === null ||
        tintLocation === null
      ) {
        throw new Error("Unable to find WebGL shader uniforms");
      }

      const palette = palettes[variant];
      const target = { x: 0.5, y: 0.5 };
      const current = { x: 0.5, y: 0.5 };
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const start = performance.now();
      let raf = 0;
      let isInView = true;

      const onPointerMove = (event: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        target.x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
        target.y = Math.min(
          1,
          Math.max(0, 1 - (event.clientY - rect.top) / rect.height),
        );
      };

      const render = (now: number) => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = Math.floor(canvas.clientWidth * dpr);
        const height = Math.floor(canvas.clientHeight * dpr);

        if (width > 0 && height > 0) {
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }
          gl.viewport(0, 0, width, height);

          current.x += (target.x - current.x) * 0.08;
          current.y += (target.y - current.y) * 0.08;

          gl.uniform2f(resolutionLocation, width, height);
          gl.uniform2f(mouseLocation, current.x, current.y);
          gl.uniform1f(timeLocation, reduceMotion ? 0 : (now - start) / 1000);
          gl.uniform3fv(baseLocation, palette.base);
          gl.uniform3fv(tintLocation, palette.tint);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }

        if (!reduceMotion && isInView && !document.hidden) {
          raf = requestAnimationFrame(render);
        }
      };

      const startRendering = () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(render);
      };
      const stopRendering = () => cancelAnimationFrame(raf);
      const observer = new IntersectionObserver(([entry]) => {
        isInView = entry.isIntersecting;
        if (isInView && !document.hidden) startRendering();
        else stopRendering();
      });
      observer.observe(canvas);

      const onVisibilityChange = () => {
        if (!document.hidden && isInView) startRendering();
        else stopRendering();
      };

      window.addEventListener("pointermove", onPointerMove);
      document.addEventListener("visibilitychange", onVisibilityChange);
      if (reduceMotion) render(start);
      else startRendering();

      return () => {
        stopRendering();
        observer.disconnect();
        window.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        if (buffer) gl.deleteBuffer(buffer);
        if (vao) gl.deleteVertexArray(vao);
        if (program) gl.deleteProgram(program);
        if (vertexShader) gl.deleteShader(vertexShader);
        if (fragmentShader) gl.deleteShader(fragmentShader);
      };
    } catch (error) {
      console.error("Unable to initialize a WebGL background:", error);
      if (buffer) gl.deleteBuffer(buffer);
      if (vao) gl.deleteVertexArray(vao);
      if (program) gl.deleteProgram(program);
      if (vertexShader) gl.deleteShader(vertexShader);
      if (fragmentShader) gl.deleteShader(fragmentShader);
    }
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
