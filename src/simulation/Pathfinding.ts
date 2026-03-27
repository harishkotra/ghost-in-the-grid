import { Point } from './types';

export class Pathfinding {
  private gridSize: number = 40;
  private width: number;
  private height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  findPath(start: Point, end: Point, isObstacle: (p: Point) => boolean): Point[] {
    const startNode = this.toGrid(start);
    const endNode = this.toGrid(end);

    const openSet: GridNode[] = [startNode];
    const closedSet = new Set<string>();
    const cameFrom = new Map<string, GridNode>();
    const gScore = new Map<string, number>();
    const fScore = new Map<string, number>();

    const startKey = this.key(startNode);
    gScore.set(startKey, 0);
    fScore.set(startKey, this.heuristic(startNode, endNode));

    while (openSet.length > 0) {
      openSet.sort((a, b) => (fScore.get(this.key(a)) || Infinity) - (fScore.get(this.key(b)) || Infinity));
      const current = openSet.shift()!;
      const currentKey = this.key(current);

      if (current.x === endNode.x && current.y === endNode.y) {
        return this.reconstructPath(cameFrom, current);
      }

      closedSet.add(currentKey);

      for (const neighbor of this.getNeighbors(current)) {
        const neighborKey = this.key(neighbor);
        if (closedSet.has(neighborKey) || isObstacle(this.fromGrid(neighbor))) continue;

        const tentativeGScore = (gScore.get(currentKey) || Infinity) + 1;

        if (!openSet.some(n => n.x === neighbor.x && n.y === neighbor.y)) {
          openSet.push(neighbor);
        } else if (tentativeGScore >= (gScore.get(neighborKey) || Infinity)) {
          continue;
        }

        cameFrom.set(neighborKey, current);
        gScore.set(neighborKey, tentativeGScore);
        fScore.set(neighborKey, tentativeGScore + this.heuristic(neighbor, endNode));
      }
    }

    return [];
  }

  private toGrid(p: Point): GridNode {
    return {
      x: Math.floor(p.x / this.gridSize),
      y: Math.floor(p.y / this.gridSize)
    };
  }

  private fromGrid(n: GridNode): Point {
    return {
      x: n.x * this.gridSize + this.gridSize / 2,
      y: n.y * this.gridSize + this.gridSize / 2
    };
  }

  private key(n: GridNode): string {
    return `${n.x},${n.y}`;
  }

  private heuristic(a: GridNode, b: GridNode): number {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  private getNeighbors(n: GridNode): GridNode[] {
    const neighbors: GridNode[] = [];
    const dirs = [{x:0,y:1},{x:0,y:-1},{x:1,y:0},{x:-1,y:0}];
    for (const d of dirs) {
      const nx = n.x + d.x;
      const ny = n.y + d.y;
      if (nx >= 0 && nx < this.width / this.gridSize && ny >= 0 && ny < this.height / this.gridSize) {
        neighbors.push({x: nx, y: ny});
      }
    }
    return neighbors;
  }

  private reconstructPath(cameFrom: Map<string, GridNode>, current: GridNode): Point[] {
    const path: Point[] = [this.fromGrid(current)];
    while (cameFrom.has(this.key(current))) {
      current = cameFrom.get(this.key(current))!;
      path.unshift(this.fromGrid(current));
    }
    return path;
  }
}

interface GridNode {
  x: number;
  y: number;
}
