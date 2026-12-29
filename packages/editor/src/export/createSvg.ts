import type { Project } from "@protonode/core";
import type { FlowNode } from "../canvas/flowElements.ts";
import type { ImageStore } from "../images/ImageStore.ts";
import { colorOf } from "./colors.ts";
import { textLines } from "./textLines.ts";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** Space around the diagram. */
const PADDING = 40;

/** Thickness of the frame that shows the status, as in the style sheet. */
const STATUS_FRAME = 3;

/** Images are embedded with more pixels than on the canvas, so that they stay sharp when enlarged. */
const IMAGE_SCALE = 3;

export interface SvgOptions {
  /** Element that contains the canvas. Sizes, texts and colors are taken from what it shows. */
  canvas: Element;
  project: Project;
  nodes: readonly FlowNode[];
  images: ImageStore;
  isTransparent: boolean;
}

export interface SvgImage {
  readonly content: string;
  readonly width: number;
  readonly height: number;
}

/**
 * Draws the whole project as SVG, no matter which part is visible.
 * It only uses basic shapes and texts, so that other programs can open and edit it.
 */
export async function createSvg({ canvas, project, nodes, images, isTransparent }: SvgOptions): Promise<SvgImage> {
  const connections = [...canvas.querySelectorAll(".react-flow__edge")].map(drawConnection);
  const [starts, ends] = [new Set<string>(), new Set<string>()];
  for (const { from, to } of project.connections) {
    starts.add(from);
    ends.add(to);
  }
  const boxes = await Promise.all(nodes.map((node) => drawNode(canvas, node, images, { target: ends.has(node.id), source: starts.has(node.id) })));

  const areas = [
    ...nodes.map(({ position, measured }) => new DOMRect(position.x, position.y, measured?.width, measured?.height)),
    ...connections.map(({ area }) => area),
  ];
  const left = Math.floor(Math.min(...areas.map((area) => area.left)) - PADDING);
  const top = Math.floor(Math.min(...areas.map((area) => area.top)) - PADDING);
  const width = Math.ceil(Math.max(...areas.map((area) => area.right)) + PADDING) - left;
  const height = Math.ceil(Math.max(...areas.map((area) => area.bottom)) + PADDING) - top;

  const svg = element("svg", { width, height, viewBox: `${left} ${top} ${width} ${height}` });
  if (!isTransparent) {
    svg.append(element("rect", { x: left, y: top, width, height, fill: backgroundColor(canvas) }));
  }
  svg.append(...connections.map(({ line }) => line), ...connections.flatMap(({ label }) => label), ...boxes);
  return { content: new XMLSerializer().serializeToString(svg), width, height };
}

/** The canvas has no color of its own in the light theme. */
function backgroundColor(canvas: Element): string {
  for (let current: Element | null = canvas.querySelector(".react-flow__background"); current; current = current.parentElement) {
    const color = colorOf(current, "background-color");
    if (color) return color;
  }
  return "#ffffff";
}

