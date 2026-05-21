import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion } from 'motion/react';
import { Pencil, Eraser, Trash2, Undo, Square } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { DrawData } from '../types';
import { cn } from '../lib/utils';

export default function DrawingBoard({ isHost }: { isHost: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#000000');
  const [lineWidth, setLineWidth] = useState(5);
  const [isEraser, setIsEraser] = useState(false);
  
  const { draw, socket, room, clearCanvas } = useGameStore();

  useEffect(() => {
    if (room?.gameState.status === 'DRAWING' && isHost) {
      setIsEraser(false);
      setColor('#000000');
      setLineWidth(5);
    }
  }, [room?.gameState.status, isHost]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Set canvas dimensions based on parent container
    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (parent) {
        // High DPI support
        const rect = parent.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;
        
        const context = canvas.getContext('2d');
        if (context) {
          context.scale(dpr, dpr);
          context.lineCap = 'round';
          context.lineJoin = 'round';
          contextRef.current = context;
        }
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  // Listen for remote drawing events
  useEffect(() => {
    if (!socket) return;

    const handleRemoteDraw = (data: DrawData) => {
      const ctx = contextRef.current;
      const canvas = canvasRef.current;
      if (!ctx || !canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x1 = data.prevX * rect.width;
      const y1 = data.prevY * rect.height;
      const x2 = data.currX * rect.width;
      const y2 = data.currY * rect.height;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = data.isEraser ? '#ffffff' : data.color;
      ctx.lineWidth = data.width;
      ctx.stroke();
      ctx.closePath();
    };

    const handleClear = () => {
      const ctx = contextRef.current;
      const canvas = canvasRef.current;
      if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    const handleSync = (history: DrawData[]) => {
      const ctx = contextRef.current;
      if (!ctx) return;
      history.forEach(data => handleRemoteDraw(data));
    };

    socket.on('draw', handleRemoteDraw);
    socket.on('clear-canvas', handleClear);
    socket.on('canvas-data-sync', handleSync);

    return () => {
      socket.off('draw', handleRemoteDraw);
      socket.off('clear-canvas', handleClear);
      socket.off('canvas-data-sync', handleSync);
    };
  }, [socket]);

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const [prevPos, setPrevPos] = useState<{ x: number; y: number } | null>(null);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isHost || room?.gameState.status !== 'DRAWING') return;
    const { x, y } = getCoordinates(e);
    setIsDrawing(true);
    setPrevPos({ x, y });
  };

  const drawMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !isHost || !prevPos || !contextRef.current || !canvasRef.current) return;
    
    const { x, y } = getCoordinates(e);
    const ctx = contextRef.current;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    ctx.beginPath();
    ctx.moveTo(prevPos.x, prevPos.y);
    ctx.lineTo(x, y);
    ctx.strokeStyle = isEraser ? '#ffffff' : color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.closePath();

    draw({
      prevX: prevPos.x / rect.width,
      prevY: prevPos.y / rect.height,
      currX: x / rect.width,
      currY: y / rect.height,
      color,
      width: lineWidth,
      isEraser
    });

    setPrevPos({ x, y });
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    setPrevPos(null);
  };

  const handleClearCanvas = () => {
    if (!isHost) return;
    const ctx = contextRef.current;
    const canvas = canvasRef.current;
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      clearCanvas();
    }
  };

  const colors = [
    '#000000', '#ff4444', '#ff8800', '#ffcc00', '#00cc00', 
    '#00ffff', '#0088ff', '#8800ff', '#ff00ff', '#888888'
  ];

  const sizes = [2, 5, 10, 15, 20];

  return (
    <div className="flex flex-col h-full gap-4 relative">
      {/* Canvas Area */}
      <div className="flex-1 bg-white rounded-[2rem] canvas-shadow relative overflow-hidden cursor-crosshair">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={drawMove}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={drawMove}
          onTouchEnd={stopDrawing}
          className="absolute inset-0 block touch-none"
        />
        
        {/* Status Overlay */}
        <div className="absolute bottom-6 right-8 flex gap-2 pointer-events-none">
          <span className="px-4 py-2 bg-black/5 rounded-xl text-black/50 text-[10px] font-black uppercase tracking-[0.2em] backdrop-blur-sm">
            {isHost ? 'Broadcasting Canvas' : 'Host Drawing'}
          </span>
        </div>

        {!isHost && (
          <div className="absolute inset-0 pointer-events-none bg-black/0 flex items-center justify-center">
             {room?.gameState.status === 'WORD_SELECTION' && (
                <div className="glass px-8 py-5 rounded-2xl text-center shadow-2xl">
                  <p className="text-white font-black text-xs animate-pulse uppercase tracking-[0.3em]">HOST IS SELECTING SUBJECT...</p>
                </div>
             )}
          </div>
        )}
      </div>

      {/* Tools Section */}
      <div className="h-20 glass rounded-[1.5rem] flex items-center justify-between px-6 shrink-0 overflow-x-auto no-scrollbar">
        {isHost && room?.gameState.status === 'DRAWING' ? (
          <div className="flex items-center justify-between w-full min-w-[600px] gap-4">
            <div className="flex items-center gap-4">
              {/* Color Picker */}
              <div className="flex gap-1.5 p-1 bg-black/40 rounded-xl">
                {colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => { setColor(c); setIsEraser(false); }}
                    className={cn(
                      "w-8 h-8 rounded-lg border-2 transition-all hover:scale-110",
                      color === c && !isEraser ? "border-white scale-105 shadow-lg shadow-white/20" : "border-white/5"
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>

              <div className="h-8 w-[1px] bg-white/10" />

              {/* Sizes */}
              <div className="flex items-center gap-2">
                {sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setLineWidth(s)}
                    className={cn(
                      "flex items-center justify-center w-8 h-8 rounded-lg transition-all hover:bg-white/5",
                      lineWidth === s ? "text-indigo-400 bg-white/5" : "text-slate-500"
                    )}
                  >
                    <div 
                      className="rounded-full bg-current" 
                      style={{ width: `${Math.max(3, s/2)}px`, height: `${Math.max(3, s/2)}px` }} 
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsEraser(false)}
                  className={cn(
                    "p-3 rounded-lg transition-all",
                    !isEraser ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30" : "bg-white/5 text-slate-400 hover:bg-white/10"
                  )}
                  title="Pencil"
                >
                  <Pencil size={18} />
                </button>
                <button
                  onClick={() => setIsEraser(true)}
                  className={cn(
                    "p-3 rounded-lg transition-all",
                    isEraser ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30" : "bg-white/5 text-slate-400 hover:bg-white/10"
                  )}
                  title="Eraser"
                >
                  <Eraser size={18} />
                </button>
                <button
                  onClick={handleClearCanvas}
                  className="px-6 py-3 bg-white/5 hover:bg-red-500/20 hover:text-red-400 text-white rounded-lg font-black text-[10px] tracking-widest transition-all uppercase"
                >
                  Clear
                </button>
            </div>
          </div>
        ) : (
          <div className="w-full flex items-center justify-center">
             <p className="text-slate-600 font-black text-[10px] uppercase tracking-[0.5em] italic">Tools Locked • Transmission Only</p>
          </div>
        )}
      </div>
    </div>
  );
}
