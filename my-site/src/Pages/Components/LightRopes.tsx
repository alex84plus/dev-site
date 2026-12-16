import { useEffect, useRef } from 'react';

// Import from src/assets so Vite includes the actual PNGs in production builds.
import redLight from '../../assets/Art/red-light.png';
import yellowLight from '../../assets/Art/yellow-light.png';
import greenLight from '../../assets/Art/green-light.png';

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
  color: string; // Button color
};

export const LIGHT_CONFIG: Record<LightColor, LightConfig> = {
    red: {
        src: redLight,
        label: "Red",
        glowColor: "#ca2a15ac",
        glowBlur: 10,
        color: "#ca2a15ac"
    },
    green: {
        src: greenLight,
        label: "Green",
        glowColor: "#518425ac",
        glowBlur: 10,
        color: "#518425ac"
    },
    yellow: {
        src: yellowLight,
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
}: VerletLightRopeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitLayerRef = useRef<SVGSVGElement>(null);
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
    const hitLayer = hitLayerRef.current;
    if (!canvas || !hitLayer) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);

    const images: Record<LightColor, HTMLImageElement> = {
      red: new Image(), yellow: new Image(), green: new Image(),
    };
    const loadedSprites = new Set<LightColor>();

    for (const color of COLORS) {
      const image = images[color];
      const src = LIGHT_CONFIG[color].src;

      // Register handlers before assigning src, including for cached images.
      image.onload = () => {
        const w = image.naturalWidth;
        const h = image.naturalHeight;
        if (w !== FRAME_WIDTH * 2 || h !== FRAME_HEIGHT) {
          console.error(
            `[LightRopes] Invalid ${color} sprite sheet (${w}x${h}): ${src}. ` +
            `Expected ${FRAME_WIDTH * 2}x${FRAME_HEIGHT} with two horizontal ` +
            `${FRAME_WIDTH}x${FRAME_HEIGHT} frames.`
          );
          return;
        }
        loadedSprites.add(color);
      };
      image.onerror = () => {
        loadedSprites.delete(color);
        console.error(`[LightRopes] Failed to load ${color} sprite sheet: ${src}`);
      };
      image.src = src;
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

    // Transparent interaction regions follow the rendered sprites. The canvas
    // and the rest of the overlay never intercept clicks on other ropes or UI.
    const hitRegions = bulbs.map(() => {
      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", String(-spriteW / 2));
      rect.setAttribute("y", "0");
      rect.setAttribute("width", String(spriteW));
      rect.setAttribute("height", String(spriteH));
      rect.setAttribute("fill", "transparent");
      rect.style.pointerEvents = "none";
      rect.style.cursor = "grab";
      rect.style.touchAction = "none";
      hitLayer.appendChild(rect);
      return rect;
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
      ctx.strokeStyle = "#561911";
      ctx.beginPath();
      nodes.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.stroke();

      for (let i = 0; i < bulbs.length; i++) {
        const light = bulbs[i];
        const region = hitRegions[i];
        // Missing or invalid sprites are invisible and cannot be dragged.
        if (!loadedSprites.has(light.color)) {
          region.style.pointerEvents = "none";
          continue;
        }
        const angle = lightAngle(light);
        region.setAttribute("transform", `translate(${light.attachment.x} ${light.attachment.y}) rotate(${angle * 180 / Math.PI})`);
        region.style.pointerEvents = "all";

        const image = images[light.color];
        const config = LIGHT_CONFIG[light.color];
        const on = activeRef.current[light.color];
        const frame = on ? 0 : 1;
        const sx = frame * FRAME_WIDTH;
        ctx.save();
        ctx.translate(light.attachment.x, light.attachment.y);
        ctx.rotate(angle);
        if (on) {
          ctx.shadowColor = config.glowColor;
          ctx.shadowBlur = config.glowBlur * dpr;
        }
        ctx.drawImage(image, sx, 0, FRAME_WIDTH, FRAME_HEIGHT,
          -spriteW / 2, 0, spriteW, spriteH);
        ctx.restore();
      }

      ctx.fillStyle = "#561911";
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
        if (!loadedSprites.has(light.color)) continue;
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
      hitLayer!.setPointerCapture(event.pointerId);
      hitLayer!.style.cursor = "grabbing";
      hitRegions[bulbs.indexOf(light)].style.cursor = "grabbing";
    }

    function pointerMove(event: PointerEvent) {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const point = pointerPosition(event);
      drag.target.x = Math.max(0, Math.min(width, point.x + drag.offset.x));
      drag.target.y = Math.max(0, Math.min(height, point.y + drag.offset.y));
    }

    function pointerEnd(event: PointerEvent) {
      if (!drag || drag.pointerId !== event.pointerId) return;
      hitRegions[bulbs.indexOf(drag.light)].style.cursor = "grab";
      drag = null;
      if (hitLayer!.hasPointerCapture(event.pointerId)) hitLayer!.releasePointerCapture(event.pointerId);
      hitLayer!.style.cursor = "";
    }

    hitLayer.addEventListener("pointerdown", pointerDown);
    hitLayer.addEventListener("pointermove", pointerMove);
    hitLayer.addEventListener("pointerup", pointerEnd);
    hitLayer.addEventListener("pointercancel", pointerEnd);
    hitLayer.addEventListener("lostpointercapture", pointerEnd);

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
      for (const color of COLORS) {
        images[color].onload = null;
        images[color].onerror = null;
      }
      if (drag && hitLayer.hasPointerCapture(drag.pointerId)) hitLayer.releasePointerCapture(drag.pointerId);
      hitLayer.removeEventListener("pointerdown", pointerDown);
      hitLayer.removeEventListener("pointermove", pointerMove);
      hitLayer.removeEventListener("pointerup", pointerEnd);
      hitLayer.removeEventListener("pointercancel", pointerEnd);
      hitLayer.removeEventListener("lostpointercapture", pointerEnd);
      hitLayer.style.cursor = "";
      for (const region of hitRegions) region.remove();
    };
  }, [width, height, startX, startY, endX, endY, anchorMode, ropeLength,
      segments, lightScale, lightKey]);

  return (
    <div style={{ position: "relative", width: "100%", pointerEvents: "none" }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        aria-label="Interactive rope with draggable hanging lights"
        style={{ display: "block", width: "100%", height: "auto", pointerEvents: "none" }}
      />
      <svg
        ref={hitLayerRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", touchAction: "none", overflow: "hidden" }}
      />
    </div>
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
          startAnchor={{ x: 800, y: 55 }}
          endAnchor={{ x: 50, y: 55 }}
          width={900}
          height={760}
          segments={28}
          ropeLength={600}
          lightScale={0.6}
          />
      </div>
      <div className="rope-2">
        <VerletLightRope
          activeColors={activeColors}
          lights={["red", "yellow", "green", "red", "yellow"]}
          anchorMode="start"
          startAnchor={{ x: 200, y: 55 }}
          endAnchor={{ x: 50, y: 355 }}
          width={900}
          height={760}
          segments={28}
          ropeLength={600}
          lightScale={0.6}
          />
      </div>
    </div>
  );
}