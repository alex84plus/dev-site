import { useEffect, useRef, useState } from 'react';

import redButton from '../../assets/Art/red-button.png';
import yellowButton from '../../assets/Art/yellow-button.png';
import greenButton from '../../assets/Art/green-button.png';

{/* Rope verlet integration recycled from sandbox test */}

export type LightColor  = 'red' | 'green' | 'yellow';

export type LightPowerMap = Record<LightColor, boolean>;

interface Anchor {
    x: number;
    y: number;
}

interface LightPlacement {
    color: LightColor;
    at: number; // 0 to 1, relative position along the rope
}

interface RopeConfig {
    id: string;
    start: Anchor;
    end?: Anchor;
    length: number;
    lights: LightPlacement[];
}

class Point {
    x: number;
    y: number;
    oldX: number;
    oldY: number;
    pinned: boolean;

    constructor(x: number, y: number, pinned: boolean = false) {
        this.x = x;
        this.y = y;
        this.oldX = x;
        this.oldY = y;
        this.pinned = pinned;
    }

    update(damping: number, gravity: number) {
        if (this.pinned) return;

        const velocityX = (this.x - this.oldX) * damping;
        const velocityY = (this.y - this.oldY) * damping;

        this.oldX = this.x;
        this.oldY = this.y;

        this.x += velocityX;
        this.y += velocityY + gravity;
    }
}

interface Light {
    lightIndex: number;
    color: LightColor;
}

interface Rope {
    id: string;
    points: Point[];
    segLength: number;
    lights: Light[];
}

interface GrabbedLight {
    rope: Rope;
    lightIndex: number;
}

const FRAME_WIDTH = 82;
const FRAME_HEIGHT = 175;


const SPRITES: Record<LightColor, { src: string, label: string }> = {
    red: { src: '/assets/lights/red.png', label: 'Red ' },
    green: { src: '/assets/lights/green.png', label: 'Green ' },
    yellow: { src: '/assets/lights/yellow.png', label: 'Yellow ' }
};

const INITIAL_POWER: LightPowerMap = {
    red: false,
    green: false,
    yellow: false
};

const GLOW: Record<LightColor, string> = {
    yellow: '0 0 10px #efa675ac',
    green: '0 0 10px #518425ac',
    red: '0 0 10px #ca2a15ac'
};

const SETUP_ROPES: RopeConfig[] = [
    // Rope with two fixed points.
    {
        id: 'rope1',
        start: { x: 600, y: 100 },
        end: { x: 300, y: 100 },
        length: 400,
        lights: [
            { color: 'red', at: 0.20 },
            { color: 'yellow', at: 0.40 },
            { color: 'green', at: 0.60 },
            { color: 'red', at: 0.80 }
        ]
    },
    // Rope with one fixed point.
    {
        id: 'rope2',
        start: { x: 300, y: 100 },
        length: 300,
        lights: [
            { color: 'yellow', at: 0.25 },
            { color: 'green', at: 0.50 },
            { color: 'red', at: 0.75 }
        ]
    }
];

const DAMPING = 0.99;
const GRAVITY = 0.5;
const CONSTRAINT_ITERATIONS = 5;
const SEG_LENGTH = 15;
const GRAB_RADIUS = 25;

function resolveLightPositions(
    at: number,
    segCount: number,
    endpoint: boolean
): number {
    const clamped = Math.max(0, Math.min(1, at));
    let index = Math.floor(clamped * segCount);

    const minIndex = 1;
    const maxIndex = endpoint ? segCount - 1 : segCount - 2;
    if (index < minIndex) index = minIndex;
    if (index > maxIndex) index = maxIndex;
    return index;
}

function buildRopes(configs: RopeConfig[]): Rope[] {
    return configs.map((config) => {
        const segCount = Math.floor(config.length / SEG_LENGTH);
        const segLength = config.length / segCount;
        const points: Point[] = [];
        const endpoint = Boolean(config.end);

        for (let i = 0; i <= segCount; i++) {
            const t = i / segCount;
            const x = config.end ? config.start.x + (config.end.x - config.start.x) * t : config.start.x;
            const y = config.end ? config.start.y + (config.end.y - config.start.y) * t : config.start.y;
            const start = i === 0;
            const end = i === segCount && endpoint;
            points.push(new Point(x, y, start || end));
        }

        const lights: Light[] = config.lights.map((light) => {
            const lightIndex = resolveLightPositions(light.at, segCount, endpoint);
            const color = light.color;
            return { lightIndex, color };
        });

        return {
            id: config.id,
            points,
            segLength,
            lights
        };
    });
}

interface CustomLightRopesProps {
  ropes?: RopeConfig[];
}

