import Matter from 'matter-js';
import { Point, AgentType } from './types';

export abstract class Agent {
  body: Matter.Body;
  type: AgentType;
  speed: number = 0.0005;
  maxForce: number = 0.02;
  target: Point | null = null;
  path: Point[] = [];
  grabbedBody: Matter.Body | null = null;
  lastAngle: number = 0;
  smoothedAngle: number = 0;

  constructor(x: number, y: number, radius: number, type: AgentType) {
    this.type = type;
    this.body = Matter.Bodies.circle(x, y, radius, {
      frictionAir: 0.05, // Reduced for smoother movement
      friction: 0.1,
      restitution: 0.1,
      density: 0.01, // Slightly reduced density
      label: type,
      collisionFilter: {
        category: 0x0002,
        mask: 0xFFFF
      }
    });
  }

  update(engine: Matter.Engine) {
    // Update lastAngle based on velocity
    const velocity = this.body.velocity;
    if (Matter.Vector.magnitude(velocity) > 0.2) {
      const targetAngle = Math.atan2(velocity.y, velocity.x);
      
      if (!isNaN(targetAngle)) {
        // Interpolate angle for smoothing
        let diff = targetAngle - this.smoothedAngle;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        this.smoothedAngle += diff * 0.15; // Faster rotation
        
        if (isNaN(this.smoothedAngle)) this.smoothedAngle = this.lastAngle;
        
        this.lastAngle = this.smoothedAngle;
        (this.body as any).smoothedAngle = this.smoothedAngle;
      }
    }

    if (this.path.length > 0) {
      const next = this.path[0];
      const diff = Matter.Vector.sub(next, this.body.position);
      const dist = Matter.Vector.magnitude(diff);
      
      if (dist < 15) { // Reduced threshold for more precise pathing
        this.path.shift();
      } else {
        // Use a more robust force calculation
        const maxSpeed = this.speed * 10000; // Scale the force-based speed to a velocity-based one
        const desiredSpeed = Math.min(dist * 0.1, maxSpeed);
        const currentSpeed = Matter.Vector.magnitude(this.body.velocity);
        const forceMag = (desiredSpeed - currentSpeed) * 0.05;
        
        const dir = Matter.Vector.normalise(diff);
        if (!isNaN(dir.x) && !isNaN(dir.y)) {
          const force = Matter.Vector.mult(dir, Math.max(0, forceMag));
          Matter.Body.applyForce(this.body, this.body.position, force);
        }
      }
    }

    if (this.grabbedBody) {
      // Simple tether logic
      const dist = Matter.Vector.magnitude(Matter.Vector.sub(this.body.position, this.grabbedBody.position));
      if (dist > 60) {
        this.grabbedBody = null;
      } else {
        const force = Matter.Vector.mult(Matter.Vector.normalise(Matter.Vector.sub(this.body.position, this.grabbedBody.position)), 0.01);
        Matter.Body.applyForce(this.grabbedBody, this.grabbedBody.position, force);
      }
    }
  }

  grab(bodies: Matter.Body[]) {
    const query = Matter.Query.region(bodies, {
      min: { x: this.body.position.x - 40, y: this.body.position.y - 40 },
      max: { x: this.body.position.x + 40, y: this.body.position.y + 40 }
    });
    
    const target = query.find(b => b !== this.body && b.label === 'TOOL');
    if (target) {
      this.grabbedBody = target;
    }
  }

  release() {
    this.grabbedBody = null;
  }
}