function drawConnection(edge: Element): { line: SVGElement; label: SVGElement[]; area: DOMRect } {
  const path = edge.querySelector<SVGPathElement>(".react-flow__edge-path");
  if (!path) throw new Error("A connection is not visible");
  // The color of the arrowhead, because selected lines have a different color.
  const markerId = /#([^"')]+)/.exec(path.getAttribute("marker-end") ?? "")?.[1];
  const arrow = markerId ? document.getElementById(markerId) : null;
  const color = (arrow?.firstElementChild && colorOf(arrow.firstElementChild, "fill")) || "#888888";

  const line = element("g", {});
  line.append(
    element("path", {
      d: path.getAttribute("d") ?? "",
      fill: "none",
      stroke: color,
      "stroke-width": Number.parseFloat(getComputedStyle(path).strokeWidth),
    }),
    drawArrowhead(path, Number(arrow?.getAttribute("markerWidth") ?? 0), color),
  );

  const area = path.getBBox();
  const background = edge.querySelector<SVGRectElement>(".react-flow__edge-textbg");
  const text = edge.querySelector<SVGTextElement>(".react-flow__edge-text");
  const toCanvas = text?.getCTM()?.inverse().multiply(path.getCTM() ?? new DOMMatrix()).inverse();
  if (!background || !text || !toCanvas) return { line, label: [], area: DOMRect.fromRect(area) };

  const box = background.getBBox();
  const x = box.x + toCanvas.e;
  const y = box.y + toCanvas.f;
  const style = getComputedStyle(text);
  const fontSize = Number.parseFloat(style.fontSize);
  const caption = element("text", {
    x: x + box.width / 2,
    // Vertically centered. Not every program knows "dominant-baseline".
    y: y + box.height / 2 + fontSize * 0.35,
    "text-anchor": "middle",
    fill: colorOf(text, "fill") ?? "#000000",
    "font-family": style.fontFamily,
    "font-size": fontSize,
  });
  caption.textContent = printable(text.textContent);
  return {
    line,
    label: [
      element("rect", {
        x,
        y,
        width: box.width,
        height: box.height,
        rx: 2,
        fill: colorOf(background, "fill") ?? "none",
      }),
      caption,
    ],
    area: unite(DOMRect.fromRect(area), new DOMRect(x, y, box.width, box.height)),
  };
}

/** Same shape as the arrowhead of React Flow, but without a marker, which some programs show in the wrong color. */
function drawArrowhead(path: SVGPathElement, size: number, color: string): SVGElement {
  // The path is a curve that ends with "control point, end point". The arrow points in the direction between them.
  const numbers = path.getAttribute("d")?.match(/-?\d+(\.\d+)?(e-?\d+)?/g)?.map(Number) ?? [];
  const [controlX = 0, controlY = 0, x = 0, y = 0] = numbers.slice(-4);
  const angle = (Math.atan2(y - controlY, x - controlX) * 180) / Math.PI;
  const unit = size / 20;
  return element("polygon", {
    points: `${-5 * unit},${-4 * unit} 0,0 ${-5 * unit},${4 * unit}`,
    transform: `translate(${x} ${y}) rotate(${angle})`,
    fill: color,
    stroke: color,
    "stroke-width": unit,
    "stroke-linejoin": "round",
  });
}

async function drawNode(
  canvas: Element,
  node: FlowNode,
  images: ImageStore,
  isConnected: { source: boolean; target: boolean },
): Promise<SVGElement> {
  const box = canvas.querySelector(`.react-flow__node[data-id="${CSS.escape(node.id)}"] > .pn-node`);
  if (!box) throw new Error("A node is not visible");
  const { width = 0, height = 0 } = node.measured ?? {};
  const bounds = box.getBoundingClientRect();
  // The canvas may be zoomed.
  const zoom = bounds.width / width;
  const fill = colorOf(box, "background-color") ?? "none";

  const group = element("g", { transform: `translate(${node.position.x} ${node.position.y})` });
  group.append(
    element("rect", {
      x: 0.5,
      y: 0.5,
      width: width - 1,
      height: height - 1,
      rx: 7.5,
      fill,
      stroke: colorOf(box, "border-top-color") ?? "none",
    }),
    element("path", {
      d: `M8 0A8 8 0 0 0 0 8V${height - 8}A8 8 0 0 0 8 ${height}A3 7 0 0 1 5 ${height - 8}V8A3 7 0 0 1 8 0Z`,
      fill: colorOf(box, "border-left-color") ?? "none",
    }),
  );

  const place = (rect: DOMRect) =>
    new DOMRect(
      (rect.x - bounds.x) / zoom,
      (rect.y - bounds.y) / zoom,
      rect.width / zoom,
      rect.height / zoom,
    );

  // The first icon has the same color as the frame.
  const statusIcons = [...box.querySelectorAll(".pn-status-icon")];
  const frameColor = statusIcons[0]?.firstElementChild && colorOf(statusIcons[0].firstElementChild, "fill");
  if (frameColor) {
    group.append(
      element("rect", {
        x: -STATUS_FRAME / 2,
        y: -STATUS_FRAME / 2,
        width: width + STATUS_FRAME,
        height: height + STATUS_FRAME,
        rx: 8 + STATUS_FRAME / 2,
        fill: "none",
        stroke: frameColor,
        "stroke-width": STATUS_FRAME,
      }),
    );
  }

  const [imageName] = node.data.node.images;
  const imageBox = box.querySelector(".pn-image");
  if (imageName && imageBox) {
    const { x, y, width, height } = place(imageBox.getBoundingClientRect());
    const href = await embedImage(images, imageName, width, height, fill);
    if (href) group.append(element("image", { x, y, width, height, href }));
  }

  // After the image, because they can be on top of it
  for (const icon of statusIcons) {
    const bounds = place(icon.getBoundingClientRect());
    group.append(drawStatusIcon(icon, bounds));
  }

  for (const part of box.querySelectorAll(".pn-node-type, .pn-node-name")) {
    const style = getComputedStyle(part);
    for (const { text, bounds: lineBounds, ascent } of textLines(part)) {
      const { x, y } = place(lineBounds);
      const line = element("text", {
        x,
        y: y + ascent,
        fill: colorOf(part, "color") ?? "#000000",
        "font-family": style.fontFamily,
        "font-size": Number.parseFloat(style.fontSize),
        "font-weight": style.fontWeight,
      });
      line.textContent = printable(text);
      group.append(line);
    }
  }

  // Connection points, but only where a connection starts or ends
  for (const side of ["target", "source"] as const) {
    const handle = box.querySelector(`.react-flow__handle.${side}`);
    if (!handle || !isConnected[side]) continue;
    const { x, y, width, height } = place(handle.getBoundingClientRect());
    group.append(
      element("circle", {
        cx: x + width / 2,
        cy: y + height / 2,
        r: width / 2,
        fill: colorOf(handle, "background-color") ?? "none",
      }),
    );
  }
  return group;
}

