import Matter from 'matter-js';
import { Point } from './types';

export class VisionSystem {
  static getVisionCone(
    origin: Point,
    angle: number,
    fov: number,
    range: number,
    bodies: Matter.Body[]
  ): Point[] {
    const points: Point[] = [origin];
    const rayCount = 60;
    const startAngle = angle - fov / 2;
    const step = fov / rayCount;

    for (let i = 0; i <= rayCount; i++) {
      const currentAngle = startAngle + i * step;
      const end = {
        x: origin.x + Math.cos(currentAngle) * range,
        y: origin.y + Math.sin(currentAngle) * range,
      };

      const collisions = Matter.Query.ray(bodies, origin, end) as any[];
      let minDistance = range;
      let closestPoint = end;

      for (const collision of collisions) {
        if (!collision || !collision.point) continue;
        const dist = Math.sqrt(
          Math.pow(collision.point.x - origin.x, 2) +
          Math.pow(collision.point.y - origin.y, 2)
        );
        if (dist < minDistance) {
          minDistance = dist;
          closestPoint = collision.point;
        }
      }
      points.push(closestPoint);
    }

    return points;
  }

  static canSee(
    origin: Point,
    target: Point,
    bodies: Matter.Body[],
    fov: number,
    angle: number,
    range: number,
    targetRadius: number = 15
  ): boolean {
    const dist = Math.sqrt(Math.pow(target.x - origin.x, 2) + Math.pow(target.y - origin.y, 2));
    if (dist > range + targetRadius) return false;

    // Check multiple points on the target to ensure it's actually visible
    const pointsToCheck: Point[] = [
      target, // Center
      { x: target.x + targetRadius * 0.8, y: target.y },
      { x: target.x - targetRadius * 0.8, y: target.y },
      { x: target.x, y: target.y + targetRadius * 0.8 },
      { x: target.x, y: target.y - targetRadius * 0.8 },
    ];

    let visiblePoints = 0;

    for (const p of pointsToCheck) {
      const angleToPoint = Math.atan2(p.y - origin.y, p.x - origin.x);
      let diff = angleToPoint - angle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;

      if (Math.abs(diff) > fov / 2) continue;

      const pointDist = Math.sqrt(Math.pow(p.x - origin.x, 2) + Math.pow(p.y - origin.y, 2));
      if (pointDist > range) continue;

      const collisions = Matter.Query.ray(bodies, origin, p) as any[];
      let blocked = false;
      for (const collision of collisions) {
        if (!collision || !collision.point) continue;
        const collisionDist = Math.sqrt(
          Math.pow(collision.point.x - origin.x, 2) +
          Math.pow(collision.point.y - origin.y, 2)
        );
        if (collisionDist < pointDist - 5) {
          blocked = true;
          break;
        }
      }

      if (!blocked) {
        visiblePoints++;
      }
    }

    // Require at least 2 points to be visible for a "solid" sighting
    // This makes it harder for the seeker to win through tiny gaps
    return visiblePoints >= 2;
  }
}
