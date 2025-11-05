"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Play, Square } from "lucide-react";
import axios from "axios";

interface TelemetryData {
  id: number;
  execId: string;
  seqCurrent: number | null;
  x: number | null;
  y: number | null;
  theta: number | null;
  speed: number | null;
  nozzleState: number | null;
  batteryPct: number | null;
  deviationM: number | null;
  timestampMs: bigint;
}

interface ExecutionData {
  id: number;
  execId: string;
  status: string;
  startedAt: string | null;
  trajectoryId: number;
}

interface RobotExecutorProps {
  selectedCells: Set<string>;
  gridDimensions: { height: number; width: number };
  trajectoryId: number;
}

export default function RobotExecutor({
  selectedCells,
  gridDimensions,
  trajectoryId,
}: RobotExecutorProps) {
  const [isExecuting, setIsExecuting] = useState(false);
  const [execution, setExecution] = useState<ExecutionData | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryData[]>([]);
  const [statusMessage, setStatusMessage] = useState("");
  const wsRef = useRef<WebSocket | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const cellSize = 40;

  const handleExecute = async () => {
    setIsExecuting(true);
    setStatusMessage("Starting execution...");
    setTelemetryHistory([]);

    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_BASEURL}/execute/${trajectoryId}`
      );
      console.log("Execution start response:", res);

      if (!res.status) throw new Error("Failed to start execution");

      const executionData = res.data.data;
      setExecution(executionData);
      setStatusMessage("Execution started. Waiting for telemetry data...");

      simulateTelemetryStream(executionData.execId);
    } catch (error) {
      setStatusMessage(
        "Error: " + (error instanceof Error ? error.message : "Unknown error")
      );
      setIsExecuting(false);
    }
  };

  const simulateTelemetryStream = (execId: string) => {
    let seq = 0;
    const selectedCellsArray = Array.from(selectedCells);

    const interval = setInterval(async () => {
      if (seq > selectedCellsArray.length) {
        clearInterval(interval);
        setIsExecuting(false);
        setStatusMessage("Execution complete!");
        return;
      }

      const cellId =
        selectedCellsArray[Math.min(seq, selectedCellsArray.length - 1)];
      const [row, col] = cellId.split("-").map(Number);

      const telemetryPayload = {
        execId,
        seqCurrent: seq,
        x: col + 0.5,
        y: row + 0.5,
        theta: Math.random() * 360,
        speed: 0.3 + Math.random() * 0.1,
        nozzleState: selectedCells.has(cellId) ? 0 : 1,
        batteryPct: 100 - (seq / selectedCellsArray.length) * 15,
        deviationM: Math.random() * 0.1,
      };

      try {
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_BASEURL}/telemetry/${execId}`,
          telemetryPayload
        );
        const telemetryData: TelemetryData = res.data.data.telemetry[0];

        console.log("================");
        console.log(res);

        console.log(telemetryData);
        console.log("================");
        setTelemetry(telemetryData);
        setTelemetryHistory((prev) => [...prev, telemetryData]);
        setStatusMessage(
          `Received telemetry seq ${
            telemetryData.seqCurrent ? telemetryData.seqCurrent : "N/A"
          }`
        );
        // seq++;
      } catch (e) {
        console.error("Failed to store telemetry:", e);
      }
    }, 1000);

    pollIntervalRef.current = interval;
  };

  const handleStop = () => {
    setIsExecuting(false);
    setStatusMessage("Execution stopped by user");
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
    if (wsRef.current) {
      wsRef.current.close();
    }
  };

  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  useEffect(() => {
    console.log(telemetry);
    console.log(telemetryHistory);
  }, [telemetry, telemetryHistory]);
  const robotX = telemetry && telemetry.x ? telemetry.x * cellSize : 0;
  const robotY = telemetry && telemetry.y ? telemetry.y * cellSize : 0;
  const nozzleState = telemetry?.nozzleState || 0;
  const battery = telemetry?.batteryPct || 0;

  return (
    <div className="space-y-6">
      <Card className="border-2 border-orange-200 shadow-lg bg-orange-50 p-6">
        <h2 className="text-2xl font-bold text-orange-900 mb-4">
          Robot Execution
        </h2>

        {execution && (
          <div className="bg-white border border-gray-200 rounded p-4 mb-4 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-gray-600">Execution ID:</span>
                <p className="font-mono font-bold text-orange-700">
                  {execution.execId}
                </p>
              </div>
              <div>
                <span className="text-gray-600">Status:</span>
                <p className="font-bold text-orange-700">{execution.status}</p>
              </div>
              <div>
                <span className="text-gray-600">Started:</span>
                <p className="font-mono text-sm">
                  {execution.startedAt
                    ? new Date(execution.startedAt).toLocaleString()
                    : "N/A"}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border-2 border-orange-300 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-orange-800 mb-4">
              Live Grid View
            </h3>
            <div
              className="relative bg-gray-100 border-2 border-gray-300 rounded"
              style={{
                width: gridDimensions.width * cellSize,
                height: gridDimensions.height * cellSize,
                overflow: "hidden",
              }}
            >
              {/* Grid cells background */}
              {Array.from({ length: gridDimensions.height }).map((_, row) =>
                Array.from({ length: gridDimensions.width }).map((_, col) => {
                  const cellId = `${row}-${col}`;
                  const isSelected = selectedCells.has(cellId);

                  return (
                    <div
                      key={cellId}
                      className={`absolute border border-gray-300 transition-colors ${
                        isSelected ? "bg-red-200" : "bg-gray-50"
                      }`}
                      style={{
                        left: col * cellSize,
                        top: row * cellSize,
                        width: cellSize,
                        height: cellSize,
                      }}
                    />
                  );
                })
              )}

              {/* Robot visualization */}
              {telemetry && (
                <div
                  className={`absolute rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                    nozzleState === 1
                      ? "bg-blue-500 border-blue-700"
                      : "bg-blue-300 border-blue-500"
                  }`}
                  style={{
                    left: robotX - 12,
                    top: robotY - 12,
                    width: "24px",
                    height: "24px",
                    transform: `rotate(${telemetry.theta || 0}deg)`,
                  }}
                >
                  <div className="text-white font-bold text-xs">🤖</div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex gap-2">
              <Button
                onClick={handleExecute}
                disabled={isExecuting}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-semibold"
              >
                <Play className="w-4 h-4 mr-2" />
                {isExecuting ? "Executing..." : "Execute"}
              </Button>
              <Button
                onClick={handleStop}
                disabled={!isExecuting}
                variant="destructive"
                className="flex-1"
              >
                <Square className="w-4 h-4 mr-2" />
                Stop
              </Button>
            </div>

            {statusMessage && (
              <div className="bg-blue-50 border-2 border-blue-200 rounded p-3">
                <p className="text-sm text-blue-800 font-semibold">
                  {statusMessage}
                </p>
              </div>
            )}

            {telemetry && (
              <Card className="border border-gray-200 p-4 bg-white">
                <h4 className="font-semibold text-gray-900 mb-3">
                  Current Telemetry
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Seq:</span>
                    <span className="font-mono font-bold">
                      {telemetry.seqCurrent}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Position:</span>
                    <span className="font-mono font-bold">
                      ({telemetry.x?.toFixed(1)}, {telemetry.y?.toFixed(1)})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Angle:</span>
                    <span className="font-mono font-bold">
                      {telemetry.theta?.toFixed(1)}°
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Speed:</span>
                    <span className="font-mono font-bold">
                      {telemetry.speed?.toFixed(2)} m/s
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Nozzle:</span>
                    <span
                      className={`font-bold ${
                        nozzleState === 1 ? "text-blue-600" : "text-red-600"
                      }`}
                    >
                      {nozzleState === 1 ? "ON" : "OFF"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Battery:</span>
                    <span className="font-mono font-bold">
                      {battery?.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Deviation:</span>
                    <span className="font-mono font-bold">
                      {telemetry.deviationM?.toFixed(3)} m
                    </span>
                  </div>
                </div>
              </Card>
            )}

            {telemetryHistory.length > 0 && (
              <Card className="border border-gray-200 p-4 bg-white max-h-64 overflow-y-auto">
                <h4 className="font-semibold text-gray-900 mb-3">
                  Telemetry History ({telemetryHistory.length})
                </h4>
                <div className="space-y-2 text-xs">
                  {telemetryHistory.map((t, idx) => (
                    <div key={idx} className="border-b border-gray-200 pb-2">
                      <span className="text-gray-600">
                        Seq {t.seqCurrent}: ({t.x?.toFixed(1)},{" "}
                        {t.y?.toFixed(1)}) | Nozzle:{" "}
                        {t.nozzleState === 1 ? "ON" : "OFF"} | Battery:{" "}
                        {t.batteryPct?.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
