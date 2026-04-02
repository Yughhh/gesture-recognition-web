/**
 * smoothing.js — Coordinate smoothing and stroke interpolation
 */

/**
 * Moving average smoother for (x, y) coordinates.
 */
export class CoordinateSmoother {
  constructor(windowSize = 5) {
    this.windowSize = windowSize;
    this.bufferX = [];
    this.bufferY = [];
  }

  smooth(x, y) {
    this.bufferX.push(x);
    this.bufferY.push(y);

    if (this.bufferX.length > this.windowSize) {
      this.bufferX.shift();
      this.bufferY.shift();
    }

    const avgX = this.bufferX.reduce((a, b) => a + b, 0) / this.bufferX.length;
    const avgY = this.bufferY.reduce((a, b) => a + b, 0) / this.bufferY.length;

    return { x: avgX, y: avgY };
  }

  reset() {
    this.bufferX = [];
    this.bufferY = [];
  }

  get isReady() {
    return this.bufferX.length >= 2;
  }
}

/**
 * Linear interpolation between two points.
 */
export function lerp(p1, p2, steps = 5) {
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    points.push({
      x: p1.x + (p2.x - p1.x) * t,
      y: p1.y + (p2.y - p1.y) * t,
    });
  }
  return points;
}

/**
 * Calculate distance between two points.
 */
export function distance(p1, p2) {
  return Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
}

/**
 * Velocity estimator for dynamic brush thickness.
 */
export class VelocityEstimator {
  constructor(smoothing = 5) {
    this.prevPos = null;
    this.velocities = [];
    this.maxLen = smoothing;
  }

  update(pos) {
    if (!this.prevPos) {
      this.prevPos = pos;
      return 0;
    }

    const vel = distance(this.prevPos, pos);
    this.velocities.push(vel);
    if (this.velocities.length > this.maxLen) {
      this.velocities.shift();
    }

    this.prevPos = pos;
    return this.velocities.reduce((a, b) => a + b, 0) / this.velocities.length;
  }

  reset() {
    this.prevPos = null;
    this.velocities = [];
  }
}
