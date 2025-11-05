import { PrismaClient } from "@prisma/client"
import { type NextRequest, NextResponse } from "next/server"

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { width, height, name, obstacles } = body

    const wall = await prisma.wall.create({
      data: {
        name: name || `Grid ${width}x${height}`,
        width,
        height,
        obstacles: obstacles || [],
      },
    })

    return NextResponse.json(wall)
  } catch (error) {
    console.error("Error creating wall:", error)
    return NextResponse.json({ error: "Failed to create wall" }, { status: 500 })
  }
}
