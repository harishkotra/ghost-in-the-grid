import Matter from 'matter-js';
import { Agent } from './Agent';
import { AgentType, Point, GamePhase } from './types';

export class Seeker extends Agent {
  private corners: Point[] = [
    { x: 720, y: 80 },
    { x: 720, y: 520 },
    { x: 80, y: 520 },
    { x: 80, y: 80 },
    { x: 400, y: 300 }, // Center
    { x: 200, y: 150 }, // Near obstacles
    { x: 600, y: 450 }
  ];
  private currentTargetIndex: number = 0;
  private suspicionMap: Map<string, number> = new Map(); // grid-based suspicion
  private lastHiderPos: Point | null = null;
  private suspicionTimer: number = 0;

  constructor(x: number, y: number) {
    super(x, y, 15, AgentType.SEEKER);
    this.speed = 0.0007;
    this.maxForce = 0.03;
  }

  think(phase: GamePhase, hiderPos: Point, tools: Matter.Body[]) {
    if (phase === GamePhase.PREPARATION) {
      Matter.Body.setPosition(this.body, { x: 100, y: 100 });
      Matter.Body.setVelocity(this.body, { x: 0, y: 0 });
      this.currentTargetIndex = 0;
      this.path = [];
      this.suspicionTimer = 0;
      return;
    }

    if (phase === GamePhase.SEARCH) {
      // Update suspicion if hider is nearby (even if not seen, seeker might "sense" something)
      const distToHider = Matter.Vector.magnitude(Matter.Vector.sub(this.body.position, hiderPos));
      if (distToHider < 150) {
        this.suspicionTimer = 100; // High suspicion
        this.lastHiderPos = { ...hiderPos };
      }

      if (this.suspicionTimer > 0) {
        this.suspicionTimer--;
        if (this.lastHiderPos && this.path.length === 0) {
          // Investigate last known or suspected position
          const offset = { x: (Math.random() - 0.5) * 100, y: (Math.random() - 0.5) * 100 };
          this.path = [{ x: this.lastHiderPos.x + offset.x, y: this.lastHiderPos.y + offset.y }];
        }
      } else if (this.path.length === 0) {
        // Systematic search
        const target = this.corners[this.currentTargetIndex];
        this.path = [target];
        this.currentTargetIndex = (this.currentTargetIndex + 1) % this.corners.length;
      }

      // Peeking logic: more persistent investigation of tools
      const nearestTool = tools.find(t => {
        const dist = Matter.Vector.magnitude(Matter.Vector.sub(this.body.position, t.position));
        return dist < 150;
      });

      if (nearestTool && Math.random() < 0.1) {
        const angle = Math.atan2(nearestTool.position.y - this.body.position.y, nearestTool.position.x - this.body.position.x);
        // Circle around the tool to see behind it
        const peekPoints = [];
        for (let i = 0; i < 4; i++) {
          const a = angle + (i * Math.PI / 2);
          peekPoints.push({
            x: nearestTool.position.x + Math.cos(a) * 70,
            y: nearestTool.position.y + Math.sin(a) * 70
          });
        }
        this.path = [...peekPoints, ...this.path];
      }
    }
  }
}
