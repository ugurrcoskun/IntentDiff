'use client';

import React, { useEffect, useRef } from 'react';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

/**
 * 21st.dev-inspired Apple Liquid Silk / Dark Aurora WebGL Fragment Shader.
 * Zero-dependency, GPU-accelerated flowing satin ribbons in midnight obsidian,
 * titanium silver, sapphire blue, and subtle iridescent violet/teal highlights.
 */
const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_mouse;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;
    vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);

    // Subtle pointer parallax swirl
    vec2 mouseOffset = (u_mouse - 0.5) * 0.25;
    p += mouseOffset;

    float t = u_time * 0.16;

    // Domain-warped flowing silk coordinates
    vec2 q = vec2(
      fbm(p * 1.35 + vec2(t * 0.6, -t * 0.4)),
      fbm(p * 1.35 + vec2(-t * 0.5, t * 0.7) + vec2(4.2, 1.8))
    );

    vec2 r = vec2(
      fbm(p * 1.6 + 2.4 * q + vec2(1.7, 9.2) + 0.15 * t),
      fbm(p * 1.6 + 2.4 * q + vec2(8.3, 2.8) - 0.12 * t)
    );

    float f = fbm(p * 1.2 + 2.2 * r);

    // Silk ridge sheen (satin specular fold lines)
    float ridge = sin((p.x * 2.2 + p.y * 1.4 + f * 4.5 + t * 1.1) * 3.14159);
    ridge = pow(0.5 + 0.5 * ridge, 3.2);

    // Apple midnight palette: pure obsidian -> deep sapphire -> titanium mist -> soft violet/emerald
    vec3 colObsidian = vec3(0.008, 0.010, 0.018);
    vec3 colSapphire = vec3(0.055, 0.145, 0.310);
    vec3 colCyan     = vec3(0.065, 0.275, 0.340);
    vec3 colViolet   = vec3(0.160, 0.110, 0.285);
    vec3 colSilkRim  = vec3(0.620, 0.760, 0.960);

    vec3 color = colObsidian;
    color = mix(color, colSapphire, smoothstep(0.18, 0.78, f));
    color = mix(color, colViolet, smoothstep(0.32, 0.88, q.x) * 0.58);
    color = mix(color, colCyan, smoothstep(0.40, 0.92, r.y) * 0.45);
    color += colSilkRim * ridge * smoothstep(0.28, 0.85, f) * 0.22;

    // Soft radial vignette so foreground typography & glass cards pop effortlessly
    float dist = length(uv - vec2(0.55, 0.38));
    float vignette = smoothstep(1.18, 0.15, dist);
    color *= (0.45 + 0.65 * vignette);

    // Subtle dithering to prevent 8-bit color banding
    float grain = (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.012;
    color += grain;

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

export function SilkShaderBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const resLoc = gl.getUniformLocation(program, 'u_resolution');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const mouseLoc = gl.getUniformLocation(program, 'u_mouse');

    let width = 0;
    let height = 0;
    let targetMouseX = 0.5;
    let targetMouseY = 0.5;
    let mouseX = 0.5;
    let mouseY = 0.5;
    let rafId = 0;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.floor(window.innerWidth * dpr));
      height = Math.max(1, Math.floor(window.innerHeight * dpr));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    };

    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      targetMouseX = e.clientX / Math.max(1, window.innerWidth);
      targetMouseY = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const startTime = performance.now();

    const render = (now: number) => {
      mouseX += (targetMouseX - mouseX) * 0.04;
      mouseY += (targetMouseY - mouseY) * 0.04;

      const elapsed = (now - startTime) * 0.001;
      gl.uniform2f(resLoc, width, height);
      gl.uniform1f(timeLoc, elapsed);
      gl.uniform2f(mouseLoc, mouseX, mouseY);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 w-full h-full z-0"
    />
  );
}
