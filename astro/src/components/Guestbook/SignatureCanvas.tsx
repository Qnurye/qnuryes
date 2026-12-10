import { Trash2Icon, Undo2Icon } from 'lucide-react';
import { getStroke } from 'perfect-freehand';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';

const LANDSCAPE_RATIO = 3 / 2;
const PORTRAIT_RATIO = 1 / 1;

interface Point {
  x: number;
  y: number;
  pressure: number;
}

export interface SignatureData {
  svg: string;
  bbox: { x: number; y: number; width: number; height: number };
}

interface SignatureCanvasProps {
  onSignatureChange: (data: SignatureData | null) => void;
  tapToSignLabel?: string;
  undoLabel?: string;
  clearLabel?: string;
  className?: string;
}

function getStrokeOptions(scale: number) {
  return {
    size: 4 * scale,
    thinning: 0.7,
    smoothing: 0.5,
    streamline: 0.4,
    easing: (t: number) => Math.sin((t * Math.PI) / 2),
    simulatePressure: true,
    start: {
      taper: 12 * scale,
      easing: (t: number) => t * t * t,
      cap: true,
    },
    end: {
      taper: 10 * scale,
      easing: (t: number) => t,
      cap: true,
    },
  };
}

function getSvgPathFromStroke(stroke: number[][]): string {
  if (!stroke.length) {
    return '';
  }

  const d = stroke.reduce(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length];
      acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      return acc;
    },
    ['M', ...stroke[0], 'Q'],
  );

  d.push('Z');
  return d.join(' ');
}

function fillStroke(ctx: CanvasRenderingContext2D, points: Point[], strokeScale: number, color: string): void {
  const outline = getStroke(
    points.map((p) => [p.x, p.y, p.pressure]),
    getStrokeOptions(strokeScale),
  );
  const pathData = getSvgPathFromStroke(outline);
  if (!pathData) {
    return;
  }
  ctx.fillStyle = color;
  ctx.fill(new Path2D(pathData));
}

function computeOutput(allStrokes: Point[][], strokeScale: number): SignatureData | null {
  if (allStrokes.length === 0) {
    return null;
  }

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  const paths: string[] = [];
  const opts = getStrokeOptions(strokeScale);

  for (const points of allStrokes) {
    const stroke = getStroke(
      points.map((p) => [p.x, p.y, p.pressure]),
      opts,
    );
    const pathData = getSvgPathFromStroke(stroke);
    if (!pathData) {
      continue;
    }
    paths.push(pathData);

    for (const [x, y] of stroke) {
      if (x < minX) {
        minX = x;
      }
      if (y < minY) {
        minY = y;
      }
      if (x > maxX) {
        maxX = x;
      }
      if (y > maxY) {
        maxY = y;
      }
    }
  }

  if (paths.length === 0) {
    return null;
  }

  const padding = 4;
  const bbox = {
    x: minX - padding,
    y: minY - padding,
    width: maxX - minX + padding * 2,
    height: maxY - minY + padding * 2,
  };

  return { svg: paths.join(' '), bbox };
}

