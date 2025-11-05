"use client";

import { useEffect, useState } from "react";
import GridSelector from "@/components/grid-selector";
import RobotExecutor from "@/components/robot-executor";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import axios from "axios";

interface TrajectoryData {
  id: number;
  wallId: number;
  pointsCount: number;
  createdAt: string;
}

export default function Home() {
  const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set());
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<string>("");
  const [pathGenerated, setPathGenerated] = useState(false);
  const [gridDimensions, setGridDimensions] = useState({ height: 5, width: 5 });
  const [wallId, setWallId] = useState<number | null>(null);
  const [trajectoryId, setTrajectoryId] = useState<number | null>(null);
  const [trajectoryData, setTrajectoryData] = useState<TrajectoryData | null>(
    null
  );
  const [gridId, setGridId] = useState<number | null>(null);

  const handleGeneratePath = async () => {
    console.log(
      "Generating path for selected cells:",
      Array.from(selectedCells)
    );
    console.log(process.env.NEXT_PUBLIC_BASEURL);
    setIsGenerating(true);
    try {
      let currentWallId = null;
      if (!currentWallId) {
        try {
          const res = await axios.post(
            `${process.env.NEXT_PUBLIC_BASEURL}/walls/obstacles`,
            {
              wallId: gridId,
              obstacles: Array.from(selectedCells),
            }
          );
          currentWallId = gridId;
          setWallId(currentWallId);
        } catch (error) {
          console.error("Error creating wall with obstacles:", error);
        }
      }

      const cellsArray = Array.from(selectedCells);
      try {
        const trajectory = await axios.post(
          `${process.env.NEXT_PUBLIC_BASEURL}/trajectory`,
          {
            wallId: gridId,
          }
        );
        console.log("Trajectory response:", trajectory);
        alert("Trajectory generated with ID: " + trajectory.data.id);
        const trajectoryDataRes = await trajectory.data.data.trajectory;
        setTrajectoryId(trajectoryDataRes.id);
        setTrajectoryData({
          id: trajectoryDataRes.id,
          wallId: trajectoryDataRes.wallId,
          pointsCount: trajectoryDataRes.length,
          createdAt: trajectoryDataRes.createdAt,
        });
        setResult(`Path generated with ${trajectoryDataRes.length} waypoints`);
        setPathGenerated(true);
      } catch (error) {
        console.error("Error generating trajectory:", error);
      }
    } catch (error) {
      setResult(
        "Error generating path: " +
          (error instanceof Error ? error.message : "Unknown error")
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGridDimensionsChange = (height: number, width: number) => {
    setGridDimensions({ height, width });
  };
  useEffect(() => {
    // Reset state when gridId changes
    console.log("Grid ID changed:", gridId);
  }, [gridId]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-indigo-900 mb-2">
            Grid Path Generator
          </h1>
          <p className="text-indigo-600 text-lg">
            Select cells in the grid and execute robot path
          </p>
        </div>

        <Card className="border-2 border-indigo-200 shadow-lg bg-white mb-8">
          <div className="p-8">
            <GridSelector
              onSelectionChange={setSelectedCells}
              onGridDimensionsChange={handleGridDimensionsChange}
              onGridIdChange={setGridId}
            />
          </div>
        </Card>

        <div className="flex gap-4 justify-center mb-8">
          <Button
            onClick={handleGeneratePath}
            disabled={selectedCells.size === 0 || isGenerating}
            className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white px-8 py-6 rounded-lg font-semibold text-lg shadow-lg"
          >
            {isGenerating
              ? "Generating..."
              : `Generate Path (${selectedCells.size} cells selected)`}
          </Button>
          <Button
            onClick={() => {
              setSelectedCells(new Set());
              setResult("");
              setPathGenerated(false);
              setTrajectoryData(null);
            }}
            variant="outline"
            className="px-8 py-6 border-2 border-indigo-300 text-indigo-700 hover:bg-indigo-50"
          >
            Clear Selection
          </Button>
        </div>

        {result && (
          <Card className="border-2 border-green-200 bg-green-50 p-6 mb-8">
            <p className="text-green-800 mb-2">
              <span className="font-bold">Result: </span>
              {result}
            </p>
            {trajectoryData && (
              <div className="text-sm text-green-700 mt-2 space-y-1">
                <p>
                  Trajectory ID:{" "}
                  <span className="font-mono">{trajectoryData.id}</span>
                </p>
                <p>
                  Wall ID:{" "}
                  <span className="font-mono">{trajectoryData.wallId}</span>
                </p>
                <p>
                  Created:{" "}
                  <span className="font-mono">
                    {new Date(trajectoryData.createdAt).toLocaleString()}
                  </span>
                </p>
              </div>
            )}
          </Card>
        )}

        {pathGenerated && trajectoryId && (
          <RobotExecutor
            selectedCells={selectedCells}
            gridDimensions={gridDimensions}
            trajectoryId={trajectoryId}
          />
        )}
      </div>
    </main>
  );
}
