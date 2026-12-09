// Tabler Icons helper — single self-hosted icon set (@tabler/icons, MIT).
// Imports only used SVGs via Vite ?raw (zero CDN, zero hand-drawn SVG icons).
// Note: Tabler's 3D cube sphere icon is named `cube-3d-sphere.svg`.

import layoutDashboard from "@tabler/icons/outline/layout-dashboard.svg?raw";
import chartLine from "@tabler/icons/outline/chart-line.svg?raw";
import bell from "@tabler/icons/outline/bell.svg?raw";
import shieldCheck from "@tabler/icons/outline/shield-check.svg?raw";
import target from "@tabler/icons/outline/target.svg?raw";
import book from "@tabler/icons/outline/book.svg?raw";
import fileCertificate from "@tabler/icons/outline/file-certificate.svg?raw";
import playerPlay from "@tabler/icons/outline/player-play.svg?raw";
import download from "@tabler/icons/outline/download.svg?raw";

import router from "@tabler/icons/outline/router.svg?raw";
import broadcast from "@tabler/icons/outline/broadcast.svg?raw";
import plugConnected from "@tabler/icons/outline/plug-connected.svg?raw";
import plugConnectedX from "@tabler/icons/outline/plug-connected-x.svg?raw";
import cube3dSphere from "@tabler/icons/outline/cube-3d-sphere.svg?raw";
import externalLink from "@tabler/icons/outline/external-link.svg?raw";
import eye from "@tabler/icons/outline/eye.svg?raw";
import settings from "@tabler/icons/outline/settings.svg?raw";

import flask from "@tabler/icons/outline/flask.svg?raw";
import accessPoint from "@tabler/icons/outline/access-point.svg?raw";
import shieldLock from "@tabler/icons/outline/shield-lock.svg?raw";
import engine from "@tabler/icons/outline/engine.svg?raw";
import link from "@tabler/icons/outline/link.svg?raw";

import circleCheck from "@tabler/icons/outline/circle-check.svg?raw";
import alertTriangle from "@tabler/icons/outline/alert-triangle.svg?raw";
import alertOctagon from "@tabler/icons/outline/alert-octagon.svg?raw";
import helpCircle from "@tabler/icons/outline/help-circle.svg?raw";
import lock from "@tabler/icons/outline/lock.svg?raw";
import clock from "@tabler/icons/outline/clock.svg?raw";

import waveSine from "@tabler/icons/outline/wave-sine.svg?raw";
import temperature from "@tabler/icons/outline/temperature.svg?raw";
import bolt from "@tabler/icons/outline/bolt.svg?raw";
import percentage from "@tabler/icons/outline/percentage.svg?raw";
import adjustments from "@tabler/icons/outline/adjustments.svg?raw";
import activity from "@tabler/icons/outline/activity.svg?raw";

import infoCircle from "@tabler/icons/outline/info-circle.svg?raw";
import chevronDown from "@tabler/icons/outline/chevron-down.svg?raw";
import arrowRight from "@tabler/icons/outline/arrow-right.svg?raw";

// Filled variants — used strictly for status chip indicators
import circleFilled from "@tabler/icons/filled/circle.svg?raw";
import circleCheckFilled from "@tabler/icons/filled/circle-check.svg?raw";
import alertTriangleFilled from "@tabler/icons/filled/alert-triangle.svg?raw";
import alertOctagonFilled from "@tabler/icons/filled/alert-octagon.svg?raw";

const ICONS = {
  "layout-dashboard": layoutDashboard,
  "chart-line": chartLine,
  bell,
  "shield-check": shieldCheck,
  target,
  book,
  "file-certificate": fileCertificate,
  "player-play": playerPlay,
  download,
  router,
  broadcast,
  "plug-connected": plugConnected,
  "plug-connected-x": plugConnectedX,
  "cube-3d-sphere": cube3dSphere,
  "external-link": externalLink,
  eye,
  settings,
  flask,
  "access-point": accessPoint,
  "shield-lock": shieldLock,
  engine,
  link,
  "circle-check": circleCheck,
  "alert-triangle": alertTriangle,
  "alert-octagon": alertOctagon,
  "help-circle": helpCircle,
  lock,
  clock,
  "wave-sine": waveSine,
  temperature,
  bolt,
  percentage,
  adjustments,
  activity,
  "info-circle": infoCircle,
  "chevron-down": chevronDown,
  "arrow-right": arrowRight,
  "circle-filled": circleFilled,
  "circle-check-filled": circleCheckFilled,
  "alert-triangle-filled": alertTriangleFilled,
  "alert-octagon-filled": alertOctagonFilled,
} as const;

export type IconName = keyof typeof ICONS;

const FILLED_SET = new Set<IconName>([
  "circle-filled",
  "circle-check-filled",
  "alert-triangle-filled",
  "alert-octagon-filled",
]);

export function tablerIcon(
  name: IconName,
  size: 14 | 16 | 20 | 24 = 16,
  extraClass = "",
): SVGSVGElement {
  const parser = new DOMParser();
  const doc = parser.parseFromString(ICONS[name], "image/svg+xml");
  const svg = doc.documentElement as unknown as SVGSVGElement;
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  if (!FILLED_SET.has(name)) {
    svg.setAttribute("stroke-width", size <= 16 ? "1.75" : "2");
  }
  const baseClass = `tb-ico tb-${size}`;
  svg.setAttribute("class", extraClass ? `${baseClass} ${extraClass}` : baseClass);
  return document.importNode(svg, true);
}
