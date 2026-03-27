import Matter from 'matter-js';
import { Agent } from './Agent';
import { AgentType, Point, GamePhase } from './types';
import { VisionSystem } from './VisionSystem';

export class Hider extends Agent {
  private targetCorner: Point = { x: 720, y: 520 }; // Default hiding corner
  private isHiding: boolean = false;
  private strategicPoints: Point[] = [
    { x: 200, y: 75 },   // Gap 1
    { x: 600, y: 525 },  // Gap 2
    { x: 100, y: 450 },  // Gap 3
    { x: 700, y: 150 }   // Gap 4
  ];
  private pluggedPoints: Set<number> = new Set();

  constructor(x: number, y: number) {
    super(x, y, 15, AgentType.HIDER);
    // Randomly pick a corner at start (not the seeker's corner)
    const corners = [
      { x: 720, y: 80 },
      { x: 80, y: 520 },
      { x: 720, y: 520 }
    ];
    this.targetCorner = corners[Math.floor(Math.random() * corners.length)];
  }

  think(phase: GamePhase, seekerPos: Point, tools: Matter.Body[], walls: Matter.Body[]) {
    if (phase === GamePhase.PREPARATION) {
      if (!this.grabbedBody) {
        // Find tools that are NOT near our target corner or plugged points
        const availableTools = tools.filter(t => {
          const nearCorner = Matter.Vector.magnitude(Matter.Vector.sub(t.position, this.targetCorner)) < 100;
          const nearPlugged = Array.from(this.pluggedPoints).some(idx => 
            Matter.Vector.magnitude(Matter.Vector.sub(t.position, this.strategicPoints[idx])) < 50
          );
          return !nearCorner && !nearPlugged;
        });

        if (availableTools.length > 0) {
          // Prefer planks for gaps
          const nearestTool = availableTools.reduce((prev, curr) => {
            const isPrevPlank = prev.label === 'TOOL_PLANK';
            const isCurrPlank = curr.label === 'TOOL_PLANK';
            if (isCurrPlank && !isPrevPlank) return curr;
            if (!isCurrPlank && isPrevPlank) return prev;
            
            const distPrev = Matter.Vector.magnitude(Matter.Vector.sub(this.body.position, prev.position));
            const distCurr = Matter.Vector.magnitude(Matter.Vector.sub(this.body.position, curr.position));
            return distCurr < distPrev ? curr : prev;
          });
          
          const dist = Matter.Vector.magnitude(Matter.Vector.sub(this.body.position, nearestTool.position));
          if (dist < 40) {
            this.grab(tools);
            this.path = [];
          } else {
            this.path = [nearestTool.position];
          }
        } else {
          // All tools are used, position self in corner
          this.path = [this.targetCorner];
        }
      } else {
        // Decide where to put the tool
        let dropPoint = this.targetCorner;
        let isPlugging = false;
        let pointIdx = -1;

        // Try to plug a gap first
        for (let i = 0; i < this.strategicPoints.length; i++) {
          if (!this.pluggedPoints.has(i)) {
            dropPoint = this.strategicPoints[i];
            isPlugging = true;
            pointIdx = i;
            break;
          }
        }

        if (!isPlugging) {
          // Build enclosure in corner
          const offset = {
            x: (this.targetCorner.x < 400 ? 1 : -1) * 70,
            y: (this.targetCorner.y < 300 ? 1 : -1) * 70
          };
          dropPoint = {
            x: this.targetCorner.x + offset.x,
            y: this.targetCorner.y + offset.y
          };
        }

        // Move to drop point
        this.path = [dropPoint];
        
        const dist = Matter.Vector.magnitude(Matter.Vector.sub(this.body.position, dropPoint));
        if (dist < 40) {
          // Wedging logic
          const pushDir = Matter.Vector.normalise(Matter.Vector.sub(dropPoint, this.body.position));
          const wedgeForce = Matter.Vector.mult(pushDir, 0.05);
          Matter.Body.applyForce(this.grabbedBody, this.grabbedBody.position, wedgeForce);

          if (isPlugging) this.pluggedPoints.add(pointIdx);
          this.release();
          this.path = [];
        }
      }
    } else if (phase === GamePhase.SEARCH) {
      const distToSeeker = Matter.Vector.magnitude(Matter.Vector.sub(this.body.position, seekerPos));
      
      const canBeSeen = VisionSystem.canSee(
        seekerPos,
        this.body.position,
        [...walls, ...tools],
        Math.PI * 2 / 3,
        Math.atan2(this.body.position.y - seekerPos.y, this.body.position.x - seekerPos.x),
        400
      );

      if (canBeSeen || distToSeeker < 200) {
        // Find nearest tool
        const nearestTool = tools.reduce((prev, curr) => {
          const distPrev = Matter.Vector.magnitude(Matter.Vector.sub(this.body.position, prev.position));
          const distCurr = Matter.Vector.magnitude(Matter.Vector.sub(this.body.position, curr.position));
          return distCurr < distPrev ? curr : prev;
        });

        const distToTool = Matter.Vector.magnitude(Matter.Vector.sub(this.body.position, nearestTool.position));
        
        if (distToTool < 60) {
          // If it's a ramp, try to use it to impede seeker or launch self
          if (nearestTool.label === 'TOOL_RAMP') {
            const pushDir = Matter.Vector.normalise(Matter.Vector.sub(seekerPos, this.body.position));
            // Apply force to ramp to flip it or wedge it
            Matter.Body.applyForce(nearestTool, nearestTool.position, Matter.Vector.mult(pushDir, 0.1));
          } else {
            const pushDir = Matter.Vector.normalise(Matter.Vector.sub(seekerPos, this.body.position));
            Matter.Body.applyForce(nearestTool, nearestTool.position, Matter.Vector.mult(pushDir, 0.08));
          }
        }

        const dirFromSeeker = Matter.Vector.normalise(Matter.Vector.sub(nearestTool.position, seekerPos));
        const hidePos = Matter.Vector.add(nearestTool.position, Matter.Vector.mult(dirFromSeeker, 50));
        
        hidePos.x = Math.max(40, Math.min(760, hidePos.x));
        hidePos.y = Math.max(40, Math.min(560, hidePos.y));
        
        this.path = [hidePos];
      } else {
        this.path = [];
        Matter.Body.setVelocity(this.body, { x: 0, y: 0 });
      }
    }
  }
}
