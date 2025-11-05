"use client";

import type React from "react";
import axios from "axios";
import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut } from "lucide-react";
interface GridSelectorProps {
  onSelectionChange: (cells: Set<string>) => void;
  onGridDimensionsChange?: (height: number, width: number) => void;
  onGridIdChange?: (gridId: number) => void;
}

export default function GridSelector({
  onSelectionChange,
  onGridDimensionsChange,
  onGridIdChange,
}: GridSelectorProps) {
  const [height, setHeight] = useState(5);
  const [width, setWidth] = useState(5);
  const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [gridCreated, setGridCreated] = useState(false);
  const [zoom, setZoom] = useState(1);
  const gridRef = useRef<HTMLDivElement>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  const handleCreateGrid = async () => {
    if (height > 0 && width > 0 && height <= 50 && width <= 50) {
      try {
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_BASEURL}/walls`,
          {
            name: `Grid ${width}x${height}`,
            height,
            width,
          }
        );
        console.log(res.data.data.id);
        onGridIdChange?.(res.data.data.id);

        const gridId = res.data.id;
        console.log("Grid created with ID:", gridId);
        setSelectedCells(new Set());
        setGridCreated(true);
        setZoom(1);
        onSelectionChange(new Set());
        onGridDimensionsChange?.(height, width);
      } catch (error) {
        console.error("Error creating grid:", error);
      }
    }
  };

  const toggleCell = (row: number, col: number) => {
    const cellId = `${row}-${col}`;
    const newSelected = new Set(selectedCells);

    if (newSelected.has(cellId)) {
      newSelected.delete(cellId);
    } else {
      newSelected.add(cellId);
    }

    setSelectedCells(newSelected);
    onSelectionChange(newSelected);
  };

  const handleMouseDown = (e: React.MouseEvent, row: number, col: number) => {
    setIsDragging(true);
    toggleCell(row, col);
  };

  const handleMouseEnter = (row: number, col: number) => {
    if (isDragging) {
      const cellId = `${row}-${col}`;
      const newSelected = new Set(selectedCells);
      newSelected.add(cellId);
      setSelectedCells(newSelected);
      onSelectionChange(newSelected);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 0.2, 3));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 0.2, 0.5));
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      setZoom((prev) => {
        const newZoom = prev - e.deltaY * 0.001;
        return Math.max(0.5, Math.min(newZoom, 3));
      });
    }
  };

  useEffect(() => {
    document.addEventListener("mouseup", handleMouseUp);
    return () => document.removeEventListener("mouseup", handleMouseUp);
  }, []);

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-6 rounded-lg border border-indigo-200">
        <h2 className="text-xl font-bold text-indigo-900 mb-4">
          Grid Configuration
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-sm font-semibold text-indigo-700 mb-2">
              Height
            </label>
            <Input
              type="number"
              value={height}
              onChange={(e) =>
                setHeight(Math.max(1, Number.parseInt(e.target.value) || 1))
              }
              min="1"
              max="50"
              className="border-2 border-indigo-300 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-indigo-700 mb-2">
              Width
            </label>
            <Input
              type="number"
              value={width}
              onChange={(e) =>
                setWidth(Math.max(1, Number.parseInt(e.target.value) || 1))
              }
              min="1"
              max="50"
              className="border-2 border-indigo-300 focus:border-indigo-500"
            />
          </div>
          <Button
            onClick={handleCreateGrid}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2"
          >
            Create Grid
          </Button>
        </div>
      </div>

      {/* Grid Section */}
      {gridCreated && (
        <div className="bg-white p-6 rounded-lg border-2 border-indigo-300">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-indigo-900">
              Select Cells ({selectedCells.size} selected)
            </h2>
            <div className="flex gap-2 items-center">
              <Button
                onClick={handleZoomOut}
                variant="outline"
                size="sm"
                className="border-indigo-300 hover:bg-indigo-50 bg-transparent"
              >
                <ZoomOut className="w-4 h-4" />
              </Button>
              <span className="text-sm font-semibold text-indigo-700 min-w-12 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                onClick={handleZoomIn}
                variant="outline"
                size="sm"
                className="border-indigo-300 hover:bg-indigo-50 bg-transparent"
              >
                <ZoomIn className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <p className="text-xs text-gray-500 mb-2">
            💡 Tip: Use Ctrl+Scroll to zoom
          </p>
          <div
            ref={gridContainerRef}
            className="overflow-auto border border-gray-200 rounded-lg p-4 bg-gray-50"
            style={{ maxWidth: "100%", maxHeight: "60vh" }}
            onWheel={handleWheel}
          >
            <div
              className="inline-block border-2 border-indigo-400 p-2 bg-indigo-50 transition-transform origin-top-left"
              style={{
                transform: `scale(${zoom})`,
              }}
            >
              <div
                ref={gridRef}
                className="grid gap-1"
                style={{
                  gridTemplateColumns: `repeat(${width}, 1fr)`,
                }}
              >
                {Array.from({ length: height }).map((_, row) =>
                  Array.from({ length: width }).map((_, col) => {
                    const cellId = `${row}-${col}`;
                    const isSelected = selectedCells.has(cellId);
                    const maxCellSize = Math.max(
                      24,
                      40 - (Math.max(height, width) - 5) * 0.3
                    );

                    return (
                      <div
                        key={cellId}
                        onMouseDown={(e) => handleMouseDown(e, row, col)}
                        onMouseEnter={() => handleMouseEnter(row, col)}
                        className={`border border-indigo-300 cursor-pointer transition-all duration-150 rounded ${
                          isSelected
                            ? "bg-gradient-to-br from-indigo-500 to-blue-600 border-indigo-700 shadow-md"
                            : "bg-white hover:bg-indigo-100"
                        }`}
                        style={{
                          width: `${maxCellSize}px`,
                          height: `${maxCellSize}px`,
                          minWidth: `${maxCellSize}px`,
                          minHeight: `${maxCellSize}px`,
                        }}
                        title={`Cell ${row + 1}, ${col + 1}`}
                      />
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
