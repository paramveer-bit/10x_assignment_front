import { PrismaClient } from "@prisma/client"
import { type NextRequest, NextResponse } from "next/server"

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { execId, seqCurrent, x, y, theta, speed, nozzleState, batteryPct, deviationM } = body

    const telemetry = await prisma.telemetry.create({
      data: {
        execId,
        seqCurrent,
        x,
        y,
        theta,
        speed,
        nozzleState,
        batteryPct,
        deviationM,
        timestampMs: BigInt(Date.now()),
      },
    })

    return NextResponse.json(telemetry)
  } catch (error) {
    console.error("Error storing telemetry:", error)
    return NextResponse.json({ error: "Failed to store telemetry" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const execId = request.nextUrl.searchParams.get("execId")

    const telemetryData = await prisma.telemetry.findMany({
      where: execId ? { execId } : {},
      orderBy: { timestampMs: "asc" },
      take: 1000,
    })

    return NextResponse.json(telemetryData)
  } catch (error) {
    console.error("Error fetching telemetry:", error)
    return NextResponse.json({ error: "Failed to fetch telemetry" }, { status: 500 })
  }
}
