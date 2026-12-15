import { useEffect, useRef, useState } from 'react';

{/* Rope verlet integration recycled from sandbox test */}

export type LightColor  = 'red' | 'green' | 'yellow';
export type Anchoring = 'start' | 'end' | 'both';

export type Anchor = {
    x: number;
    y: number;
}

export type Particle = Anchor & {
    oldX: number;
    oldY: number;
    invMass: number;
}

export type Link = {
  a: Particle;
  b: Particle;
  length: number;
}

export type Light = {
  color: LightColor;
  attachment: Particle;
  bob: Particle;
}

export type LightPowerMap = Record<LightColor, boolean>;

export type LightConfig = {
  src: string;
  label: string;
  glowColor: string;
  glowBlur: number;
  color: string; // Button and fallback sprite color
};

export const LIGHT_CONFIG: Record<LightColor, LightConfig> = {
    red: {
        src: "/assets/Art/red-light.png",
        label: "Red",
        glowColor: "#ca2a15ac",
        glowBlur: 10,
        color: "#ca2a15ac"
    },
    green: {
        src: "/assets/Art/green-light.png",
        label: "Green",
        glowColor: "#518425ac",
        glowBlur: 10,
        color: "#518425ac"
    },
    yellow: {
        src: "/assets/Art/yellow-light.png",
        label: "Yellow",
        glowColor: "#efa675ac",
        glowBlur: 10,
        color: "#efa675ac"
    }
};

export const INITIAL_POWER: LightPowerMap = {
  red: false,
  yellow: false,
  green: false,
};

export interface VerletLightRopeProps {
    activeColors: LightPowerMap;
    lights?: readonly LightColor[];
    anchorMode?: Anchoring;
    startAnchor?: Anchor;
    endAnchor?: Anchor;
    ropeLength?: number;
    segments?: number;
    width?: number;
    height?: number;
    lightScale?: number;
    sheetLayout?: "horizontal" | "vertical";
}

const FRAME_WIDTH = 82;
const FRAME_HEIGHT = 175;
const COLORS: LightColor[] = ["red", "yellow", "green"];
const DEFAULT_LIGHTS: LightColor[] = ["red", "yellow", "green", "red", "yellow", "green"];
const STEP = 1 / 120;
const DAMPING = 0.99;
const GRAVITY = 1050;
const ITR = 25;
const DRAG_FRICTION = 0.22;

function particle(x: number, y: number, invMass = 1): Particle {
  return { x, y, oldX: x, oldY: y, invMass };
}

function integrate(p: Particle, dt: number) {
  if (p.invMass === 0) return;
  const vx = (p.x - p.oldX) * DAMPING;
  const vy = (p.y - p.oldY) * DAMPING;
  p.oldX = p.x;
  p.oldY = p.y;
  p.x += vx;
  p.y += vy + GRAVITY * dt * dt;
}

function solveDistance({ a, b, length}: Link){
  const weight = a.invMass + b.invMass;
  if (weight === 0) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distance = Math.hypot(dx, dy);
  const nx = distance > 1e-8 ? dx / distance : 1;
  const ny = distance > 1e-8 ? dy / distance : 0;
  const error = (distance - length) / weight;
  a.x += nx * error * a.invMass;
  a.y += ny * error * a.invMass;
  b.x -= nx * error * b.invMass;
  b.y -= ny * error * b.invMass;
}

function lightAngle(light: Light) {
  return Math.atan2(
    -(light.bob.x - light.attachment.x),
    light.bob.y - light.attachment.y,
  );
}

