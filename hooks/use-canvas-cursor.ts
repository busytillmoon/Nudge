import { useEffect, useRef } from 'react';

interface CursorConfig {
  friction?: number;
  trails?: number;
  size?: number;
  dampening?: number;
  tension?: number;
  color?: string;
  /** When false, cursor trail is disabled */
  enabled?: boolean;
}

class Oscillator {
  phase: number;
  offset: number;
  frequency: number;
  amplitude: number;
  private value: number = 0;

  constructor(config: { phase?: number; offset?: number; frequency?: number; amplitude?: number } = {}) {
    this.phase = config.phase || 0;
    this.offset = config.offset || 0;
    this.frequency = config.frequency || 0.001;
    this.amplitude = config.amplitude || 1;
  }

  update(): number {
    this.phase += this.frequency;
    this.value = this.offset + Math.sin(this.phase) * this.amplitude;
    return this.value;
  }

  getValue(): number {
    return this.value;
  }
}

class Node {
  x: number = 0;
  y: number = 0;
  vy: number = 0;
  vx: number = 0;
}

class Line {
  spring: number;
  friction: number;
  nodes: Node[] = [];
  private config: CursorConfig;

  constructor(config: CursorConfig & { spring: number }, pos: { x: number; y: number }) {
    this.config = config;
    this.spring = config.spring + 0.1 * Math.random() - 0.02;
    this.friction = (config.friction || 0.5) + 0.01 * Math.random() - 0.002;
    
    const size = config.size || 50;
    for (let i = 0; i < size; i++) {
      const node = new Node();
      node.x = pos.x;
      node.y = pos.y;
      this.nodes.push(node);
    }
  }

