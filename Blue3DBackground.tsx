import { useEffect, useRef } from 'react';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Shape3D {
  baseX: number;
  baseY: number;
  depth: number;
  scale: number;
  rx: number;
  ry: number;
  rz: number;
  vx: number;
  vy: number;
  vz: number;
  floatAmp: number;
  floatSpeed: number;
  floatPhase: number;
  vertices: Vec3[];
  faces: number[][];
  edges: Array<[number, number]>;
  hasOrbitalRings?: boolean;
  ringTiltA?: number;
  ringTiltB?: number;
  isElectric: boolean;
}

interface CodePanel3D {
  baseX: number;
  baseY: number;
  depth: number;
  width: number;
  height: number;
  rx: number;
  ry: number;
  rz: number;
  floatAmp: number;
  floatSpeed: number;
  floatPhase: number;
  headerSymbol: string;
  lines: Array<{ indent: number; widthRatio: number; accent: boolean }>;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  kind: 'glint' | 'orb' | 'deep' | 'token';
  token?: string;
}

const CODE_TOKENS = ['{ }', '</>', '=>', '01', '[ ]', 'fn()', '::', '0xF'];

function createCubeGeometry(size = 1): {
  vertices: Vec3[];
  faces: number[][];
  edges: Array<[number, number]>;
} {
  const s = size;
  const vertices: Vec3[] = [
    { x: -s, y: -s, z: -s },
    { x: s, y: -s, z: -s },
    { x: s, y: s, z: -s },
    { x: -s, y: s, z: -s },
    { x: -s, y: -s, z: s },
    { x: s, y: -s, z: s },
    { x: s, y: s, z: s },
    { x: -s, y: s, z: s },
  ];
  const faces = [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [0, 3, 7, 4],
    [1, 2, 6, 5],
  ];
  const edges: Array<[number, number]> = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
  return { vertices, faces, edges };
}

function createOctahedronGeometry(): {
  vertices: Vec3[];
  faces: number[][];
  edges: Array<[number, number]>;
} {
  const vertices: Vec3[] = [
    { x: 0, y: -1.35, z: 0 },
    { x: 1.08, y: 0, z: 0 },
    { x: 0, y: 0, z: 1.08 },
    { x: -1.08, y: 0, z: 0 },
    { x: 0, y: 0, z: -1.08 },
    { x: 0, y: 1.35, z: 0 },
  ];
  const faces = [
    [0, 1, 2],
    [0, 2, 3],
    [0, 3, 4],
    [0, 4, 1],
    [5, 2, 1],
    [5, 3, 2],
    [5, 4, 3],
    [5, 1, 4],
  ];
  const edges: Array<[number, number]> = [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
    [5, 1],
    [5, 2],
    [5, 3],
    [5, 4],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 1],
  ];
  return { vertices, faces, edges };
}

function createIcosahedronGeometry(): {
  vertices: Vec3[];
  faces: number[][];
  edges: Array<[number, number]>;
} {
  const t = (1 + Math.sqrt(5)) / 2;
  const raw: Vec3[] = [
    { x: -1, y: t, z: 0 },
    { x: 1, y: t, z: 0 },
    { x: -1, y: -t, z: 0 },
    { x: 1, y: -t, z: 0 },
    { x: 0, y: -1, z: t },
    { x: 0, y: 1, z: t },
    { x: 0, y: -1, z: -t },
    { x: 0, y: 1, z: -t },
    { x: t, y: 0, z: -1 },
    { x: t, y: 0, z: 1 },
    { x: -t, y: 0, z: -1 },
    { x: -t, y: 0, z: 1 },
  ];
  const vertices = raw.map((v) => {
    const len = Math.hypot(v.x, v.y, v.z);
    return { x: (v.x / len) * 1.25, y: (v.y / len) * 1.25, z: (v.z / len) * 1.25 };
  });
  const faces = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ];
  const edgeSet = new Set<string>();
  const edges: Array<[number, number]> = [];
  for (const f of faces) {
    for (let i = 0; i < 3; i++) {
      const a = f[i];
      const b = f[(i + 1) % 3];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([a, b]);
      }
    }
  }
  return { vertices, faces, edges };
}

