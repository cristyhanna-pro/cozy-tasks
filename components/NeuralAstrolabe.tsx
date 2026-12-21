"use client";

import { useEffect, useRef, useCallback } from "react";

interface Props {
  completionRate: number;   // 0–100
  pulseTrigger?: number;    // timestamp — dispara anel ao concluir tarefa
  reducedMotion?: boolean;  // modo estático
  width?: number;
  height?: number;
}

// ── Geometria do cérebro 3D ──────────────────────────────────────────────────
function buildBrainVertices(count: number): [number, number, number][] {
  const verts: [number, number, number][] = [];
  const rng = seededRng(42);

  for (let i = 0; i < count; i++) {
    // Coordenada base na superfície de um elipsóide (frontal-occipital > largura)
    const theta = rng() * Math.PI * 2;
    const phi   = Math.acos(2 * rng() - 1);

    const rx = 0.72;  // largura
    const ry = 0.58;  // altura
    const rz = 0.90;  // profundidade front-occipital

    let x = rx * Math.sin(phi) * Math.cos(theta);
    let y = ry * Math.cos(phi);
    let z = rz * Math.sin(phi) * Math.sin(theta);

    // Achatamento da base (cerebelo)
    if (y < -0.3) { y *= 0.65; z += 0.08; }

    // Modulação senoidal para sugerir giros corticais
    const gyrus = 0.07 * Math.sin(x * 7.5 + z * 5) * Math.cos(y * 6);
    const dist  = Math.sqrt(x * x + y * y + z * z);
    const nx    = x / (dist || 1);
    const ny    = y / (dist || 1);
    const nz    = z / (dist || 1);
    x += nx * gyrus;
    y += ny * gyrus;
    z += nz * gyrus;

    // Fissura longitudinal: separação hemisférica no eixo X
    const gap = 0.04;
    if (Math.abs(x) < gap) {
      x = x > 0 ? gap : -gap;
    }

    // Pequeno aglomerado de cerebelo inferior traseiro
    if (rng() < 0.07) {
      x *= 0.5;
      y = -0.52 + rng() * 0.14;
      z = -0.45 + rng() * 0.3;
    }

    verts.push([x, y, z]);
  }
  return verts;
}

// Pré-calcula vizinhos para cada vértice (k-nearest por distância)
function buildEdges(verts: [number, number, number][], maxDist: number): [number, number][] {
  const edges: [number, number][] = [];
  for (let i = 0; i < verts.length; i++) {
    for (let j = i + 1; j < verts.length; j++) {
      const dx = verts[i][0] - verts[j][0];
      const dy = verts[i][1] - verts[j][1];
      const dz = verts[i][2] - verts[j][2];
      if (dx * dx + dy * dy + dz * dz < maxDist * maxDist) {
        edges.push([i, j]);
      }
    }
  }
  return edges;
}

// Projeção 3D simples (perspectiva)
function project(x: number, y: number, z: number, cx: number, cy: number, fov: number) {
  const scale = fov / (fov + z);
  return [cx + x * scale * cx * 0.9, cy + y * scale * cy * 0.9, scale] as [number, number, number];
}

function seededRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return ((s >>> 0) / 0xffffffff);
  };
}

// ── Componente ───────────────────────────────────────────────────────────────
const VERT_COUNT = 360;
const VERTS = buildBrainVertices(VERT_COUNT);
const EDGES = buildEdges(VERTS, 0.22);