  update(pos: { x: number; y: number }): void {
    const spring = this.spring;
    const node = this.nodes[0];
    
    node.vx += (pos.x - node.x) * spring;
    node.vy += (pos.y - node.y) * spring;
    
    const dampening = this.config.dampening || 0.25;
    
    for (let i = 0; i < this.nodes.length; i++) {
      const currentNode = this.nodes[i];
      
      if (i > 0) {
        const prevNode = this.nodes[i - 1];
        currentNode.vx += (prevNode.x - currentNode.x) * spring;
        currentNode.vy += (prevNode.y - currentNode.y) * spring;
        currentNode.vx += prevNode.vx * dampening;
        currentNode.vy += prevNode.vy * dampening;
      }
      
      currentNode.vx *= this.friction;
      currentNode.vy *= this.friction;
      currentNode.x += currentNode.vx;
      currentNode.y += currentNode.vy;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const firstNode = this.nodes[0];
    let x = firstNode.x;
    let y = firstNode.y;
    
    ctx.beginPath();
    ctx.moveTo(x, y);
    
    for (let i = 1; i < this.nodes.length - 2; i++) {
      const currentNode = this.nodes[i];
      const nextNode = this.nodes[i + 1];
      x = 0.5 * (currentNode.x + nextNode.x);
      y = 0.5 * (currentNode.y + nextNode.y);
      ctx.quadraticCurveTo(currentNode.x, currentNode.y, x, y);
    }
    
    const secondLastNode = this.nodes[this.nodes.length - 2];
    const lastNode = this.nodes[this.nodes.length - 1];
    ctx.quadraticCurveTo(secondLastNode.x, secondLastNode.y, lastNode.x, lastNode.y);
    ctx.stroke();
    ctx.closePath();
  }
}

export function useCanvasCursor(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  containerRef: React.RefObject<HTMLDivElement | null>,
  config: CursorConfig = {}
) {
  const animationFrameRef = useRef<number | undefined>(undefined);
  const linesRef = useRef<Line[]>([]);
  const posRef = useRef({ x: 0, y: 0 });
  const lastClientPosRef = useRef({ x: 0, y: 0 });
  const oscillatorRef = useRef<Oscillator | null>(null);
  const isActiveRef = useRef(false);
  const configRef = useRef(config);
  configRef.current = config;

  const defaultConfig: Required<CursorConfig> = {
    friction: 0.5,
    trails: 20,
    size: 50,
    dampening: 0.25,
    tension: 0.98,
    color: 'hsla(0, 50%, 50%, 0.2)',
    enabled: true,
  };

  useEffect(() => {
    if (config.enabled === false) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const getFinalConfig = () => ({ ...defaultConfig, ...configRef.current });

    // Initialize oscillator
    oscillatorRef.current = new Oscillator({
      phase: Math.random() * 2 * Math.PI,
      amplitude: 85,
      frequency: 0.0015,
      offset: 285,
    });

    // Resize canvas
    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };

    resizeCanvas();

    // Keep canvas in sync when container size changes (e.g. after layout)
    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    resizeObserver.observe(container);

    // Mouse/touch handlers
    const handleMove = (e: MouseEvent | TouchEvent) => {
      const rect = container.getBoundingClientRect();
      if (e instanceof MouseEvent) {
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        posRef.current.x = x;
        posRef.current.y = y;
        lastClientPosRef.current = { x: e.clientX, y: e.clientY };
      } else if (e.touches?.[0]) {
        const x = e.touches[0].clientX - rect.left;
        const y = e.touches[0].clientY - rect.top;
        posRef.current.x = x;
        posRef.current.y = y;
        lastClientPosRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    };

    const activate = () => {
      if (isActiveRef.current) return;
      isActiveRef.current = true;
      const finalConfig = getFinalConfig();
      linesRef.current = [];
      for (let i = 0; i < finalConfig.trails; i++) {
        const springValue = 0.4 + (i / finalConfig.trails) * 0.025;
        linesRef.current.push(
          new Line(
            { ...finalConfig, spring: springValue },
            posRef.current
          )
        );
      }
    };

    const deactivate = () => {
      isActiveRef.current = false;
    };

    // Use mouseover/mouseout so we activate when cursor is over container OR any child
    // (mouseenter doesn't fire when entering directly over a child in some cases)
    const handleOver = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target && (container.contains(target) || target === container)) {
        activate();
        handleMove(e);
      }
    };

    const handleOut = (e: MouseEvent) => {
      const related = e.relatedTarget as Element | null;
      if (!related || !container.contains(related)) {
        deactivate();
      }
    };

    // Render function (reads config from ref so no effect re-run needed)
    const render = () => {
      if (!isActiveRef.current || !ctx) {
        animationFrameRef.current = requestAnimationFrame(render);
        return;
      }

      const finalConfig = getFinalConfig();

      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'lighter';
      
      const hue = Math.round(oscillatorRef.current?.update() || 0);
      const colorMatch = finalConfig.color.match(/hsla?\((\d+),/);
      if (colorMatch) {
        ctx.strokeStyle = finalConfig.color.replace(/hsla?\(\d+/, `hsla(${hue}`);
      } else {
        ctx.strokeStyle = finalConfig.color;
      }
      ctx.lineWidth = 1;

      for (const line of linesRef.current) {
        line.update(posRef.current);
        line.draw(ctx);
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    // Event listeners (mouseover/mouseout so we activate over any child)
    container.addEventListener('mouseenter', activate);
    container.addEventListener('mouseleave', deactivate);
    container.addEventListener('mouseover', handleOver);
    container.addEventListener('mouseout', handleOut);
    container.addEventListener('mousemove', handleMove);
    container.addEventListener('touchmove', handleMove);
    window.addEventListener('resize', resizeCanvas);

    // If cursor is already over container when effect runs, activate (avoids "sometimes not working")
    const rect = container.getBoundingClientRect();
    const last = lastClientPosRef.current;
    if (rect.width > 0 && rect.height > 0 && last.x >= rect.left && last.x <= rect.right && last.y >= rect.top && last.y <= rect.bottom) {
      posRef.current.x = last.x - rect.left;
      posRef.current.y = last.y - rect.top;
      activate();
    }

    // Start rendering
    render();

    // Cleanup
    return () => {
      resizeObserver.disconnect();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      container.removeEventListener('mouseenter', activate);
      container.removeEventListener('mouseleave', deactivate);
      container.removeEventListener('mouseover', handleOver);
      container.removeEventListener('mouseout', handleOut);
      container.removeEventListener('mousemove', handleMove);
      container.removeEventListener('touchmove', handleMove);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [canvasRef, containerRef, config.enabled]);
}
