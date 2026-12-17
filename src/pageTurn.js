// The fold travels from the free corner to the binding. Coordinates are in CSS
// pixels, so the curvature adapts to different widths and numbers of weeks.
export function foldGeometry(width, height, t) {
  const lift = Math.sin(Math.PI * t);
  // The far end starts below the sheet, so only the right corner lifts at first.
  const left = height * (1 - t ** 2 + 0.45 * (1 - t) ** 4);
  const right = height * (1 - t) ** 1.42;
  const angle = Math.atan2(left - right, width);
  const nx = Math.sin(angle),
    ny = Math.cos(angle);
  const bow = Math.min(height, width) * 0.048 * lift;
  const crease = `path("M0 0 H${width} V${right} Q${width / 2} ${(left + right) / 2 + bow} 0 ${left} Z")`;

  // Reflect the print across the moving crease. Shortening the normal as
  // the page rises gives the back of the paper its foreshortened appearance.
  const depth = 1.88 - 0.43 * lift;
  const d = left * ny;
  const reflection = [
    1 - depth * nx * nx,
    -depth * nx * ny,
    -depth * nx * ny,
    1 - depth * ny * ny,
    depth * d * nx,
    depth * d * ny,
  ];
  const edge = `path("M0 0 H${width} Q${width - bow} ${height / 2} ${width} ${height} Q${width / 2} ${height - bow * 2.5} 0 ${height} Z")`;
  return { crease, edge, reflection, left, right, angle, lift, bow };
}

export function copyMonth(grid) {
  const page = grid.cloneNode(true);
  for (const cell of page.querySelectorAll("[data-date]")) {
    if (cell.getAttribute("aria-pressed") === "true")
      cell.classList.add("wasSelected");
    for (const key of ["data-date", "aria-pressed", "aria-label", "tabindex"])
      cell.removeAttribute(key);
  }
  return { page, height: grid.offsetHeight };
}

function part(parent, name) {
  const node = document.createElement("div");
  node.className = name;
  parent.append(node);
  return node;
}

export function turnMonth(grid, layer, previous, forward) {
  const paper = layer.parentElement;
  const width = grid.offsetWidth;
  const endHeight = grid.offsetHeight;
  const height = forward ? previous.height : endHeight;
  if (!width || !height) return;
  const face = forward ? previous.page : copyMonth(grid).page;
  if (!forward) part(layer, "monthBelow").append(previous.page);
  const shadow = part(layer, "foldShadow");
  const leaf = part(layer, "foldLeaf");
  leaf.style.height = height + "px";
  leaf.append(face);
  const back = part(leaf, "foldBack");
  const paperBack = part(back, "foldStock");
  paperBack.append(face.cloneNode(true));
  const light = part(leaf, "foldLight");
  const duration = 560;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame;
  function dispose() {
    cancelAnimationFrame(frame);
    layer.replaceChildren();
    paper.style.removeProperty("height");
    window.removeEventListener("resize", dispose);
    reduced.removeEventListener("change", dispose);
  }
  function render(progress) {
    const t = forward ? progress : 1 - progress;
    const { crease, edge, reflection, left, angle, lift, bow } = foldGeometry(
      width,
      height,
      t,
    );
    if (previous.height !== endHeight)
      paper.style.height =
        previous.height + (endHeight - previous.height) * progress + "px";
    leaf.style.clipPath = crease;
    back.style.transform = "matrix(" + reflection.join(",") + ")";
    paperBack.style.clipPath = edge;
    // Both the cast shadow and the lit rim stay parallel to the crease.
    const axis = `translateY(${left}px) rotate(${-angle}rad) translateX(-15%)`;
    shadow.style.transform =
      axis + " translateY(-2px) scaleY(" + (0.25 + lift) + ")";
    light.style.transform =
      axis + ` translateY(calc(-100% + ${bow / 2 + 1}px))`;
    light.style.opacity = String(Math.min(1, lift * 3));
    shadow.style.opacity = String(Math.min(1, lift * 5));
  }
  const start = performance.now();
  function tick(now) {
    const p = Math.min(1, Math.max(0, (now - start) / duration));
    if (p === 1) {
      dispose();
      return;
    }
    render(p * p * (3 - 2 * p));
    frame = requestAnimationFrame(tick);
  }
  render(0);
  frame = requestAnimationFrame(tick);
  window.addEventListener("resize", dispose);
  reduced.addEventListener("change", dispose);
  return dispose;
}