export const CustomLightRopes: React.FC<CustomLightRopesProps> = ({
  ropes = SETUP_ROPES,
}) => {
  const [power, setPower] = useState<LightPowerMap>(INITIAL_POWER);
  const powerRef = useRef<LightPowerMap>(INITIAL_POWER);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ropesRef = useRef<Rope[]>([]);
  const grabbedRef = useRef<GrabbedLight | null>(null);

  useEffect(() => {
    powerRef.current = power;
  }, [power]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Preload PNG sprite sheets once per color
    const sprites: Record<LightColor, HTMLImageElement> = {
      green: new Image(),
      red: new Image(),
      yellow: new Image(),
    };
    (Object.keys(SPRITES) as LightColor[]).forEach((color) => {
      sprites[color].src = SPRITES[color].src;
    });

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    handleResize();
    ropesRef.current = buildRopes(ropes);

    const solveConstraints = (rope: Rope) => {
      const { points, segLength } = rope;

      for (let iter = 0; iter < CONSTRAINT_ITERATIONS; iter++) {
        for (let i = 0; i < points.length - 1; i++) {
          const a = points[i];
          const b = points[i + 1];

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distance = Math.hypot(dx, dy);
          if (distance === 0) continue;

          const difference = (distance - segLength) / distance;
          const offsetX = dx * difference * 0.5;
          const offsetY = dy * difference * 0.5;

          if (!a.pinned) {
            a.x += offsetX;
            a.y += offsetY;
          }
          if (!b.pinned) {
            b.x -= offsetX;
            b.y -= offsetY;
          }
        }
      }
    };

    const update = () => {
      for (const rope of ropesRef.current) {
        for (const point of rope.points) {
          point.update(DAMPING, GRAVITY);
        }
        solveConstraints(rope);
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const currentPower = powerRef.current;

      for (const rope of ropesRef.current) {
        const { points, lights } = rope;
        if (points.length < 2) continue;

        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(points[i].x, points[i].y);
        }
        ctx.strokeStyle = "#401d0b";
        ctx.lineWidth = 3.5;
        ctx.stroke();

        for (const pt of points) {
          if (!pt.pinned) continue;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
          ctx.fillStyle = "#401d0b";
          ctx.fill();
        }

        for (const light of lights) {
          const pt = points[light.lightIndex];
          const prev = points[Math.max(0, light.lightIndex - 1)];
          const angle = Math.atan2(pt.y - prev.y, pt.x - prev.x) - Math.PI / 2;
          const isLit = currentPower[light.color];
          const sprite = sprites[light.color];

          // First frame (index 0, sx = 0) = ON; second frame (index 1, sx = 82) = OFF
          const frameIndex = isLit ? 0 : 1;
          const sx = frameIndex * FRAME_WIDTH;

          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(angle);

          if (isLit) {
            ctx.shadowColor = GLOW[light.color];
            ctx.shadowBlur = 25;
          } else {
            ctx.shadowColor = "transparent";
            ctx.shadowBlur = 0;
          }

          if (sprite.complete && sprite.naturalWidth > 0) {
            ctx.drawImage(
              sprite,
              sx,
              0,
              FRAME_WIDTH,
              FRAME_HEIGHT,
              -FRAME_WIDTH / 2,
              0,
              FRAME_WIDTH,
              FRAME_HEIGHT
            );
          } else {
            ctx.beginPath();
            ctx.arc(0, 10, 9, 0, Math.PI * 2);
            ctx.fillStyle = isLit ? "#facc15" : "#444";
            ctx.fill();
          }

          ctx.restore();
        }
      }
    };

    let rafId = 0;
    const loop = () => {
      update();
      draw();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, [ropes]);

  const toggleColor = (color: LightColor) => {
    setPower((prev) => ({ ...prev, [color]: !prev[color] }));
  };

  const getPointerPos = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getPointerPos(event);

    for (const rope of ropesRef.current) {
      for (const light of rope.lights) {
        const pt = rope.points[light.lightIndex];
        if (Math.hypot(x - pt.x, y - pt.y) <= GRAB_RADIUS) {
          grabbedRef.current = { rope, lightIndex: light.lightIndex };
          event.currentTarget.setPointerCapture(event.pointerId);
          return;
        }
      }
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const grabbed = grabbedRef.current;
    if (!grabbed) return;

    const { x, y } = getPointerPos(event);
    const pt = grabbed.rope.points[grabbed.lightIndex];
    if (pt.pinned) return;

    pt.x = x;
    pt.y = y;
    pt.oldX = x;
    pt.oldY = y;
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    grabbedRef.current = null;
  };

  return (
    <div>
      <div style={{ display: "flex", gap: "8px", padding: "8px" }}>
        {(["green", "red", "yellow"] as const).map((color) => {
          const isOn = power[color];
          return (
            <button
              key={color}
              type="button"
              onClick={() => toggleColor(color)}
              aria-pressed={isOn}
            >
              {SPRITES[color].label}: {isOn ? "ON" : "OFF"}
            </button>
          );
        })}
      </div>
      <div className="light-switch">
        <div className="red-button">
            <img src={redButton} onClick={() => toggleColor('red')} />
        </div>
        <div className="yellow-button">
            <img src={yellowButton} onClick={() => toggleColor('yellow')} />
        </div>
        <div className="green-button">
            <img src={greenButton} onClick={() => toggleColor('green')} />
        </div>
        <div className="breadboard">
            <img src="/assets/Art/light-switch.png" />
        </div>
      </div>
      <canvas
        ref={canvasRef}
        style={{ touchAction: "none", display: "block" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />
    </div>
  );
};