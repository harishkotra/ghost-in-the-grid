import Matter from 'matter-js';
import { CONFIG, GamePhase, COLORS, Difficulty, SimulationConfig, DIFFICULTY_CONFIGS } from './types';
import { Hider } from './Hider';
import { Seeker } from './Seeker';
import { VisionSystem } from './VisionSystem';

export class Engine {
  engine: Matter.Engine;
  world: Matter.World;
  hider: Hider;
  seeker: Seeker;
  tools: Matter.Body[] = [];
  walls: Matter.Body[] = [];
  phase: GamePhase = GamePhase.PREPARATION;
  timer: number;
  isSpotted: boolean = false;
  spottingTimer: number = 0;
  readonly MAX_SPOTTING_TIME: number = 500; // 0.5 seconds to confirm sighting
  difficulty: Difficulty;
  config: SimulationConfig;

  constructor(difficulty: Difficulty = Difficulty.MEDIUM) {
    this.difficulty = difficulty;
    this.config = DIFFICULTY_CONFIGS[difficulty];
    this.timer = this.config.prepTime;

    this.engine = Matter.Engine.create();
    this.world = this.engine.world;
    this.engine.gravity.y = 0;

    this.hider = new Hider(400, 300);
    this.seeker = new Seeker(100, 100);

    // Apply difficulty-based speeds
    this.hider.speed = this.config.agentSpeed;
    this.seeker.speed = this.config.agentSpeed * 1.2;

    this.setupWorld();
  }

  setupWorld() {
    const wallOptions = { isStatic: true, friction: 0.5, label: 'WALL' };
    
    // Boundary walls
    this.walls = [
      Matter.Bodies.rectangle(400, 0, 800, 20, wallOptions),
      Matter.Bodies.rectangle(400, 600, 800, 20, wallOptions),
      Matter.Bodies.rectangle(0, 300, 20, 600, wallOptions),
      Matter.Bodies.rectangle(800, 300, 20, 600, wallOptions),
    ];

    // Add complex static obstacles (inner walls)
    const innerWalls = [
      Matter.Bodies.rectangle(200, 150, 150, 20, wallOptions),
      Matter.Bodies.rectangle(600, 450, 150, 20, wallOptions),
      Matter.Bodies.rectangle(200, 450, 20, 150, wallOptions),
      Matter.Bodies.rectangle(600, 150, 20, 150, wallOptions),
    ];
    this.walls.push(...innerWalls);

    // Spawn tools based on difficulty
    const toolCount = this.difficulty === Difficulty.HARD ? 10 : this.difficulty === Difficulty.MEDIUM ? 7 : 5;
    
    for (let i = 0; i < toolCount; i++) {
      const isPlank = Math.random() > 0.6;
      const isRamp = !isPlank && Math.random() > 0.7;

      let tool;
      if (isPlank) {
        tool = Matter.Bodies.rectangle(
          200 + Math.random() * 400,
          200 + Math.random() * 200,
          120, 15,
          { friction: 0.8, mass: this.config.toolMass, label: 'TOOL_PLANK' }
        );
      } else if (isRamp) {
        // Triangle ramp
        tool = Matter.Bodies.fromVertices(
          200 + Math.random() * 400,
          200 + Math.random() * 200,
          [[{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 0, y: 40 }]],
          { friction: 0.8, mass: this.config.toolMass, label: 'TOOL_RAMP' }
        );
      } else {
        tool = Matter.Bodies.rectangle(
          200 + Math.random() * 400,
          200 + Math.random() * 200,
          40, 40,
          { friction: 0.8, mass: this.config.toolMass * 1.5, label: 'TOOL_BOX' }
        );
      }
      this.tools.push(tool);
    }

    Matter.Composite.add(this.world, [...this.walls, ...this.tools, this.hider.body, this.seeker.body]);
  }

