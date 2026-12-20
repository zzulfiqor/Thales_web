import React, { useEffect, useRef } from "react";

const meteorDuration = 1120;
const constellationDuration = 3200;
/*
Adapted from https://github.com/ofrohn/d3-celestial/blob/master/data/constellations.lines.json
Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
*/
// Sky chart offsets in degrees, north up and east left. Edges index the stars.
const patterns = [
  { // Aquarius
    points: [[43.08,10.87],[41.85,10.36],[32.22,6.95],[23.75,1.7],[19.83,2.76],[18.05,1.4],[16.43,1.49],[12.16,8.96],[5.9,10.56],[8,22.55],[23.59,15.25],[21.02,9.16],[18.93,0],[4.65,21.48],[0,19.19]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[2,10],[3,11],[5,12],[13,8],[8,14]],
  },
  { // Aries
    points: [[0,0],[9.87,3.8],[12.76,6.45],[13.02,7.97]],
    edges: [[0,1],[1,2],[2,3]],
  },
  { // Cancer
    points: [[0,16.91],[3.28,10.61],[3.62,7.3],[2.81,0],[9.99,19.58]],
    edges: [[0,1],[1,2],[2,3],[1,4]],
  },
  { // Capricornus
    points: [[21.17,0],[20.38,2.27],[18.52,5.31],[14.44,12.76],[13.08,14.41],[4.83,9.9],[0,3.62],[1.65,4.15],[5.87,4.33],[9.73,4.72]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,0]],
  },
  { // Gemini
    points: [[20.82,9.38],[18.96,9.37],[14.13,6.76],[7.87,1.64],[2.47,0],[0,3.86],[2.16,4.99],[5.8,9.91],[9.49,11.32],[15.56,15.49],[13.82,18.99],[6.27,15.35]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[7,11]],
  },
  { // Leo
    points: [[23.78,14.04],[24.03,9.24],[21.04,6.17],[8.25,5.48],[0,11.43],[8.22,10.58],[21.82,2.59],[27.47,0],[29.1,2.23]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[2,6],[6,7],[7,8]],
  },
  { // Libra
    points: [[8.1,15.9],[11.18,6.66],[5.07,0],[0.73,5.41],[0.38,18.75],[0,20.39]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[1,3]],
  },
  { // Pisces
    points: [[11.91,5.51],[12.43,0],[10.5,2.83],[12.48,9.05],[7.54,14.74],[4.11,20.93],[0,27.33],[2.09,26.9],[5.09,24.6],[7.86,23.95],[11.92,22.51],[14.58,22.2],[18.1,22.5],[30.28,23.23],[35.05,24.46],[38.01,23.71],[39.89,24.71],[40.67,26.81],[38.26,28.83],[34.53,28.31],[33.46,26.6],[43.95,26.27]],
    edges: [[0,1],[1,2],[2,0],[0,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,14],[17,21]],
  },
  { // Sagittarius
    points: [[22.61,20.81],[21.16,18.43],[21.87,13.87],[20.32,9.47],[23.47,5.1],[8.22,28.5],[7.94,24.66],[12.65,13.93],[16.4,11.04],[0.99,25.91],[0,19.32],[0.86,10.34],[5.1,8.93],[7.63,8.55],[9.79,9.3],[14.28,10.34],[25.23,14.47],[11.69,11.72],[12.19,5.79],[11.07,5.07],[9.32,3],[8.43,1.89],[8.42,0],[13.73,5.15],[14.52,6.79]],
    edges: [[0,1],[1,2],[2,3],[3,4],[5,6],[6,7],[7,8],[8,3],[9,10],[10,11],[11,12],[12,13],[13,14],[14,15],[15,8],[8,2],[2,16],[16,1],[1,7],[7,17],[17,15],[15,18],[18,19],[19,20],[20,21],[21,22],[18,23],[23,24],[24,15]],
  },
  { // Scorpius
    points: [[22.72,6.31],[22.41,2.82],[21.35,0],[18.06,5.79],[16.34,6.63],[14.99,8.41],[12,14.49],[11.64,18.24],[11.08,22.56],[7.4,23.43],[2.15,23.19],[0,20.32],[1.07,19.22],[2.92,17.3]],
    edges: [[0,1],[1,2],[1,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13]],
  },
  { // Taurus
    points: [[0,7.47],[14.95,12.1],[16.71,12.74],[18.86,12.98],[18.1,11.07],[16.72,9.43],[2.75,0],[23.49,16.12],[31.6,18.87],[22.89,22.62],[32.17,19.58],[29.25,28.21]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[3,7],[7,8],[8,9],[8,10],[10,11]],
  },
  { // Virgo
    points: [[45.1,4.43],[43.89,9.19],[36.58,11.63],[31.15,12.41],[24.07,16.5],[20.26,22.12],[7.56,16.96],[0.8,16.62],[26.02,0],[27.66,7.56],[17.89,11.55],[11.15,9.41],[0,9.07]],
    edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[8,9],[9,3],[4,10],[10,11],[11,12]],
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

function placePattern(points, width, height, position) {
  const dx = Math.max(...points.map(([x]) => x));
  const dy = Math.max(...points.map(([, y]) => y));
  const maxWidth = Math.min(146, width * 0.4);
  const scale = Math.min(maxWidth / dx, (height * 0.74) / dy);
  const center = 8 + maxWidth / 2 + position * (width - maxWidth - 16);
  const top = 5 + Math.random() * (height - 10 - dy * scale);
  return points.map(([x, y]) => [center + (x - dx / 2) * scale, top + y * scale]);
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

function drawConstellation(ctx, stars, edges, progress) {
  const fade = Math.min(1, (1 - progress) / 0.24);
  ctx.lineWidth = 0.65;
  ctx.lineCap = "round";
  edges.forEach(([from, to], index) => {
    const [fromX, fromY] = stars[from];
    const [x, y] = stars[to];
    const start = 0.24 + (index / edges.length) * 0.3;
    const reveal = Math.min(1, Math.max(0, (progress - start) / 0.1));
    if (!reveal) return;
    ctx.strokeStyle = `rgba(220, 197, 153, ${0.52 * fade * reveal})`;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(fromX + (x - fromX) * reveal, fromY + (y - fromY) * reveal);
    ctx.stroke();
  });

  stars.forEach(([x, y], index) => {
    const reveal = Math.min(1, Math.max(0, (progress - (index / stars.length) * 0.2) / 0.09));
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
        const stars = placePattern(pattern.points, width, height, position);
        draw = (progress) =>
          drawConstellation(ctx, stars, pattern.edges, progress);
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
