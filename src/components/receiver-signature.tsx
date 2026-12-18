import { useRef, type PointerEvent } from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReceiverSignature({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const previous = useRef<{ x: number; y: number } | null>(null);
  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * 1200 / bounds.width, y: (event.clientY - bounds.top) * 360 / bounds.height };
  };
  const start = (event: PointerEvent<HTMLCanvasElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    previous.current = point(event);
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    context.strokeStyle = getComputedStyle(event.currentTarget).color;
    context.lineWidth = 4;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(previous.current.x, previous.current.y);
    context.lineTo(previous.current.x + 0.1, previous.current.y + 0.1);
    context.stroke();
  };
  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!previous.current) return;
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    const next = point(event);
    context.beginPath();
    context.moveTo(previous.current.x, previous.current.y);
    context.lineTo(next.x, next.y);
    context.stroke();
    previous.current = next;
  };
  const finish = () => {
    if (!previous.current) return;
    previous.current = null;
    if (canvas.current) onChange(canvas.current.toDataURL("image/png"));
  };
  return <div>
    <div className="mb-2 flex items-center justify-between" data-html2canvas-ignore>
      <span className="text-sm font-medium">Receiver’s signature</span>
      <Button variant="ghost" size="icon" title="Clear signature" aria-label="Clear signature" onClick={() => { canvas.current?.getContext("2d")?.clearRect(0, 0, 1200, 360); previous.current = null; onChange(""); }}><Eraser /></Button>
    </div>
    <canvas ref={canvas} width={1200} height={360} aria-label="Receiver signature drawing area" onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} className="block aspect-[10/3] w-full touch-none rounded-md border border-input bg-card text-ink" data-html2canvas-ignore />
    {value && <img src={value} alt="Receiver’s signature" className="hidden" />}
  </div>;
}