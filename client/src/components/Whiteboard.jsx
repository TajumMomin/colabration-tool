import React, { useState, useEffect, useRef } from 'react';
import { Palette, Trash2, ShieldAlert, Eraser, Square, Circle, Smile, Brush } from 'lucide-react';
import LiveCursors from './LiveCursors';

const COLORS = [
  '#A5B4FC', // Neon lavender
  '#818CF8', // Indigo
  '#34D399', // Emerald
  '#FBBF24', // Amber
  '#F472B6', // Pink
  '#38BDF8', // Sky
  '#FFFFFF', // Clean White
  '#F87171'  // Rose
];

export default function Whiteboard({ roomId, drawingHistory, onStrokeDraw, cursors, socket }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#818CF8');
  const [size, setSize] = useState(4);
  const [tool, setTool] = useState('pencil'); // 'pencil' | 'eraser'
  const prevCoordsRef = useRef({ x: 0, y: 0 });

  // Canvas Setup and Responsive Resolution Padding
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const handleResize = () => {
      const rect = containerRef.current.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;

      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Redraw drawing path history
      redrawHistory();
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [drawingHistory]);

  // Redraw all drawing stroke histories from the backend database state
  const redrawHistory = () => {
    const canvas = canvasRef.current;
    if (!canvas || !drawingHistory || drawingHistory.length === 0) return;
    const ctx = canvas.getContext('2d');

    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    // Clear Canvas
    ctx.clearRect(0, 0, w, h);

    drawingHistory.forEach((stroke) => {
      const { x0Percent, y0Percent, x1Percent, y1Percent, strokeColor, strokeSize, strokeTool } = stroke;
      
      ctx.beginPath();
      ctx.moveTo(x0Percent * w, y0Percent * h);
      ctx.lineTo(x1Percent * w, y1Percent * h);
      
      ctx.strokeStyle = strokeTool === 'eraser' ? '#0f172a' : strokeColor; // Eraser acts as background wipe
      ctx.lineWidth = strokeSize;
      ctx.stroke();
      ctx.closePath();
    });
  };

  // Redraw whenever the drawing history updates
  useEffect(() => {
    redrawHistory();
  }, [drawingHistory]);

  // Local drawing actions
  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    
    // Parse touch or mouse coordinates
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    prevCoordsRef.current = { x, y };
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();

    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    const w = rect.width;
    const h = rect.height;

    const strokeData = {
      x0Percent: prevCoordsRef.current.x / w,
      y0Percent: prevCoordsRef.current.y / h,
      x1Percent: x / w,
      y1Percent: y / h,
      strokeColor: color,
      strokeSize: size,
      strokeTool: tool
    };

    // Draw Locally immediately
    ctx.beginPath();
    ctx.moveTo(prevCoordsRef.current.x, prevCoordsRef.current.y);
    ctx.lineTo(x, y);
    ctx.strokeStyle = tool === 'eraser' ? '#0f172a' : color;
    ctx.lineWidth = size;
    ctx.stroke();
    ctx.closePath();

    prevCoordsRef.current = { x, y };

    // Emit drawing stroke data
    if (socket) {
      socket.emit('draw-stroke', { roomId, stroke: strokeData });
    }

    // Append to local memory list to avoid jittering
    onStrokeDraw(strokeData);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  // Share Cursor Pointer Positions
  const handleMouseMove = (e) => {
    if (!socket || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();

    const xPercent = (e.clientX - rect.left) / rect.width;
    const yPercent = (e.clientY - rect.top) / rect.height;

    socket.emit('cursor-move', {
      roomId,
      cursor: {
        xPercent: Math.max(0, Math.min(1, xPercent)),
        yPercent: Math.max(0, Math.min(1, yPercent)),
        area: 'whiteboard'
      }
    });
  };

  const clearCanvas = () => {
    if (window.confirm('Wipe drawing canvas clean for all collaborators?')) {
      if (socket) {
        socket.emit('canvas-clear', { roomId });
      }
    }
  };

  return (
    <div className="flex flex-col h-full rounded-2xl border border-slate-200/50 dark:border-slate-800 bg-white dark:bg-dark-900/40 backdrop-blur-sm shadow-xl overflow-hidden group">
      
      {/* Tool panel header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-50 dark:bg-dark-950/40 border-b border-slate-200/50 dark:border-slate-800/50 transition-colors">
        
        {/* Header Icon */}
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-pink-600/10 flex items-center justify-center">
            <Palette className="h-4.5 w-4.5 text-pink-500" />
          </div>
          <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Shared Whiteboard
          </span>
        </div>

        {/* Brush configuration items */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Tool switchers */}
          <div className="flex items-center bg-slate-200/60 dark:bg-slate-800/60 rounded-lg p-0.5 border border-slate-200/10">
            <button
              onClick={() => setTool('pencil')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold active:scale-95 transition-all ${
                tool === 'pencil'
                  ? 'bg-white dark:bg-dark-900 text-indigo-600 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-indigo-500 dark:text-slate-400 dark:hover:text-indigo-400'
              }`}
            >
              <Brush className="h-3.5 w-3.5" />
              Draw
            </button>
            <button
              onClick={() => setTool('eraser')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold active:scale-95 transition-all ${
                tool === 'eraser'
                  ? 'bg-white dark:bg-dark-900 text-indigo-600 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-rose-500 dark:text-slate-400 dark:hover:text-rose-400'
              }`}
            >
              <Eraser className="h-3.5 w-3.5" />
              Eraser
            </button>
          </div>

          {/* Color Palettes */}
          {tool === 'pencil' && (
            <div className="flex items-center gap-1 bg-slate-200/40 dark:bg-slate-800/30 px-2 py-1 rounded-lg border border-slate-200/10">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`h-4.5 w-4.5 rounded-full border border-slate-900/15 dark:border-white/10 active:scale-125 transition-transform duration-100 ${
                    color === c ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-white dark:ring-offset-slate-900 scale-110' : ''
                  }`}
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
            </div>
          )}

          {/* Thickness range slider */}
          <div className="flex items-center gap-2 bg-slate-200/40 dark:bg-slate-800/30 px-2.5 py-1 rounded-lg border border-slate-200/10">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Size</span>
            <input
              type="range"
              min="2"
              max="24"
              value={size}
              onChange={(e) => setSize(parseInt(e.target.value))}
              className="w-16 accent-indigo-500 cursor-pointer h-1 rounded-lg"
            />
            <span className="text-xs font-mono font-bold text-slate-400 min-w-[15px]">
              {size}
            </span>
          </div>

          {/* Clear board action */}
          <button
            onClick={clearCanvas}
            className="p-1.5 rounded-lg border border-rose-500/20 hover:border-rose-500 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white active:scale-95 transition-all duration-200"
            title="Wipe canvas clear"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Drawing Grid Container */}
      <div 
        ref={containerRef} 
        className="relative flex-grow min-h-[300px] h-[450px] bg-[#0f172a] cursor-crosshair overflow-hidden select-none"
      >
        {/* Remote pointer icons */}
        <LiveCursors cursors={cursors} areaId="whiteboard" />

        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={(e) => {
            draw(e);
            handleMouseMove(e);
          }}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="absolute inset-0 block bg-transparent"
        />
      </div>

      {/* Canvas coordinates state footer */}
      <div className="flex items-center gap-2 px-4 py-2 border-t border-slate-200/50 dark:border-slate-800 bg-slate-50/50 dark:bg-dark-950/20 text-[10px] text-slate-500 font-mono select-none">
        <span>GRID: SCALABLE RELATIVE PERCENTAGES</span>
        <span className="text-slate-400">•</span>
        <span>BRUSH: {tool === 'eraser' ? 'ERASER' : color}</span>
      </div>
    </div>
  );
}