export function NeuralAstrolabe({
  completionRate,
  pulseTrigger,
  reducedMotion = false,
  width = 320,
  height = 220,
}: Props) {
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const frameRef    = useRef<number>(0);
  const angleRef    = useRef<number>(0);
  const bobRef      = useRef<number>(0);
  const pulseRef    = useRef<{ active: boolean; t: number }>({ active: false, t: 0 });
  const rateRef     = useRef<number>(completionRate);
  rateRef.current   = completionRate;

  // Dispara pulso ao concluir tarefa
  useEffect(() => {
    if (pulseTrigger) pulseRef.current = { active: true, t: 0 };
  }, [pulseTrigger]);

  const draw = useCallback((timestamp: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W   = canvas.width;
    const H   = canvas.height;
    const cx  = W / 2;
    const cy  = H / 2;
    const fov = 1.8;
    const rate = rateRef.current;

    // Rotação e levitação
    if (!reducedMotion) {
      const speed = rate >= 70 ? 0.004 : rate >= 40 ? 0.0027 : 0.0016;
      angleRef.current += speed;
      bobRef.current = Math.sin(timestamp * 0.0007) * 6;
    }

    const angle = angleRef.current;
    const bob   = bobRef.current;

    ctx.clearRect(0, 0, W, H);

    // ── Ondas de frequência no fundo ─────────────────────────────────────
    const waveOpacity = rate >= 70 ? 0.11 : rate >= 40 ? 0.08 : 0.06;
    for (let w = 0; w < 2; w++) {
      ctx.beginPath();
      const phase = timestamp * (w === 0 ? 0.00035 : 0.00052) + w * Math.PI * 0.6;
      const amp   = w === 0 ? 14 : 9;
      const freq  = w === 0 ? 0.018 : 0.028;
      const oy    = H * 0.42 + w * H * 0.14;
      for (let px = 0; px <= W; px += 2) {
        const py = oy + Math.sin(px * freq + phase) * amp;
        if (px === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = `rgba(242, 236, 225, ${waveOpacity})`;
      ctx.lineWidth   = 0.8;
      ctx.stroke();
    }

    // ── Projeção dos vértices ─────────────────────────────────────────────
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const tiltCos = Math.cos(0.18);
    const tiltSin = Math.sin(0.18);

    const projected = VERTS.map(([x, y, z]): [number, number, number] => {
      // Rotação Y
      const rx = x * ca - z * sa;
      const rz = x * sa + z * ca;
      // Leve inclinação X
      const ry2 = y * tiltCos - rz * tiltSin;
      const rz2 = y * tiltSin + rz * tiltCos;
      return project(rx, ry2, rz2, cx, cy + bob, fov);
    });

    // ── Arestas (sinapses) ───────────────────────────────────────────────
    const synapseAlpha = rate >= 70 ? 0.28 : 0.18;
    for (const [i, j] of EDGES) {
      const [px1, py1, s1] = projected[i];
      const [px2, py2, s2] = projected[j];
      const depthAlpha = Math.min(s1, s2) * synapseAlpha;

      // Piscada sináptica sutil no estado "Ritmo Alto"
      let flashAlpha = 0;
      if (rate >= 70 && !reducedMotion) {
        const rng = seededRng((i * 1000 + j + Math.floor(timestamp / 800)) | 0);
        if (rng() > 0.97) flashAlpha = 0.18 * rng();
      }

      ctx.beginPath();
      ctx.moveTo(px1, py1);
      ctx.lineTo(px2, py2);
      ctx.strokeStyle = `rgba(242, 236, 225, ${depthAlpha + flashAlpha})`;
      ctx.lineWidth   = 0.45;
      ctx.stroke();
    }

    // ── Pontos (vértices / neurônios) ─────────────────────────────────────
    for (let i = 0; i < projected.length; i++) {
      const [px, py, s] = projected[i];
      const alpha = s * 0.65;
      const r     = s * 1.4;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(242, 236, 225, ${alpha})`;
      ctx.fill();
    }

    // ── Anéis de Astrolábio ───────────────────────────────────────────────
    const rings = [
      { a: 0.32, speed: 0.00018, tilt: 0.4,  r: cx * 0.84 },
      { a: 0.22, speed: -0.00013, tilt: 1.1, r: cx * 0.68 },
      { a: 0.14, speed: 0.00009, tilt: 1.8,  r: cx * 0.54 },
    ];
    for (const ring of rings) {
      const rAngle = angle * ring.speed / 0.003;
      ctx.save();
      ctx.translate(cx, cy + bob);
      ctx.rotate(rAngle);
      ctx.scale(1, Math.sin(ring.tilt));
      ctx.beginPath();
      ctx.ellipse(0, 0, ring.r, ring.r, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(242, 236, 225, ${ring.a})`;
      ctx.lineWidth   = 0.6;
      ctx.stroke();

      // Micro-marcações de grau (cada 30°)
      for (let deg = 0; deg < 360; deg += 30) {
        const rad = (deg * Math.PI) / 180;
        const mx1 = ring.r * Math.cos(rad);
        const my1 = ring.r * Math.sin(rad);
        const mx2 = (ring.r + 4) * Math.cos(rad);
        const my2 = (ring.r + 4) * Math.sin(rad);
        ctx.beginPath();
        ctx.moveTo(mx1, my1);
        ctx.lineTo(mx2, my2);
        ctx.strokeStyle = `rgba(242, 236, 225, ${ring.a * 0.7})`;
        ctx.lineWidth   = 0.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // ── Aura radial ──────────────────────────────────────────────────────
    let auraR = cx * 0.52;
    let auraColor = "242, 236, 225";
    let auraMax   = 0.06;
    if (rate >= 100) { auraR = cx * 0.72; auraMax = 0.18; }
    else if (rate >= 70) { auraR = cx * 0.62; auraColor = "230, 211, 167"; auraMax = 0.12; }
    else if (rate >= 40) { auraR = cx * 0.56; auraMax = 0.08; }

    if (!reducedMotion) {
      auraMax *= 0.8 + 0.2 * Math.sin(timestamp * 0.0012);
    }

    const auraGrad = ctx.createRadialGradient(cx, cy + bob, 0, cx, cy + bob, auraR);
    auraGrad.addColorStop(0,   `rgba(${auraColor}, ${auraMax})`);
    auraGrad.addColorStop(0.5, `rgba(${auraColor}, ${auraMax * 0.3})`);
    auraGrad.addColorStop(1,   `rgba(${auraColor}, 0)`);
    ctx.fillStyle = auraGrad;
    ctx.fillRect(0, 0, W, H);

    // ── Micro-partículas "Dia Fechado" ───────────────────────────────────
    if (rate >= 100 && !reducedMotion) {
      const orbitCount = 15;
      for (let p = 0; p < orbitCount; p++) {
        const oa  = angle * 1.4 + (p / orbitCount) * Math.PI * 2;
        const or  = cx * (0.78 + 0.08 * Math.sin(p * 1.3 + timestamp * 0.0008));
        const px  = cx + Math.cos(oa) * or;
        const py  = cy + bob + Math.sin(oa) * or * 0.38;
        const pa  = 0.4 + 0.3 * Math.sin(p * 2.1 + timestamp * 0.0015);
        ctx.beginPath();
        ctx.arc(px, py, 1.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(230, 211, 167, ${pa})`;
        ctx.fill();
      }
    }

    // ── Pulso de conclusão ───────────────────────────────────────────────
    if (pulseRef.current.active) {
      const t = pulseRef.current.t;
      const pR = t * cx * 1.1;
      const pA = Math.max(0, 0.55 - t * 0.55);
      ctx.beginPath();
      ctx.arc(cx, cy + bob, pR, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(242, 236, 225, ${pA})`;
      ctx.lineWidth   = 1.2;
      ctx.stroke();
      pulseRef.current.t += reducedMotion ? 1 : 0.018;
      if (pulseRef.current.t >= 1) pulseRef.current.active = false;
    }

    if (!reducedMotion) {
      frameRef.current = requestAnimationFrame(draw);
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      // Renderiza um único frame estático
      draw(0);
    } else {
      frameRef.current = requestAnimationFrame(draw);
    }
    return () => cancelAnimationFrame(frameRef.current);
  }, [draw, reducedMotion]);

  // Re-render estático quando completionRate muda e está em modo reduzido
  useEffect(() => {
    if (reducedMotion) draw(0);
  }, [completionRate, reducedMotion, draw]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ display: "block", pointerEvents: "none" }}
      aria-hidden
    />
  );
}
