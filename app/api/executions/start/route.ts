import { PrismaClient } from "@prisma/client"
import { type NextRequest, NextResponse } from "next/server"

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { trajectoryId } = body

    const execution = await prisma.execution.create({
      data: {
        execId: `exec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        trajectoryId,
        status: "RUNNING",
        startedAt: new Date(),
      },
      include: {
        trajectory: {
          include: {
            points: true,
          },
        },
      },
    })

    return NextResponse.json(execution)
  } catch (error) {
    console.error("Error starting execution:", error)
    return NextResponse.json({ error: "Failed to start execution" }, { status: 500 })
  }
}