function SignatureCanvas({
  onSignatureChange,
  tapToSignLabel,
  undoLabel,
  clearLabel,
  className,
}: SignatureCanvasProps): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Point[][]>([]);
  const currentStrokeRef = useRef<Point[]>([]);
  const isDrawingRef = useRef(false);
  const strokeScaleRef = useRef(1);
  const inkColorRef = useRef('#000');
  const frameRef = useRef(0);
  const pointerMapRef = useRef({ left: 0, top: 0, scaleX: 1, scaleY: 1 });

  const [strokeCount, setStrokeCount] = useState(0);

  const getStaticCanvas = useCallback((): HTMLCanvasElement => {
    staticCanvasRef.current ??= document.createElement('canvas');
    return staticCanvasRef.current;
  }, []);

  const present = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(getStaticCanvas(), 0, 0);
    if (currentStrokeRef.current.length > 0) {
      fillStroke(ctx, currentStrokeRef.current, strokeScaleRef.current, inkColorRef.current);
    }
  }, [getStaticCanvas]);

  const rebuildStaticLayer = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const staticCanvas = getStaticCanvas();
    if (staticCanvas.width !== canvas.width || staticCanvas.height !== canvas.height) {
      staticCanvas.width = canvas.width;
      staticCanvas.height = canvas.height;
    }
    const ctx = staticCanvas.getContext('2d');
    if (!ctx) {
      return;
    }
    inkColorRef.current = getComputedStyle(canvas).color || '#000';
    ctx.clearRect(0, 0, staticCanvas.width, staticCanvas.height);
    for (const stroke of strokesRef.current) {
      fillStroke(ctx, stroke, strokeScaleRef.current, inkColorRef.current);
    }
    present();
  }, [getStaticCanvas, present]);

  const cancelFrame = useCallback(() => {
    cancelAnimationFrame(frameRef.current);
    frameRef.current = 0;
  }, []);

  const scheduleFrame = useCallback(() => {
    if (frameRef.current) {
      return;
    }
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      present();
    });
  }, [present]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cssW = entry.contentRect.width;
        const dpr = window.devicePixelRatio || 1;
        const isLandscape = window.innerWidth >= window.innerHeight;
        const ratio = isLandscape ? LANDSCAPE_RATIO : PORTRAIT_RATIO;
        const cssH = cssW / ratio;

        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        canvas.style.height = `${cssH}px`;
        strokeScaleRef.current = dpr;
        rebuildStaticLayer();
      }
    });

    observer.observe(canvas);
    return () => observer.disconnect();
  }, [rebuildStaticLayer]);

  useEffect(() => {
    const observer = new MutationObserver(rebuildStaticLayer);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [rebuildStaticLayer]);

  useEffect(() => cancelFrame, [cancelFrame]);

  const toPoint = useCallback((event: PointerEvent): Point => {
    const { left, top, scaleX, scaleY } = pointerMapRef.current;
    return {
      x: (event.clientX - left) * scaleX,
      y: (event.clientY - top) * scaleY,
      pressure: event.pressure || 0.5,
    };
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }
      canvas.setPointerCapture(e.pointerId);
      const rect = canvas.getBoundingClientRect();
      pointerMapRef.current = {
        left: rect.left,
        top: rect.top,
        scaleX: canvas.width / rect.width,
        scaleY: canvas.height / rect.height,
      };
      isDrawingRef.current = true;
      currentStrokeRef.current = [toPoint(e.nativeEvent)];
      scheduleFrame();
    },
    [toPoint, scheduleFrame],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isDrawingRef.current) {
        return;
      }
      e.preventDefault();
      const coalesced = e.nativeEvent.getCoalescedEvents?.() ?? [];
      const samples = coalesced.length > 0 ? coalesced : [e.nativeEvent];
      for (const sample of samples) {
        currentStrokeRef.current.push(toPoint(sample));
      }
      scheduleFrame();
    },
    [toPoint, scheduleFrame],
  );

  const handlePointerUp = useCallback(() => {
    if (!isDrawingRef.current) {
      return;
    }
    isDrawingRef.current = false;
    cancelFrame();
    const finished = currentStrokeRef.current;
    currentStrokeRef.current = [];
    if (finished.length === 0) {
      present();
      return;
    }
    strokesRef.current = [...strokesRef.current, finished];
    const staticCtx = getStaticCanvas().getContext('2d');
    if (staticCtx) {
      fillStroke(staticCtx, finished, strokeScaleRef.current, inkColorRef.current);
    }
    present();
    setStrokeCount(strokesRef.current.length);
    onSignatureChange(computeOutput(strokesRef.current, strokeScaleRef.current));
  }, [cancelFrame, getStaticCanvas, present, onSignatureChange]);

  const handleUndo = useCallback(() => {
    trackEvent('guestbook_signature_undo');
    strokesRef.current = strokesRef.current.slice(0, -1);
    const count = strokesRef.current.length;
    setStrokeCount(count);
    onSignatureChange(count > 0 ? computeOutput(strokesRef.current, strokeScaleRef.current) : null);
    rebuildStaticLayer();
  }, [rebuildStaticLayer, onSignatureChange]);

  const handleClear = useCallback(() => {
    trackEvent('guestbook_signature_clear');
    strokesRef.current = [];
    setStrokeCount(0);
    onSignatureChange(null);
    rebuildStaticLayer();
  }, [rebuildStaticLayer, onSignatureChange]);

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="w-full cursor-crosshair rounded-md border bg-muted text-foreground"
          style={{ touchAction: 'none' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />
        {strokeCount === 0 && tapToSignLabel && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">
            {tapToSignLabel}
          </div>
        )}
      </div>

      {strokeCount > 0 && (
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleUndo}>
            <Undo2Icon />
            {undoLabel}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleClear}>
            <Trash2Icon />
            {clearLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

export default SignatureCanvas;
