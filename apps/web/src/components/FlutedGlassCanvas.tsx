'use client';

import React, { useEffect, useRef } from 'react';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

/**
 * Awwwards-grade Vertical Fluted / Reeded Glass Optical Refraction Shader.
 * Simulates cylindrical vertical glass flutes bending a flowing chromatic gradient
 * that shifts smoothly between burnt vermilion-amber, dusty rose, and ethereal periwinkle-violet.
 */
const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform float u_mood; // 0.0 = organic auto cycle (vermilion <-> lavender), 1.0 = blindspot alert vermilion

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

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;

    // Vertical fluted/reeded glass columns (~92 optical cylinders across viewport)
    float fluteCount = max(56.0, u_resolution.x / 16.0);
    float flutePhase = fract(uv.x * fluteCount);
    // Cylindrical lens normal (-1 to 1 across each flute)
    float lensCurve = sin((flutePhase - 0.5) * 3.14159265);
    float refractionOffset = lensCurve * 0.022;

    // Pointer influence bends light slightly across nearby flutes
    vec2 m = u_mouse;
    float pointerDist = length(uv - m);
    float pointerWarp = exp(-pointerDist * 3.2) * 0.035;

    vec2 ruv = vec2(uv.x + refractionOffset + (uv.x - m.x) * pointerWarp, uv.y);

    float t = u_time * 0.28;

    // Organic flowing color blobs behind the fluted glass
    float wave1 = sin(ruv.x * 3.1 + t * 0.9 + sin(ruv.y * 2.2 - t * 0.5)) * 0.5 + 0.5;
    float wave2 = cos(ruv.y * 2.6 - t * 0.7 + ruv.x * 1.9) * 0.5 + 0.5;
    float n = noise(ruv * 2.8 + vec2(t * 0.25, -t * 0.2));

    // Palette A: Luminous Periwinkle / Lavender / Cool Mist (frames 00:10-00:12)
    vec3 lavDeep  = vec3(0.42, 0.36, 0.88);
    vec3 lavMid   = vec3(0.76, 0.74, 0.95);
    vec3 lavLight = vec3(0.92, 0.92, 0.98);
    vec3 colLavender = mix(lavDeep, lavMid, smoothstep(0.1, 0.85, wave1 * 0.65 + n * 0.35));
    colLavender = mix(colLavender, lavLight, smoothstep(0.35, 0.95, wave2 * 0.7 + uv.y * 0.3));

    // Palette B: Warm Vermilion / Burnt Tangerine / Soft Peach (frames 00:06-00:08)
    vec3 vermDeep  = vec3(0.84, 0.26, 0.11);
    vec3 vermMid   = vec3(0.95, 0.45, 0.22);
    vec3 vermLight = vec3(0.97, 0.72, 0.58);
    vec3 colVermilion = mix(vermDeep, vermMid, smoothstep(0.12, 0.88, wave1 * 0.6 + n * 0.4));
    colVermilion = mix(colVermilion, vermLight, smoothstep(0.4, 0.96, wave2 * 0.65 + (1.0 - uv.y) * 0.35));

    // Smooth cinematic color breath between vermilion and lavender (or forced vermilion on blindspot)
    float autoCycle = sin(u_time * 0.32 - 0.8) * 0.5 + 0.5;
    float mixFactor = mix(autoCycle, 0.08, u_mood);
    vec3 color = mix(colVermilion, colLavender, smoothstep(0.15, 0.85, mixFactor));

    // Specular highlight + subtle dark bevel on each vertical glass flute
    float fluteHighlight = pow(max(0.0, 1.0 - abs(flutePhase - 0.22) * 3.8), 2.5) * 0.11;
    float fluteShadow = pow(max(0.0, 1.0 - abs(flutePhase - 0.86) * 4.2), 2.2) * 0.085;
    color += vec3(fluteHighlight);
    color -= vec3(fluteShadow);

    // Subtle film grain so light gradients feel analog & tactile
    float grain = (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.022;
    color += grain;

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

interface FlutedGlassCanvasProps {
  alertMode?: boolean;
}

export function FlutedGlassCanvas({ alertMode = false }: FlutedGlassCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const moodRef = useRef(alertMode ? 1 : 0);

  useEffect(() => {
    moodRef.current = alertMode ? 1 : 0;
  }, [alertMode]);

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
    const moodLoc = gl.getUniformLocation(program, 'u_mood');

    let width = 0;
    let height = 0;
    let mouseX = 0.5;
    let mouseY = 0.5;
    let targetX = 0.5;
    let targetY = 0.5;
    let currentMood = moodRef.current;
    let rafId = 0;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.floor(rect.width * dpr));
      height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    };

    resize();
    window.addEventListener('resize', resize);

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX / Math.max(1, window.innerWidth);
      targetY = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const startTime = performance.now();

    const render = (now: number) => {
      mouseX += (targetX - mouseX) * 0.06;
      mouseY += (targetY - mouseY) * 0.06;
      currentMood += (moodRef.current - currentMood) * 0.05;

      gl.uniform2f(resLoc, width, height);
      gl.uniform1f(timeLoc, (now - startTime) * 0.001);
      gl.uniform2f(mouseLoc, mouseX, mouseY);
      gl.uniform1f(moodLoc, currentMood);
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
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{
        background:
          'repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 2px, transparent 2px, transparent 14px), linear-gradient(135deg, #E25C2A 0%, #D9958F 50%, #9E95E8 100%)',
      }}
    />
  );
}