export default function VerletLightRope({
  activeColors,
  lights = DEFAULT_LIGHTS,
  anchorMode = "both",
  width = 900,
  height = 760,
  startAnchor,
  endAnchor,
  ropeLength,
  segments = 28,
  lightScale = 0.6,
  sheetLayout = "horizontal",
}: VerletLightRopeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(activeColors);

  // Updating the light switches must not rebuild the physics simulation.
  useEffect(() => { activeRef.current = activeColors; }, [activeColors]);

  const startX = startAnchor?.x ?? width * 0.2;
  const startY = startAnchor?.y ?? 55;
  const endX = endAnchor?.x ?? width * 0.8;
  const endY = endAnchor?.y ?? 55;
  const lightKey = lights.join(",");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);

    const images: Record<LightColor, HTMLImageElement> = {
      red: new Image(), yellow: new Image(), green: new Image(),
    };
    for (const color of COLORS) {
      images[color].src = LIGHT_CONFIG[color].src;
    }

    const colors = lightKey ? lightKey.split(",") as LightColor[] : [];
    const count = Math.max(2, Math.floor(segments), colors.length + 1);
    const span = Math.hypot(endX - startX, endY - startY);
    // In two-anchor mode a rope cannot be shorter than its anchor span.
    const requestedLength = Math.max(1, ropeLength ?? Math.max(1, span * 1.12));
    const length = anchorMode === "both" ? Math.max(span, requestedLength) : requestedLength;
    const restLength = length / count;
    const spriteW = FRAME_WIDTH * lightScale;
    const spriteH = FRAME_HEIGHT * lightScale;
    const pendulumLength = spriteH * 0.65;

    const nodes: Particle[] = [];
    const links: Link[] = [];
    const bulbs: Light[] = [];

    // Compute a starting sag whose polyline length approximates the rope length.
    function initialPoint(t: number, sag: number): Anchor {
      return {
        x: startX + (endX - startX) * t,
        y: startY + (endY - startY) * t + Math.sin(Math.PI * t) * sag,
      };
    }
    function arcLength(sag: number) {
      let total = 0;
      let previous = initialPoint(0, sag);
      for (let i = 1; i <= count; i++) {
        const p = initialPoint(i / count, sag);
        total += Math.hypot(p.x - previous.x, p.y - previous.y);
        previous = p;
      }
      return total;
    }
    let sag = 0;
    if (anchorMode === "both") {
      let lo = 0;
      let hi = length * 2;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (arcLength(mid) < length) lo = mid;
        else hi = mid;
      }
      sag = (lo + hi) / 2;
    }

    // A rope pinned at just one end starts hanging vertically from that end.
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const pinned = (i === 0 && anchorMode !== "end") ||
        (i === count && anchorMode !== "start");
      const p = anchorMode === "both" ? initialPoint(t, sag)
        : anchorMode === "start" ? { x: startX, y: startY + t * length }
        : { x: endX, y: endY + (1 - t) * length };
      nodes.push(particle(p.x, p.y, pinned ? 0 : 1));
      if (i > 0) links.push({ a: nodes[i - 1], b: nodes[i], length: restLength });
    }

    // Each light has its own pendulum particle. It is NOT rigidly attached
    // to the rope's tangent, so it can swing independently of the rope.
    colors.forEach((color, i) => {
      const index = Math.round((i + 1) * count / (colors.length + 1));
      const attachment = nodes[index];
      const bob = particle(attachment.x, attachment.y + pendulumLength, 0.8);
      bulbs.push({ color, attachment, bob });
      links.push({ a: attachment, b: bob, length: pendulumLength });
    });

    const particles = [...nodes, ...bulbs.map(b => b.bob)];
    let drag: { pointerId: number; light: Light; target: Anchor; offset: Anchor } | null = null;

    function simulate() {
      for (const p of particles) integrate(p, STEP);
      for (let iteration = 0; iteration < ITR; iteration++) {
        // A soft mouse constraint prevents a dragged bulb from forcibly
        // teleporting through an immovable anchor or infinitely stretching links.
        if (drag) {
          const p = drag.light.bob;
          p.x += (drag.target.x - p.x) * DRAG_FRICTION;
          p.y += (drag.target.y - p.y) * DRAG_FRICTION;
        }
        // Alternate direction to reduce constraint-order bias.
        if (iteration % 2 === 0) {
          for (const link of links) solveDistance(link);
        } else {
          for (let j = links.length - 1; j >= 0; j--) solveDistance(links[j]);
        }
      }
    }

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#575b60";
      ctx.beginPath();
      nodes.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.stroke();

      for (const light of bulbs) {
        const config = LIGHT_CONFIG[light.color];
        const on = activeRef.current[light.color];
        const frame = on ? 0 : 1;
        const image = images[light.color];
        const sx = sheetLayout === "horizontal" ? frame * FRAME_WIDTH : 0;
        const sy = sheetLayout === "vertical" ? frame * FRAME_HEIGHT : 0;
        ctx.save();
        ctx.translate(light.attachment.x, light.attachment.y);
        ctx.rotate(lightAngle(light));
        if (on) {
          ctx.shadowColor = config.glowColor;
          ctx.shadowBlur = config.glowBlur * dpr;
        }
        if (image.complete && image.naturalWidth >= sx + FRAME_WIDTH &&
            image.naturalHeight >= sy + FRAME_HEIGHT) {
          ctx.drawImage(image, sx, sy, FRAME_WIDTH, FRAME_HEIGHT,
            -spriteW / 2, 0, spriteW, spriteH);
        } else {
          // A simple placeholder keeps the component usable before assets load.
          ctx.fillStyle = "#555";
          ctx.fillRect(-spriteW * 0.18, 0, spriteW * 0.36, spriteH * 0.25);
          ctx.fillStyle = config.color;
          ctx.globalAlpha = on ? 1 : 0.35;
          ctx.beginPath();
          ctx.ellipse(0, spriteH * 0.59, spriteW * 0.42, spriteH * 0.35, 0, 0, 2 * Math.PI);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.fillStyle = "#777";
      for (const p of nodes) {
        if (p.invMass !== 0) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    function pointerPosition(event: PointerEvent): Anchor {
      const rect = canvas!.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) * width / rect.width,
        y: (event.clientY - rect.top) * height / rect.height,
      };
    }

    // Inverse rotation makes the entire tilted PNG rectangle draggable.
    function hitTest(point: Anchor): Light | undefined {
      for (let i = bulbs.length - 1; i >= 0; i--) {
        const light = bulbs[i];
        const angle = lightAngle(light);
        const dx = point.x - light.attachment.x;
        const dy = point.y - light.attachment.y;
        const x = Math.cos(angle) * dx + Math.sin(angle) * dy;
        const y = -Math.sin(angle) * dx + Math.cos(angle) * dy;
        if (Math.abs(x) <= spriteW / 2 && y >= 0 && y <= spriteH) return light;
      }
    }

    function pointerDown(event: PointerEvent) {
      if (drag || event.button !== 0) return;
      const point = pointerPosition(event);
      const light = hitTest(point);
      if (!light) return;
      event.preventDefault();
      drag = {
        pointerId: event.pointerId, light,
        target: { x: light.bob.x, y: light.bob.y },
        offset: { x: light.bob.x - point.x, y: light.bob.y - point.y },
      };
      canvas!.setPointerCapture(event.pointerId);
      canvas!.style.cursor = "grabbing";
    }

    function pointerMove(event: PointerEvent) {
      const point = pointerPosition(event);
      if (!drag) {
        canvas!.style.cursor = hitTest(point) ? "grab" : "default";
        return;
      }
      if (drag.pointerId !== event.pointerId) return;
      drag.target.x = Math.max(0, Math.min(width, point.x + drag.offset.x));
      drag.target.y = Math.max(0, Math.min(height, point.y + drag.offset.y));
    }

    function pointerEnd(event: PointerEvent) {
      if (!drag || drag.pointerId !== event.pointerId) return;
      drag = null;
      if (canvas!.hasPointerCapture(event.pointerId)) canvas!.releasePointerCapture(event.pointerId);
      canvas!.style.cursor = "default";
    }

    canvas.addEventListener("pointerdown", pointerDown);
    canvas.addEventListener("pointermove", pointerMove);
    canvas.addEventListener("pointerup", pointerEnd);
    canvas.addEventListener("pointercancel", pointerEnd);
    canvas.addEventListener("lostpointercapture", pointerEnd);

    let frameId = 0;
    let previousTime = performance.now();
    let accumulator = 0;
    function animate(now: number) {
      accumulator += Math.min(0.05, Math.max(0, (now - previousTime) / 1000));
      previousTime = now;
      while (accumulator >= STEP) {
        simulate();
        accumulator -= STEP;
      }
      draw();
      frameId = requestAnimationFrame(animate);
    }
    draw();
    frameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameId);
      if (drag && canvas.hasPointerCapture(drag.pointerId)) canvas.releasePointerCapture(drag.pointerId);
      canvas.removeEventListener("pointerdown", pointerDown);
      canvas.removeEventListener("pointermove", pointerMove);
      canvas.removeEventListener("pointerup", pointerEnd);
      canvas.removeEventListener("pointercancel", pointerEnd);
      canvas.removeEventListener("lostpointercapture", pointerEnd);
      canvas.style.cursor = "default";
    };
  }, [width, height, startX, startY, endX, endY, anchorMode, ropeLength,
      segments, lightScale, sheetLayout, lightKey]);

  return (
    <canvas ref={canvasRef} 
    width={width} height={height}
    style={{display: "block",
      width: "100%", height: "auto", touchAction: "none"
    }} />
  );
}

export function LightRopes({
    activeColors
}: {
    activeColors: LightPowerMap;
}) {
  return ( 
  <div className="light-ropes">
      <div className="rope-1">
        <VerletLightRope
          activeColors={activeColors}
          lights={["red", "yellow", "green", "red", "yellow", "green"]}
          anchorMode="both"
          startAnchor={{ x: 600, y: 55 }}
          endAnchor={{ x: 200, y: 55 }}
          width={900}
          height={760}
          segments={28}
          ropeLength={500}
          lightScale={0.6}
          />
      </div>
      <div className="rope-2">
        <VerletLightRope
          activeColors={activeColors}
          lights={["red", "yellow", "green", "red"]}
          anchorMode="start"
          startAnchor={{ x: 200, y: 55 }}
          endAnchor={{ x: 200, y: 355 }}
          width={900}
          height={760}
          segments={28}
          ropeLength={300}
          lightScale={0.6}
          />
      </div>
    </div>
  );
}