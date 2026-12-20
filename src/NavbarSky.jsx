import React, { useEffect, useRef } from "react";

const meteorDuration = 1120;
const constellationDuration = 3200;
const patterns = [
  {
    points: [
      [0, 0.16],
      [0.23, 1],
      [0.46, 0.32],
      [0.68, 0.82],
      [1, 0],
    ],
  },
  {
    points: [
      [0, 0.86],
      [0.18, 0.4],
      [0.39, 0.21],
      [0.64, 0.28],
      [0.84, 0.05],
      [1, 0.44],
    ],
  },
  {
    points: [
      [0, 0.18],
      [0.19, 0.36],
      [0.45, 0.61],
      [0.69, 0.95],
      [1, 0.7],
      [0.89, 0.38],
    ],
  },
  {
    points: [
      [0, 0.48],
      [0.38, 0.04],
      [1, 0.4],
      [0.64, 0.96],
      [0.27, 0.87],
    ],
    closed: true,
  },
  {
    points: [
      [0, 0.9],
      [0.24, 0.1],
      [0.49, 0.68],
      [0.72, 0.92],
      [1, 0.32],
    ],
  },
  {
    points: [
      [0, 0.34],
      [0.18, 0.08],
      [0.49, 0.23],
      [1, 0.79],
      [0.62, 0.95],
    ],
    closed: true,
  },
];
const twinkles = [
  [7, 14, 7.7, -4.6],
  [16, 77, 6.2, -2.1],
  [26, 18, 8.3, -6.4],
  [38, 82, 6.8, -3.3],
  [52, 13, 7.9, -1.9],
  [61, 78, 8.9, -6.1],
  [69, 12, 6.1, -1.4],
  [82, 80, 8.1, -3.8],
  [94, 18, 7.1, -5.1],
];

function pickPattern(previous) {
  const choices = patterns.filter((pattern) => pattern !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}

function varyPattern(pattern) {
  const mirror = Math.random() < 0.5;
  return pattern.points.map(([x, y]) => [
    0.04 + (mirror ? 1 - x : x) * 0.92 + (Math.random() - 0.5) * 0.06,
    0.06 + y * 0.88 + (Math.random() - 0.5) * 0.1,
  ]);
}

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

function drawConstellation(ctx, stars, closed, progress) {
  const fade = Math.min(1, (1 - progress) / 0.24);
  ctx.lineWidth = 0.65;
  ctx.lineCap = "round";
  const endpoints = closed ? [...stars.slice(1), stars[0]] : stars.slice(1);
  endpoints.forEach(([x, y], index) => {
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
    let frame, timer, previousPattern;
    let position = Math.random();

    function play(constellation = false) {
      canvas.toggleAttribute("data-constellation", constellation);
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      const density = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      ctx.setTransform(density, 0, 0, density, 0, 0);
      const duration = constellation ? constellationDuration : meteorDuration;
      let draw = (progress) => drawMeteor(ctx, width, height, progress);
      if (constellation) {
        const pattern = pickPattern(previousPattern);
        previousPattern = pattern;
        // Wrap around so each appearance moves at least 30% of the free span.
        position = (position + 0.3 + Math.random() * 0.4) % 1;
        const span = Math.min(146, width * 0.4);
        const left = 8 + position * (width - span - 16);
        const top = height * (0.1 + Math.random() * 0.48);
        const stars = varyPattern(pattern).map(([x, y]) => [
          left + x * span,
          top + y * height * 0.32,
        ]);
        draw = (progress) =>
          drawConstellation(ctx, stars, pattern.closed, progress);
      }
      let start;
      function animate(time) {
        start ??= time;
        const progress = (time - start) / duration;
        ctx.clearRect(0, 0, width, height);
        if (progress < 1) {
          draw(progress);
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

  return (
    <>
      <div className="navbarStars" aria-hidden="true">
        {twinkles.map(([x, y, duration, delay]) => (
          <i
            key={x}
            style={{
              left: x + "%",
              top: y + "%",
              "--twinkle-duration": duration + "s",
              "--twinkle-delay": delay + "s",
            }}
          />
        ))}
      </div>
      <canvas className="navbarSky" aria-hidden="true" ref={canvasRef} />
    </>
  );
}