  update(dt: number) {
    this.timer -= dt / 1000;

    if (this.phase === GamePhase.PREPARATION && this.timer <= 0) {
      this.phase = GamePhase.SEARCH;
      this.timer = this.config.searchTime;
      // Lock tools (make them much heavier)
      this.tools.forEach(t => Matter.Body.setMass(t, this.config.toolMass * 10));
    } else if (this.phase === GamePhase.SEARCH && this.timer <= 0) {
      this.phase = GamePhase.OVER;
    }

    this.hider.think(this.phase, this.seeker.body.position, this.tools, this.walls);
    this.seeker.think(this.phase, this.hider.body.position, this.tools);

    this.hider.update(this.engine);
    this.seeker.update(this.engine);

    // Cap dt to prevent physics explosions (e.g. when tab is inactive)
    const cappedDt = Math.min(dt, 33);
    Matter.Engine.update(this.engine, cappedDt);

    // Defensive check for NaN positions
    if (isNaN(this.hider.body.position.x) || isNaN(this.hider.body.position.y)) {
      Matter.Body.setPosition(this.hider.body, { x: 400, y: 300 });
      Matter.Body.setVelocity(this.hider.body, { x: 0, y: 0 });
    }
    if (isNaN(this.seeker.body.position.x) || isNaN(this.seeker.body.position.y)) {
      Matter.Body.setPosition(this.seeker.body, { x: 100, y: 100 });
      Matter.Body.setVelocity(this.seeker.body, { x: 0, y: 0 });
    }

    // Check vision
    if (this.phase === GamePhase.SEARCH) {
      const canSeeNow = VisionSystem.canSee(
        this.seeker.body.position,
        this.hider.body.position,
        [...this.walls, ...this.tools],
        this.config.seekerFov,
        this.seeker.smoothedAngle,
        this.config.seekerRange
      );
      
      if (canSeeNow) {
        this.spottingTimer += dt;
        if (this.spottingTimer >= this.MAX_SPOTTING_TIME) {
          this.isSpotted = true;
          this.phase = GamePhase.OVER;
        }
      } else {
        this.spottingTimer = Math.max(0, this.spottingTimer - dt * 0.5); // Fade spotting slowly
      }
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, 800, 600);

    // Draw grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 800; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }
    for (let y = 0; y < 600; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(800, y);
      ctx.stroke();
    }

    // Draw walls
    ctx.fillStyle = COLORS.WALL;
    this.walls.forEach(w => this.drawBody(ctx, w));

    // Draw vision cone
    if (this.phase === GamePhase.SEARCH || this.phase === GamePhase.OVER) {
      const cone = VisionSystem.getVisionCone(
        this.seeker.body.position,
        this.seeker.smoothedAngle,
        this.config.seekerFov,
        this.config.seekerRange,
        [...this.walls, ...this.tools]
      );
      if (cone && cone.length > 0) {
        const gradient = ctx.createRadialGradient(
          this.seeker.body.position.x, this.seeker.body.position.y, 0,
          this.seeker.body.position.x, this.seeker.body.position.y, this.config.seekerRange
        );
        gradient.addColorStop(0, 'rgba(255, 0, 0, 0.3)');
        gradient.addColorStop(0.5, 'rgba(255, 0, 0, 0.05)');
        gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(cone[0].x, cone[0].y);
        for (let i = 1; i < cone.length; i++) {
          ctx.lineTo(cone[i].x, cone[i].y);
        }
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 0, 0, 0.1)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cone[0].x, cone[0].y);
        ctx.lineTo(cone[1].x, cone[1].y);
        ctx.moveTo(cone[0].x, cone[0].y);
        ctx.lineTo(cone[cone.length - 1].x, cone[cone.length - 1].y);
        ctx.stroke();
      }
    }

    // Draw tools
    ctx.fillStyle = COLORS.TOOL;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    this.tools.forEach(t => {
      this.drawBody(ctx, t);
      ctx.stroke();
    });

    // Draw characters
    this.drawAgentModel(ctx, this.hider.body, COLORS.HIDER, true);
    this.drawAgentModel(ctx, this.seeker.body, COLORS.SEEKER, false);

    // Draw spotting indicator
    if (this.spottingTimer > 0 && this.phase === GamePhase.SEARCH) {
      const { x, y } = this.hider.body.position;
      const progress = this.spottingTimer / this.MAX_SPOTTING_TIME;
      
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 25, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * progress));
      ctx.strokeStyle = `rgba(255, 0, 0, ${0.3 + progress * 0.7})`;
      ctx.lineWidth = 4;
      ctx.stroke();
      
      // Warning text
      if (progress > 0.5) {
        ctx.fillStyle = '#FF0000';
        ctx.font = 'bold 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SPOTTED!', x, y - 35);
      }
      ctx.restore();
    }

    this.drawPhaseOverlay(ctx);
  }

  private drawPhaseOverlay(ctx: CanvasRenderingContext2D) {
    ctx.save();
    const padding = 20;
    const width = 240;
    const height = 50;
    const x = 400 - width / 2;
    const y = 30;

    // Glass effect background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 12);
    ctx.fill();
    ctx.strokeStyle = this.phase === GamePhase.SEARCH ? 'rgba(255, 0, 0, 0.5)' : 'rgba(0, 255, 0, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    let text = '';
    if (this.phase === GamePhase.PREPARATION) {
      text = `PREP PHASE: ${Math.ceil(this.timer)}s`;
    } else if (this.phase === GamePhase.SEARCH) {
      text = `SEARCHING: ${Math.ceil(this.timer)}s`;
      // Pulse effect for searching
      const pulse = Math.sin(Date.now() / 200) * 0.2 + 0.8;
      ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
    } else {
      text = this.isSpotted ? 'SEEKER WINS!' : 'HIDER WINS!';
      ctx.fillStyle = this.isSpotted ? COLORS.SEEKER : COLORS.HIDER;
    }
    
    ctx.fillText(text, 400, y + height / 2);
    ctx.restore();
  }

  private drawAgentModel(ctx: CanvasRenderingContext2D, body: Matter.Body, color: string, isHider: boolean) {
    const { x, y } = body.position;
    const angle = (body as any).smoothedAngle || body.angle;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Glow
    ctx.shadowBlur = 20;
    ctx.shadowColor = color;

    if (isHider) {
      // Hider Model: Ghost-like triangle/shield
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-10, -12);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-10, 12);
      ctx.closePath();
      ctx.fill();
      
      // Inner detail
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(-5, 0);
      ctx.stroke();
    } else {
      // Seeker Model: Sharp arrowhead/detective drone
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-12, -15);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-12, 15);
      ctx.closePath();
      ctx.fill();

      // Eye/Lens
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(5, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawBody(ctx: CanvasRenderingContext2D, body: Matter.Body) {
    ctx.beginPath();
    const vertices = body.vertices;
    if (!vertices || vertices.length === 0) return;
    ctx.moveTo(vertices[0].x, vertices[0].y);
    for (let i = 1; i < vertices.length; i++) {
      ctx.lineTo(vertices[i].x, vertices[i].y);
    }
    ctx.closePath();
    ctx.fill();
  }
}
