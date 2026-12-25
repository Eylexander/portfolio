"use client";

import { useEffect, useRef } from "react";

interface Boid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  isPrimary: boolean; // Added to track color
}

const SPRITE_SIZE = 40; // fits the boid plus its widest glow

function createSprite(color: string, shadowBlur = 0, shadowColor = "transparent") {
  const sprite = document.createElement("canvas");
  // Twice the drawn size, so edges stay sharp once rotated
  sprite.width = sprite.height = SPRITE_SIZE * 2;
  const ctx = sprite.getContext("2d");
  if (!ctx) return sprite;

  ctx.setTransform(2, 0, 0, 2, SPRITE_SIZE, SPRITE_SIZE);
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.shadowBlur = shadowBlur * 2; // not affected by the transform
  ctx.shadowColor = shadowColor;
  ctx.fill();
  return sprite;
}

export default function BoidsBackground({ className = "", paused = false }: { className?: string; paused?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loopRef = useRef({ start() {}, stop() {} });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const boids: Boid[] = [];
    const numBoids = Math.min(250, Math.max(75, Math.floor((width * height) / 12500)));
    const visualRange = 70;
    const minDistance = 30;
    const speedLimit = 3.2;
    const minSpeed = 1.2;

    const sprites = {
      light: {
        primary: createSprite("hsl(262, 52%, 54%)", 2, "hsla(262, 52%, 54%, 0.6)"),
        normal: createSprite("rgb(60, 40, 80)"),
      },
      dark: {
        primary: createSprite("hsl(262, 55%, 65%)", 8, "hsla(262, 55%, 65%, 0.6)"),
        normal: createSprite("rgb(220, 225, 235)", 4, "rgba(160, 180, 240, 0.3)"),
      },
    };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    for (let i = 0; i < numBoids; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = minSpeed + Math.random() * (speedLimit - minSpeed);
      boids.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        // Approximately 20% of boids will be purple
        isPrimary: Math.random() > 0.85, 
      });
    }

    const mouse = { x: -1000, y: -1000 };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      redrawStatic();
    };

    // Without the loop, nothing else repaints after a resize or theme change
    const redrawStatic = () => {
      if (reducedMotion.matches) start();
    };
    const themeObserver = new MutationObserver(redrawStatic);
    themeObserver.observe(document.documentElement, { attributeFilter: ["class"] });

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        mouse.x = e.touches[0].clientX;
        mouse.y = e.touches[0].clientY;
      }
    };

    const handleTouchEnd = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("touchmove", handleTouchMove, { passive: true });
    window.addEventListener("touchend", handleTouchEnd);
    window.addEventListener("touchcancel", handleTouchEnd);

    function drawBoid(boid: Boid, isDark: boolean) {
      if (!ctx) return;

      const speed = Math.sqrt(boid.vx ** 2 + boid.vy ** 2);
      const opacity = Math.min(speed / speedLimit, 1) * 0.5 + 0.2;
      const cos = boid.vx / speed;
      const sin = boid.vy / speed;

      ctx.setTransform(cos, sin, -sin, cos, boid.x, boid.y);
      ctx.globalAlpha = opacity * (isDark ? 0.8 : 1.4);
      if (boid.isPrimary) {
        // The sprite's opaque shape hides the glow behind it, so add that tint back
        const alpha = opacity + 0.2;
        ctx.globalAlpha = alpha + alpha * (1 - alpha) * (isDark ? 0.2 : 0.5);
      }
      const { primary, normal } = isDark ? sprites.dark : sprites.light;
      ctx.drawImage(boid.isPrimary ? primary : normal, -SPRITE_SIZE / 2, -SPRITE_SIZE / 2, SPRITE_SIZE, SPRITE_SIZE);
    }

    let lastTime = performance.now();

    function update(time: number) {
      if (!ctx) return;

      const deltaTime = time - lastTime;
      lastTime = time;

      // Base simulation on ~60 FPS (16.66ms per frame) to normalize speed across screens
      const dtFactor = Math.min(deltaTime, 50) / 16.666;

      const isDark = document.documentElement.classList.contains("dark");
      ctx.resetTransform();
      ctx.clearRect(0, 0, width, height);

      for (const boid of boids) {
        let centerX = 0, centerY = 0, numNeighbors = 0;
        let avgVX = 0, avgVY = 0;
        let avoidX = 0, avoidY = 0;

        for (const other of boids) {
          if (other === boid) continue;

          let dx = other.x - boid.x;
          if (dx > width / 2) dx -= width;
          if (dx < -width / 2) dx += width;
          if (dx * dx >= visualRange * visualRange) continue;

          let dy = other.y - boid.y;
          if (dy > height / 2) dy -= height;
          if (dy < -height / 2) dy += height;

          const distSq = dx * dx + dy * dy;
          if (distSq >= visualRange * visualRange) continue;

          numNeighbors++;
          centerX += other.x;
          centerY += other.y;
          avgVX += other.vx;
          avgVY += other.vy;

          if (distSq < minDistance * minDistance && distSq > 0) {
            const dist = Math.sqrt(distSq);
            avoidX -= (dx / dist) * (minDistance - dist);
            avoidY -= (dy / dist) * (minDistance - dist);
          }
        }

        if (numNeighbors > 0) {
          centerX /= numNeighbors;
          centerY /= numNeighbors;
          avgVX /= numNeighbors;
          avgVY /= numNeighbors;

          boid.vx += (centerX - boid.x) * 0.002;
          boid.vy += (centerY - boid.y) * 0.002;
          boid.vx += (avgVX - boid.vx) * 0.04;
          boid.vy += (avgVY - boid.vy) * 0.04;
        }

        boid.vx += avoidX * 0.08;
        boid.vy += avoidY * 0.08;
        boid.vx += (Math.random() - 0.5) * 0.15;
        boid.vy += (Math.random() - 0.5) * 0.15;

        const mdx = boid.x - mouse.x;
        const mdy = boid.y - mouse.y;
        const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < 150 && mdist > 0) {
          const force = (150 - mdist) / 150;
          boid.vx += (mdx / mdist) * force * 1.5;
          boid.vy += (mdy / mdist) * force * 1.5;
        }

        const currentSpeed = Math.sqrt(boid.vx * boid.vx + boid.vy * boid.vy);
        if (currentSpeed > speedLimit) {
          boid.vx = (boid.vx / currentSpeed) * speedLimit;
          boid.vy = (boid.vy / currentSpeed) * speedLimit;
        } else if (currentSpeed < minSpeed && currentSpeed > 0) {
          boid.vx = (boid.vx / currentSpeed) * minSpeed;
          boid.vy = (boid.vy / currentSpeed) * minSpeed;
        }

        boid.x += boid.vx * dtFactor;
        boid.y += boid.vy * dtFactor;

        if (boid.x < 0) boid.x += width;
        if (boid.x > width) boid.x -= width;
        if (boid.y < 0) boid.y += height;
        if (boid.y > height) boid.y -= height;

        drawBoid(boid, isDark);
      }

      if (!reducedMotion.matches) animationFrameId = requestAnimationFrame(update);
    }

    const stop = () => cancelAnimationFrame(animationFrameId);
    const start = () => {
      stop();
      lastTime = performance.now();
      update(lastTime);
    };
    loopRef.current = { start, stop };

    return () => {
      themeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchEnd);
      stop();
    };
  }, []);

  useEffect(() => {
    if (!paused) {
      loopRef.current.start();
      return;
    }
    // Keep moving until BoidsWrapper's 700ms fade-out is over
    const timeout = setTimeout(() => loopRef.current.stop(), 700);
    return () => clearTimeout(timeout);
  }, [paused]);

  return (
    <canvas
      ref={canvasRef}
      className={`fixed inset-0 -z-10 pointer-events-none opacity-60 ${className}`}
    />
  );
}