import { type NextRequest, NextResponse } from "next/server"

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { cells } = body

    if (!cells || !Array.isArray(cells)) {
      return NextResponse.json({ error: "Invalid cells data" }, { status: 400 })
    }

    // Sort cells to create a path (row-major order)
    const sortedCells = cells.sort((a: string, b: string) => {
      const [aRow, aCol] = a.split("-").map(Number)
      const [bRow, bCol] = b.split("-").map(Number)
      return aRow === bRow ? aCol - bCol : aRow - bRow
    })

    // Generate path result
    const path = sortedCells.join(" → ")

    return NextResponse.json({
      success: true,
      path,
      cellCount: cells.length,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json({ error: "Failed to generate path" }, { status: 500 })
  }
}