function rotatePoint(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y1 = p.y * cosX - p.z * sinX;
  const z1 = p.y * sinX + p.z * cosX;

  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x2 = p.x * cosY + z1 * sinY;
  const z2 = -p.x * sinY + z1 * cosY;

  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  const x3 = x2 * cosZ - y1 * sinZ;
  const y3 = x2 * sinZ + y1 * cosZ;

  return { x: x3, y: y3, z: z2 };
}

function computeFaceNormal(a: Vec3, b: Vec3, c: Vec3): Vec3 {
  const ux = b.x - a.x;
  const uy = b.y - a.y;
  const uz = b.z - a.z;
  const vx = c.x - a.x;
  const vy = c.y - a.y;
  const vz = c.z - a.z;
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

export function Blue3DBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const isMobile = width < 768;
    const ico = createIcosahedronGeometry();
    const octa = createOctahedronGeometry();
    const cube = createCubeGeometry(0.95);

    const shapes: Shape3D[] = [
      {
        baseX: 0.87,
        baseY: 0.22,
        depth: 1.05,
        scale: isMobile ? 52 : 82,
        rx: 0.4,
        ry: 0.8,
        rz: 0.2,
        vx: 0.0024,
        vy: 0.0034,
        vz: 0.0012,
        floatAmp: 14,
        floatSpeed: 0.5,
        floatPhase: 0,
        ...ico,
        hasOrbitalRings: true,
        ringTiltA: 0.55,
        ringTiltB: -0.62,
        isElectric: true,
      },
      {
        baseX: 0.1,
        baseY: 0.36,
        depth: 0.8,
        scale: isMobile ? 40 : 62,
        rx: 0.7,
        ry: 0.2,
        rz: 0.5,
        vx: -0.002,
        vy: 0.0028,
        vz: 0.0016,
        floatAmp: 15,
        floatSpeed: 0.42,
        floatPhase: 1.7,
        ...octa,
        hasOrbitalRings: true,
        ringTiltA: -0.48,
        ringTiltB: 0.7,
        isElectric: false,
      },
      {
        baseX: 0.82,
        baseY: 0.78,
        depth: 1.15,
        scale: isMobile ? 42 : 66,
        rx: 0.5,
        ry: 0.4,
        rz: 0.9,
        vx: 0.0022,
        vy: -0.0026,
        vz: 0.0014,
        floatAmp: 12,
        floatSpeed: 0.48,
        floatPhase: 3.1,
        ...cube,
        isElectric: true,
      },
      {
        baseX: 0.15,
        baseY: 0.82,
        depth: 0.72,
        scale: isMobile ? 34 : 54,
        rx: 0.9,
        ry: 0.5,
        rz: 0.1,
        vx: -0.0024,
        vy: -0.002,
        vz: 0.0018,
        floatAmp: 11,
        floatSpeed: 0.56,
        floatPhase: 4.5,
        ...ico,
        isElectric: false,
      },
      {
        baseX: 0.48,
        baseY: 0.11,
        depth: 0.55,
        scale: isMobile ? 28 : 42,
        rx: 0.3,
        ry: 0.6,
        rz: 0.4,
        vx: 0.0016,
        vy: 0.0024,
        vz: -0.0014,
        floatAmp: 9,
        floatSpeed: 0.38,
        floatPhase: 2.3,
        ...octa,
        isElectric: true,
      },
    ];

    // Holographic 3D-tilted coding architecture panels
    const codePanels: CodePanel3D[] = [
      {
        baseX: 0.08,
        baseY: 0.16,
        depth: 0.75,
        width: isMobile ? 118 : 176,
        height: isMobile ? 84 : 118,
        rx: 0.18,
        ry: 0.38,
        rz: -0.06,
        floatAmp: 10,
        floatSpeed: 0.42,
        floatPhase: 0.6,
        headerSymbol: '{ ts }',
        lines: [
          { indent: 0, widthRatio: 0.62, accent: true },
          { indent: 1, widthRatio: 0.78, accent: false },
          { indent: 2, widthRatio: 0.54, accent: true },
          { indent: 2, widthRatio: 0.7, accent: false },
          { indent: 1, widthRatio: 0.42, accent: false },
        ],
      },
      {
        baseX: 0.89,
        baseY: 0.52,
        depth: 0.9,
        width: isMobile ? 124 : 184,
        height: isMobile ? 88 : 124,
        rx: -0.14,
        ry: -0.42,
        rz: 0.05,
        floatAmp: 11,
        floatSpeed: 0.36,
        floatPhase: 2.4,
        headerSymbol: '< />',
        lines: [
          { indent: 0, widthRatio: 0.52, accent: true },
          { indent: 1, widthRatio: 0.82, accent: false },
          { indent: 1, widthRatio: 0.66, accent: true },
          { indent: 2, widthRatio: 0.48, accent: false },
          { indent: 0, widthRatio: 0.34, accent: true },
        ],
      },
      {
        baseX: 0.12,
        baseY: 0.62,
        depth: 0.65,
        width: isMobile ? 108 : 162,
        height: isMobile ? 76 : 108,
        rx: 0.12,
        ry: 0.34,
        rz: -0.04,
        floatAmp: 9,
        floatSpeed: 0.48,
        floatPhase: 4.1,
        headerSymbol: 'fn =>',
        lines: [
          { indent: 0, widthRatio: 0.7, accent: false },
          { indent: 1, widthRatio: 0.55, accent: true },
          { indent: 1, widthRatio: 0.76, accent: false },
          { indent: 0, widthRatio: 0.38, accent: false },
        ],
      },
    ];

    const particleCount = isMobile ? 24 : 52;
    const particles: Particle3D[] = Array.from({ length: particleCount }, (_, i) => {
      let kind: Particle3D['kind'] = 'deep';
      if (i % 4 === 0) kind = 'token';
      else if (i % 5 === 1) kind = 'glint';
      else if (i % 2 === 0) kind = 'orb';

      return {
        x: ((i * 67 + 11) % 100) / 100,
        y: ((i * 43 + 23) % 100) / 100,
        z: 0.28 + ((i * 31) % 72) / 100,
        vx: (((i % 5) - 2) * 0.0001) || 0.00008,
        vy: ((((i + 2) % 5) - 2) * 0.00008) || -0.00006,
        vz: ((i % 3) - 1) * 0.00035,
        radius: kind === 'glint' ? 2.4 : 1.4 + (i % 3) * 0.85,
        alpha: kind === 'token' ? 0.34 + ((i * 13) % 24) / 100 : 0.28 + ((i * 19) % 45) / 100,
        twinklePhase: i * 0.9,
        twinkleSpeed: 1.05 + (i % 4) * 0.32,
        kind,
        token: CODE_TOKENS[i % CODE_TOKENS.length],
      };
    });

    const lightDir = (() => {
      const l = { x: -0.45, y: -0.65, z: -0.6 };
      const len = Math.hypot(l.x, l.y, l.z);
      return { x: l.x / len, y: l.y / len, z: l.z / len };
    })();

    let targetPointerX = 0;
    let targetPointerY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let scrollProgress = window.scrollY;
    let smoothScroll = scrollProgress;

    const onPointerMove = (e: PointerEvent) => {
      if (isMobile) return;
      targetPointerX = (e.clientX / Math.max(width, 1) - 0.5) * 2;
      targetPointerY = (e.clientY / Math.max(height, 1) - 0.5) * 2;
    };

    const onScroll = () => {
      scrollProgress = window.scrollY;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    let rafId = 0;
    let paused = document.hidden;
    let elapsed = 0;
    let lastTime = performance.now();

    const drawPerspectiveHorizonGrid = (scrollOffset: number) => {
      const horizonY = height * 0.68;
      const bottomY = height + 40;
      const vanishX = width * 0.5 + pointerX * 36;
      const cols = isMobile ? 8 : 14;
      const rows = isMobile ? 6 : 9;

      ctx.save();
      ctx.lineWidth = 0.85;

      for (let i = -cols; i <= cols; i++) {
        const bottomX = width * 0.5 + i * (width / (cols * 1.1)) + pointerX * 80;
        const grad = ctx.createLinearGradient(vanishX, horizonY, bottomX, bottomY);
        grad.addColorStop(0, 'rgba(53, 99, 233, 0)');
        grad.addColorStop(0.5, 'rgba(53, 99, 233, 0.07)');
        grad.addColorStop(1, 'rgba(30, 58, 138, 0.12)');
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(bottomX, bottomY);
        ctx.stroke();
      }

      const scrollFrac = (((scrollOffset * 0.0025 + elapsed * 0.14) % 1) + 1) % 1;
      for (let r = 0; r < rows; r++) {
        const t = (r + scrollFrac) / rows;
        const easedT = t * t;
        const y = horizonY + easedT * (bottomY - horizonY);
        const alpha = Math.sin(t * Math.PI) * 0.12;
        if (alpha <= 0.005) continue;

        const grad = ctx.createLinearGradient(0, y, width, y);
        grad.addColorStop(0, 'rgba(30, 58, 138, 0)');
        grad.addColorStop(0.3, `rgba(53, 99, 233, ${alpha})`);
        grad.addColorStop(0.5, `rgba(56, 189, 248, ${alpha * 1.3})`);
        grad.addColorStop(0.7, `rgba(53, 99, 233, ${alpha})`);
        grad.addColorStop(1, 'rgba(30, 58, 138, 0)');
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawLuxurySilkRibbons = (time: number, scrollOffset: number) => {
      const ribbons = [
        {
          yBase: height * 0.26 - ((scrollOffset * 0.04) % (height * 0.25)),
          amp: isMobile ? 28 : 50,
          freq: 0.0021,
          speed: 0.38,
          phase: 0.3,
          strands: isMobile ? 2 : 4,
          alpha: 0.24,
        },
        {
          yBase: height * 0.58 - ((scrollOffset * 0.055) % (height * 0.28)),
          amp: isMobile ? 32 : 58,
          freq: 0.0016,
          speed: 0.28,
          phase: 2.2,
          strands: isMobile ? 2 : 4,
          alpha: 0.19,
        },
        {
          yBase: height * 0.84 - ((scrollOffset * 0.03) % (height * 0.2)),
          amp: isMobile ? 22 : 40,
          freq: 0.0025,
          speed: 0.44,
          phase: 4.1,
          strands: isMobile ? 2 : 3,
          alpha: 0.18,
        },
      ];

      const step = isMobile ? 28 : 18;
      for (const ribbon of ribbons) {
        for (let s = 0; s < ribbon.strands; s++) {
          const offsetPhase = ribbon.phase + s * 0.22;
          const offsetY = (s - (ribbon.strands - 1) / 2) * 8;
          const strandAlpha = ribbon.alpha * (1 - s * 0.16);

          const grad = ctx.createLinearGradient(0, ribbon.yBase, width, ribbon.yBase);
          grad.addColorStop(0, 'rgba(16, 42, 107, 0)');
          grad.addColorStop(0.22, `rgba(37, 99, 235, ${strandAlpha * 0.78})`);
          grad.addColorStop(0.5, `rgba(56, 189, 248, ${strandAlpha * 1.2})`);
          grad.addColorStop(0.78, `rgba(53, 99, 233, ${strandAlpha * 0.88})`);
          grad.addColorStop(1, 'rgba(16, 42, 107, 0)');

          ctx.beginPath();
          for (let x = 0; x <= width + step; x += step) {
            const y =
              ribbon.yBase +
              offsetY +
              Math.sin(x * ribbon.freq + time * ribbon.speed + offsetPhase) *
                ribbon.amp +
              Math.cos(x * ribbon.freq * 0.52 - time * ribbon.speed * 0.68 + s * 0.12) *
                (ribbon.amp * 0.42);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }

          ctx.strokeStyle = grad;
          ctx.lineWidth = s === 0 ? 1.8 : 1.05;
          ctx.stroke();

          if (s === 0) {
            ctx.save();
            ctx.strokeStyle = grad;
            ctx.lineWidth = 7.5;
            ctx.globalAlpha = 0.24;
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    };

    const drawCodePanel3D = (panel: CodePanel3D, time: number, scrollOffset: number) => {
      const fov = 520;
      const floatY = Math.sin(time * panel.floatSpeed + panel.floatPhase) * panel.floatAmp;
      const swayRy = panel.ry + Math.sin(time * 0.35 + panel.floatPhase) * 0.12 + pointerX * 0.08;
      const swayRx = panel.rx + Math.cos(time * 0.3 + panel.floatPhase) * 0.07 - pointerY * 0.06;

      const parallaxX = pointerX * 18 * panel.depth;
      const parallaxY =
        pointerY * 14 * panel.depth -
        ((scrollOffset * 0.06 * panel.depth) % (height * 0.3));

      const cx = panel.baseX * width + parallaxX;
      const cy = panel.baseY * height + floatY + parallaxY;

      const hw = panel.width * 0.5;
      const hh = panel.height * 0.5;

      const project3D = (lx: number, ly: number, lz = 0) => {
        const r = rotatePoint({ x: lx, y: ly, z: lz }, swayRx, swayRy, panel.rz);
        const factor = fov / (fov + r.z + 220);
        return { x: cx + r.x * factor, y: cy + r.y * factor };
      };

      const corners = [
        project3D(-hw, -hh),
        project3D(hw, -hh),
        project3D(hw, hh),
        project3D(-hw, hh),
      ];

      // Translucent deep-sapphire glass card surface
      ctx.save();
      ctx.beginPath();
      corners.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();

      const cardGrad = ctx.createLinearGradient(
        corners[0].x,
        corners[0].y,
        corners[2].x,
        corners[2].y,
      );
      cardGrad.addColorStop(0, 'rgba(30, 58, 138, 0.09)');
      cardGrad.addColorStop(0.55, 'rgba(53, 99, 233, 0.06)');
      cardGrad.addColorStop(1, 'rgba(56, 189, 248, 0.11)');
      ctx.fillStyle = cardGrad;
      ctx.fill();

      ctx.lineWidth = 1.1;
      ctx.strokeStyle = 'rgba(53, 99, 233, 0.28)';
      ctx.stroke();

      // Header divider line
      const hLeft = project3D(-hw + 12, -hh + 22);
      const hRight = project3D(hw - 12, -hh + 22);
      ctx.beginPath();
      ctx.moveTo(hLeft.x, hLeft.y);
      ctx.lineTo(hRight.x, hRight.y);
      ctx.strokeStyle = 'rgba(53, 99, 233, 0.18)';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Header code glyph
      const titlePt = project3D(-hw + 14, -hh + 15);
      ctx.font = `500 ${isMobile ? 9 : 11}px "JetBrains Mono", monospace`;
      ctx.fillStyle = 'rgba(53, 99, 233, 0.58)';
      ctx.fillText(panel.headerSymbol, titlePt.x, titlePt.y);

      // Animated syntax structure bars in 3D space
      const usableW = panel.width - 28;
      panel.lines.forEach((line, idx) => {
        const yPos = -hh + 36 + idx * (isMobile ? 11 : 15);
        const startX = -hw + 14 + line.indent * 14;
        const pulse = 0.88 + 0.12 * Math.sin(time * 1.4 + idx * 0.7 + panel.floatPhase);
        const endX = startX + usableW * line.widthRatio * 0.78 * pulse;
        const p1 = project3D(startX, yPos);
        const p2 = project3D(Math.min(hw - 12, endX), yPos);

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineCap = 'round';
        ctx.lineWidth = isMobile ? 2.4 : 3.2;
        ctx.strokeStyle = line.accent
          ? 'rgba(56, 189, 248, 0.44)'
          : 'rgba(37, 99, 235, 0.25)';
        ctx.stroke();
      });

      ctx.restore();
    };

    const drawOrbitalRing = (
      cx: number,
      cy: number,
      radius: number,
      rx: number,
      ry: number,
      rz: number,
      time: number,
      isElectric: boolean,
    ) => {
      const fov = 440;
      const segments = isMobile ? 36 : 56;
      const pts: Array<{ x: number; y: number; z: number }> = [];

      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        const p = rotatePoint(
          { x: Math.cos(theta) * radius, y: 0, z: Math.sin(theta) * radius },
          rx,
          ry,
          rz,
        );
        const factor = fov / (fov + p.z + 180);
        pts.push({
          x: cx + p.x * factor,
          y: cy + p.y * factor,
          z: p.z,
        });
      }

      for (let i = 0; i < segments; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const isFront = (a.z + b.z) * 0.5 < 0;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineWidth = isFront ? 1.35 : 0.8;
        ctx.strokeStyle = isElectric
          ? isFront
            ? 'rgba(56, 189, 248, 0.42)'
            : 'rgba(53, 99, 233, 0.16)'
          : isFront
            ? 'rgba(53, 99, 233, 0.34)'
            : 'rgba(30, 58, 138, 0.14)';
        ctx.stroke();
      }

      const orbIdx = Math.floor(((time * 0.18) % 1) * segments);
      const sat = pts[orbIdx];
      if (sat) {
        const satGlow = ctx.createRadialGradient(sat.x, sat.y, 0, sat.x, sat.y, 11);
        satGlow.addColorStop(0, 'rgba(125, 211, 252, 0.95)');
        satGlow.addColorStop(0.45, 'rgba(53, 99, 233, 0.45)');
        satGlow.addColorStop(1, 'rgba(53, 99, 233, 0)');
        ctx.fillStyle = satGlow;
        ctx.beginPath();
        ctx.arc(sat.x, sat.y, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(sat.x, sat.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawShape = (shape: Shape3D, time: number, scrollOffset: number) => {
      const fov = 440;
      const floatY = Math.sin(time * shape.floatSpeed + shape.floatPhase) * shape.floatAmp;
      const parallaxX = pointerX * 26 * shape.depth;
      const parallaxY =
        pointerY * 20 * shape.depth -
        ((scrollOffset * 0.08 * shape.depth) % (height * 0.35));

      const cx = shape.baseX * width + parallaxX;
      const cy = shape.baseY * height + floatY + parallaxY;

      const transformed = shape.vertices.map((v) => {
        const r = rotatePoint(v, shape.rx, shape.ry, shape.rz);
        return {
          x: r.x * shape.scale,
          y: r.y * shape.scale,
          z: r.z * shape.scale,
        };
      });

      const projected = transformed.map((v) => {
        const factor = fov / (fov + v.z + 180);
        return {
          x: cx + v.x * factor,
          y: cy + v.y * factor,
          z: v.z,
        };
      });

      if (shape.hasOrbitalRings) {
        drawOrbitalRing(
          cx,
          cy,
          shape.scale * 1.65,
          (shape.ringTiltA || 0.5) + Math.sin(time * 0.25) * 0.12,
          shape.ry * 0.7,
          shape.rz * 0.5,
          time,
          shape.isElectric,
        );
        drawOrbitalRing(
          cx,
          cy,
          shape.scale * 1.98,
          (shape.ringTiltB || -0.6) + Math.cos(time * 0.2) * 0.1,
          -shape.ry * 0.5 + 0.9,
          shape.rx * 0.4,
          time + 2.4,
          !shape.isElectric,
        );
      }

      const sortedFaces = shape.faces
        .map((face) => {
          const avgZ =
            face.reduce((acc, idx) => acc + transformed[idx].z, 0) / face.length;
          const normal = computeFaceNormal(
            transformed[face[0]],
            transformed[face[1]],
            transformed[face[2]],
          );
          const lightDot =
            normal.x * lightDir.x + normal.y * lightDir.y + normal.z * lightDir.z;
          return { face, avgZ, lightDot };
        })
        .sort((a, b) => b.avgZ - a.avgZ);

      for (const { face, lightDot } of sortedFaces) {
        const spec = Math.max(0, lightDot);
        const shade = Math.max(0, -lightDot);
        ctx.beginPath();
        face.forEach((idx, i) => {
          const pt = projected[idx];
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.closePath();

        if (spec > 0.25) {
          ctx.fillStyle = `rgba(96, 165, 250, ${(0.04 + spec * 0.11).toFixed(3)})`;
        } else {
          ctx.fillStyle = shape.isElectric
            ? `rgba(37, 99, 235, ${(0.035 + shade * 0.065).toFixed(3)})`
            : `rgba(16, 42, 107, ${(0.035 + shade * 0.075).toFixed(3)})`;
        }
        ctx.fill();
      }

      ctx.lineWidth = 1.2;
      ctx.strokeStyle = shape.isElectric
        ? 'rgba(53, 99, 233, 0.34)'
        : 'rgba(30, 58, 138, 0.28)';
      ctx.beginPath();
      for (const [a, b] of shape.edges) {
        ctx.moveTo(projected[a].x, projected[a].y);
        ctx.lineTo(projected[b].x, projected[b].y);
      }
      ctx.stroke();

      ctx.fillStyle = shape.isElectric
        ? 'rgba(56, 189, 248, 0.65)'
        : 'rgba(53, 99, 233, 0.55)';
      for (const pt of projected) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.z < 0 ? 2.1 : 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const drawParticles = (time: number, scrollOffset: number) => {
      const screenPts: Array<{ x: number; y: number; z: number }> = [];

      for (const p of particles) {
        const px = p.x * width + pointerX * 16 * p.z;
        const py =
          (((p.y * height - scrollOffset * 0.045 * p.z) % height) + height) % height +
          pointerY * 14 * p.z;
        const scale = 0.6 + p.z * 0.9;
        const r = p.radius * scale;
        const twinkle =
          0.7 + 0.3 * Math.sin(time * p.twinkleSpeed + p.twinklePhase);
        const alpha = p.alpha * twinkle;

        if (p.kind === 'token' && p.token) {
          ctx.save();
          const fontSize = Math.round(10 + p.z * 3.5);
          ctx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;
          ctx.fillStyle = `rgba(53, 99, 233, ${Math.min(0.45, alpha)})`;
          ctx.fillText(p.token, px, py);
          ctx.restore();
        } else {
          const glowRadius = p.kind === 'glint' ? r * 6.5 : r * 4.8;
          const glow = ctx.createRadialGradient(px, py, 0, px, py, glowRadius);
          if (p.kind === 'glint') {
            glow.addColorStop(0, `rgba(125, 211, 252, ${Math.min(0.95, alpha * 1.4)})`);
            glow.addColorStop(0.35, `rgba(53, 99, 233, ${alpha * 0.55})`);
            glow.addColorStop(1, 'rgba(53, 99, 233, 0)');
          } else if (p.kind === 'orb') {
            glow.addColorStop(0, `rgba(56, 189, 248, ${alpha})`);
            glow.addColorStop(0.5, `rgba(53, 99, 233, ${alpha * 0.35})`);
            glow.addColorStop(1, 'rgba(53, 99, 233, 0)');
          } else {
            glow.addColorStop(0, `rgba(37, 99, 235, ${alpha})`);
            glow.addColorStop(0.5, `rgba(30, 58, 138, ${alpha * 0.35})`);
            glow.addColorStop(1, 'rgba(30, 58, 138, 0)');
          }

          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, glowRadius, 0, Math.PI * 2);
          ctx.fill();

          if (p.kind === 'glint') {
            const arm = r * 3.2 * twinkle;
            ctx.strokeStyle = `rgba(96, 165, 250, ${Math.min(0.85, alpha + 0.25)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(px - arm, py);
            ctx.lineTo(px + arm, py);
            ctx.moveTo(px, py - arm);
            ctx.lineTo(px, py + arm);
            ctx.stroke();
          } else {
            ctx.fillStyle =
              p.kind === 'orb'
                ? `rgba(53, 99, 233, ${Math.min(0.85, alpha + 0.22)})`
                : `rgba(30, 64, 175, ${Math.min(0.8, alpha + 0.2)})`;
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        screenPts.push({ x: px, y: py, z: p.z });
      }

      const maxDist = isMobile ? 105 : 150;
      ctx.lineWidth = 0.7;
      for (let i = 0; i < screenPts.length; i++) {
        for (let j = i + 1; j < screenPts.length; j++) {
          const a = screenPts[i];
          const b = screenPts[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < maxDist) {
            const strength = (1 - dist / maxDist) * 0.12;
            ctx.strokeStyle = `rgba(53, 99, 233, ${strength})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    };

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
        pointerX += (targetPointerX - pointerX) * 0.06;
        pointerY += (targetPointerY - pointerY) * 0.06;
        smoothScroll += (scrollProgress - smoothScroll) * 0.08;

        for (const s of shapes) {
          s.rx += s.vx * (dt * 60);
          s.ry += s.vy * (dt * 60);
          s.rz += s.vz * (dt * 60);
        }

        for (const p of particles) {
          p.x = (p.x + p.vx * (dt * 60) + 1) % 1;
          p.y = (p.y + p.vy * (dt * 60) + 1) % 1;
          p.z += p.vz * (dt * 60);
          if (p.z > 1 || p.z < 0.2) p.vz *= -1;
        }
      }

      ctx.clearRect(0, 0, width, height);
      drawPerspectiveHorizonGrid(smoothScroll);
      drawLuxurySilkRibbons(elapsed, smoothScroll);
      drawParticles(elapsed, smoothScroll);
      for (const panel of codePanels) {
        drawCodePanel3D(panel, elapsed, smoothScroll);
      }
      for (const s of shapes) {
        drawShape(s, elapsed, smoothScroll);
      }

      if (!prefersReducedMotion && !paused) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onVisibilityChange = () => {
      paused = document.hidden;
      if (!paused && !prefersReducedMotion) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      } else {
        cancelAnimationFrame(rafId);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-gradient-to-b from-white via-[#F6F9FF] to-[#EEF3FF]"
    >
      <div
        className="absolute -top-40 -end-32 w-[680px] h-[680px] rounded-full opacity-90"
        style={{
          background:
            'radial-gradient(circle, rgba(53,99,233,0.16) 0%, rgba(30,58,138,0.07) 44%, rgba(255,255,255,0) 72%)',
        }}
      />
      <div
        className="absolute top-[34%] -start-44 w-[620px] h-[620px] rounded-full opacity-85"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.13) 0%, rgba(37,99,235,0.06) 46%, rgba(255,255,255,0) 72%)',
        }}
      />
      <div
        className="absolute -bottom-36 end-[12%] w-[700px] h-[700px] rounded-full opacity-85"
        style={{
          background:
            'radial-gradient(circle, rgba(16,42,107,0.12) 0%, rgba(53,99,233,0.06) 46%, rgba(255,255,255,0) 72%)',
        }}
      />
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