function drawStatusIcon(icon: Element, { x, y, width }: DOMRect): SVGElement {
  const group = element("g", { transform: `translate(${x} ${y}) scale(${width / 16})` });
  const [circle, lines] = icon.children;
  if (!circle || !lines) return group;
  group.append(
    element("circle", { cx: 8, cy: 8, r: 8, fill: colorOf(circle, "fill") ?? "none" }),
    element("path", {
      d: lines.getAttribute("d") ?? "",
      fill: "none",
      stroke: colorOf(lines, "stroke") ?? "none",
      "stroke-width": Number.parseFloat(getComputedStyle(lines).strokeWidth),
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    }),
  );
  return group;
}

/** The image as a data URL, cut to the shown part. Returns `null` if the file is missing. */
async function embedImage(
  images: ImageStore,
  name: string,
  width: number,
  height: number,
  background: string,
): Promise<string | null> {
  const bitmap = await images.load(name).then(createImageBitmap).catch(() => null);
  if (!bitmap) return null;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * IMAGE_SCALE);
  canvas.height = Math.round(height * IMAGE_SCALE);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Out of memory");
  // JPEG has no transparency.
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  // Like "object-fit: cover"
  const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height);
  const [shownWidth, shownHeight] = [bitmap.width * scale, bitmap.height * scale];
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    (canvas.width - shownWidth) / 2,
    (canvas.height - shownHeight) / 2,
    shownWidth,
    shownHeight,
  );
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.9);
}

function element(name: string, attributes: Readonly<Record<string, string | number>>): SVGElement {
  const result = document.createElementNS(SVG_NAMESPACE, name);
  for (const [key, value] of Object.entries(attributes)) {
    result.setAttribute(key, String(typeof value === "number" ? Math.round(value * 100) / 100 : value));
  }
  return result;
}

/** Removes control characters, which are not allowed in SVG files. */
function printable(text: string | null): string {
  return (text ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "");
}

function unite(a: DOMRect, b: DOMRect): DOMRect {
  const x = Math.min(a.left, b.left);
  const y = Math.min(a.top, b.top);
  return new DOMRect(x, y, Math.max(a.right, b.right) - x, Math.max(a.bottom, b.bottom) - y);
}
