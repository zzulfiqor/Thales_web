import React, { useEffect, useRef } from "react";

const meteorDuration = 1120;
const constellationDuration = 3200;
const cassiopeia = [
  [0, 0.16],
  [0.23, 1],
  [0.46, 0.32],
  [0.68, 0.82],
  [1, 0],
];

function point(t, width, height) {
  return [5 + (width - 10) * t, height * (0.06 + 0.04 * t + 0.62 * t ** 2.65)];
}

function drawMeteor(ctx, width, height, progress) {
  const tailLength = 0.3;
  const head = progress * (1 + tailLength);
  const brightness = Math.min(1, progress * 10, (1 - progress) * 9);
  const start = Math.max(0, head - tailLength);
  const end = Math.min(head, 1);

  // Segments follow the same curve as the head and taper into the sky.
  const steps = 24;
  ctx.lineCap = "round";
  for (let i = 0; i < steps; i++) {
    const t = start + ((end - start) * i) / steps;
    const next = start + ((end - start) * (i + 1)) / steps;
    const intensity = 1 - (head - t) / tailLength;
    ctx.strokeStyle = `rgba(189, 211, 238, ${brightness * intensity ** 1.8 * 0.64})`;
    ctx.lineWidth = 0.18 + intensity * 0.59;
    ctx.beginPath();
    ctx.moveTo(...point(t, width, height));
    ctx.lineTo(...point(next, width, height));
    ctx.stroke();
  }

  if (head <= 1) {
    const [x, y] = point(head, width, height);
    const headOpacity = brightness * Math.min(1, (1 - head) * 9);
    const halo = ctx.createRadialGradient(x, y, 0, x, y, 3.7);
    halo.addColorStop(0, `rgba(220, 235, 255, ${headOpacity * 0.45})`);
    halo.addColorStop(1, "rgba(169, 196, 236, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(x - 4, y - 4, 8, 8);
    ctx.fillStyle = `rgba(244, 248, 255, ${headOpacity * 0.88})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.95, 0, 2 * Math.PI);
    ctx.fill();
  }
}

function drawConstellation(ctx, width, height, progress) {
  const fade = Math.min(1, (1 - progress) / 0.24);
  const stars = cassiopeia.map(([x, y]) => [
    width * 0.3 + x * Math.min(146, width * 0.58),
    height * (0.1 + y * 0.32),
  ]);

  ctx.lineWidth = 0.65;
  ctx.lineCap = "round";
  stars.slice(1).forEach(([x, y], index) => {
    const [fromX, fromY] = stars[index];
    const reveal = Math.min(
      1,
      Math.max(0, (progress - 0.24 - index * 0.045) / 0.1),
    );
    if (!reveal) return;
    ctx.strokeStyle = `rgba(220, 197, 153, ${0.52 * fade * reveal})`;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(fromX + (x - fromX) * reveal, fromY + (y - fromY) * reveal);
    ctx.stroke();
  });

  stars.forEach(([x, y], index) => {
    const reveal = Math.min(1, Math.max(0, (progress - index * 0.037) / 0.09));
    const brightness = fade * reveal;
    if (!brightness) return;
    const halo = ctx.createRadialGradient(x, y, 0, x, y, 4);
    halo.addColorStop(0, `rgba(227, 207, 165, ${brightness * 0.33})`);
    halo.addColorStop(1, "rgba(227, 207, 165, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(x - 4, y - 4, 8, 8);
    ctx.fillStyle = `rgba(252, 240, 217, ${brightness * 0.87})`;
    ctx.beginPath();
    ctx.arc(x, y, index === 2 ? 1.35 : 1.08, 0, Math.PI * 2);
    ctx.fill();
  });
}

export default function NavbarSky() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame, timer;

    function play(constellation = false) {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      ctx.setTransform(density, 0, 0, density, 0, 0);
      const duration = constellation ? constellationDuration : meteorDuration;
      const draw = constellation ? drawConstellation : drawMeteor;
      let start;
      function animate(time) {
        start ??= time;
        const progress = (time - start) / duration;
        ctx.clearRect(0, 0, width, height);
        if (progress < 1) {
          draw(ctx, width, height, progress);
          frame = requestAnimationFrame(animate);
        } else {
          timer = setTimeout(
            () => play(!constellation),
            constellation ? 12000 : 9000,
          );
        }
      }
      frame = requestAnimationFrame(animate);
    }
    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    function syncMotion() {
      stop();
      if (!motion.matches && !document.hidden) timer = setTimeout(play, 1800);
    }
    motion.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncMotion);
    syncMotion();
    return () => {
      stop();
      motion.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncMotion);
    };
  }, []);

  return <canvas className="navbarSky" aria-hidden="true" ref={canvasRef} />;
}
