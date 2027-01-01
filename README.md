# Ghost in the Grid: Emergent Hide-and-Seek Simulation

A sophisticated 2D simulation of a hide-and-seek game featuring emergent AI behaviors, dynamic physics, and progressive difficulty levels. Built with React and Matter.js, this project explores how simple rules can lead to complex strategic interactions between autonomous agents.

### Screenshots

<img width="1356" height="941" alt="Screenshot at Mar 27 21-28-47" src="https://github.com/user-attachments/assets/5c2f9d10-7a98-4685-9951-f5c5bc10bd06" />
<img width="1355" height="940" alt="Screenshot at Mar 27 21-30-13" src="https://github.com/user-attachments/assets/9bf4f5bc-ab23-44c1-99c8-6a97e32bee2a" />
<img width="1355" height="938" alt="Screenshot at Mar 27 21-29-40" src="https://github.com/user-attachments/assets/66e9ebcf-a311-4b0c-80cc-da4454f163d9" />
<img width="1356" height="942" alt="Screenshot at Mar 27 21-29-12" src="https://github.com/user-attachments/assets/4afea701-c945-4ef3-9784-6dbcb450112e" />

## Features

- **Emergent AI Behaviors**: Agents (Hider and Seeker) use pathfinding and environmental awareness to achieve their goals.
- **Dynamic Physics**: Powered by `matter-js`, agents can interact with, move, and wedge tools (boxes, planks, ramps) to create barriers or escape routes.
- **Advanced Vision System**: Realistic line-of-sight calculations with FOV, range, and multi-point detection to prevent "unfair" wins.
- **Progressive Difficulty**: Three distinct levels (Easy, Medium, Hard) that scale agent speed, vision range, and tool properties.
- **Real-time Feedback**: Visual indicators for spotting progress, vision cones, and game state transitions.

## Tech Stack

- **Frontend**: React 18+, TypeScript, Vite
- **Physics Engine**: [Matter.js](https://brm.io/matter-js/)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Animations**: Framer Motion

## Architecture

The project follows a modular, object-oriented design:

```mermaid
graph TD
    Engine[Simulation Engine] --> Hider[Hider Agent]
    Engine --> Seeker[Seeker Agent]
    Engine --> VisionSystem[Vision System]
    Hider --> Agent[Base Agent Class]
    Seeker --> Agent
    VisionSystem --> Raycasting[Raycasting Logic]
```

### Key Components

- **`Engine.ts`**: The core orchestrator. Manages the physics world, game phases (Preparation, Search, Over), and rendering loop.
- **`Agent.ts`**: Base class for autonomous entities. Handles movement physics, path following, and rotation smoothing.
- **`VisionSystem.ts`**: Implements a robust raycasting system. It checks multiple points on a target to ensure realistic detection.
- **`Hider.ts` / `Seeker.ts`**: Subclasses containing specific "thinking" logic for each role.

## Code Snippets

### Robust Vision Detection
The Seeker doesn't just "know" where the Hider is. It must physically see at least two points on the Hider's body:

```typescript
// VisionSystem.ts
static canSee(from: Point, to: Point, obstacles: Matter.Body[], fov: number, angle: number, range: number): boolean {
  const dist = Matter.Vector.magnitude(Matter.Vector.sub(to, from));
  if (dist > range) return false;

  // Check multiple points on the target body
  const targetPoints = [
    to, // Center
    { x: to.x - 15, y: to.y }, // Left
    { x: to.x + 15, y: to.y }, // Right
    { x: to.x, y: to.y - 15 }, // Top
    { x: to.x, y: to.y + 15 }  // Bottom
  ];

  let visiblePoints = 0;
  for (const point of targetPoints) {
    if (this.isPointVisible(from, point, obstacles)) {
      visiblePoints++;
    }
  }

  return visiblePoints >= 2; // Require at least 2 points for a "lock"
}
```

## Getting Started

1. **Clone the repository**:
   ```bash
   git clone https://github.com/harishkotra/ghost-in-the-grid.git
   ```
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Run the development server**:
   ```bash
   npm run dev
   ```

## Contributing

We welcome contributions! Whether it's fixing a bug or adding a new feature, feel free to fork and submit a PR.

### Ideas for New Features:
- **Multi-Agent Mode**: Add multiple Hiders or Seekers for team-based dynamics.
- **Procedural Map Generation**: Generate random obstacle layouts for every round.
- **Genetic Algorithms**: Train agents to evolve better hiding/seeking strategies over time.
- **Sound System**: Implement "noise" where Seekers can hear Hiders moving tools.

## License

MITNC-1.1: MIT-style terms plus a No Capture clause.

Use, copy, modify, merge, publish, distribute and sell this freely, commercial use included.

It is not OSI open source. A lab that trains on public knowledge and then restricts public
research, or VIP-gates frontier models to a hand-picked few, is excluded from the license
until that conduct has been cured publicly for 30 consecutive days.

See [LICENSE](LICENSE) for the full text.
