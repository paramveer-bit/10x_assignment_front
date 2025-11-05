import { PrismaClient } from "@prisma/client"
import { type NextRequest, NextResponse } from "next/server"

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { wallId, cells, name } = body

    const sortedCells = cells.sort((a: string, b: string) => {
      const [aRow, aCol] = a.split("-").map(Number)
      const [bRow, bCol] = b.split("-").map(Number)
      return aRow === bRow ? aCol - bCol : aRow - bRow
    })

    const trajectory = await prisma.trajectory.create({
      data: {
        wallId,
        name: name || "Generated Path",
        pointsCount: sortedCells.length,
        length: sortedCells.length,
        createdBy: "user",
        points: {
          createMany: {
            data: sortedCells.map((cellId: string, idx: number) => {
              const [row, col] = cellId.split("-").map(Number)
              return {
                seq: idx,
                x: col,
                y: row,
                yaw: 0,
                speed: 0.4,
                nozzleOn: true,
                dwellMs: 0,
              }
            }),
          },
        },
      },
      include: {
        points: true,
      },
    })

    return NextResponse.json(trajectory)
  } catch (error) {
    console.error("Error creating trajectory:", error)
    return NextResponse.json({ error: "Failed to create trajectory" }, { status: 500 })
  }
}
