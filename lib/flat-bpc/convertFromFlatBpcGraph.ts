import type { FlatBpcGraph, MixedBpcGraph } from "lib/types"

export const convertFromFlatBpcGraph = (flat: FlatBpcGraph): MixedBpcGraph => {
  const boxes: MixedBpcGraph["boxes"] = []
  const pins: MixedBpcGraph["pins"] = []

  const boxNodesById: Record<string, { x?: number; y?: number }> = {}
  const sortedBoxIds: string[] = []
  for (const n of flat.nodes) {
    if (n.color !== "box") continue
    boxNodesById[n.id] = { x: n.x, y: n.y }
    sortedBoxIds.push(n.id)
    if (n.x !== undefined && n.y !== undefined) {
      boxes.push({
        kind: "fixed",
        boxId: n.id,
        center: { x: n.x, y: n.y },
      })
    } else {
      boxes.push({
        kind: "floating",
        boxId: n.id,
        center: undefined,
      })
    }
  }
  sortedBoxIds.sort((a, b) => b.length - a.length)

  const pinNodes = flat.nodes.filter((n) => n.color !== "box")
  const adjacency: Record<string, Set<string>> = {}
  for (const n of pinNodes) {
    adjacency[n.id] = new Set()
  }
  for (const [a, b] of flat.undirectedEdges) {
    if (adjacency[a] && adjacency[b]) {
      adjacency[a]?.add(b)
      adjacency[b]?.add(a)
    }
  }

  const networkIdByPin: Record<string, string> = {}
  let netCounter = 0
  for (const n of pinNodes) {
    if (networkIdByPin[n.id]) continue
    const netId = `net${netCounter++}`
    const stack = [n.id]
    while (stack.length > 0) {
      const current = stack.pop()
      if (!current || networkIdByPin[current]) continue
      networkIdByPin[current] = netId
      for (const nb of adjacency[current] ?? []) {
        stack.push(nb)
      }
    }
  }

  for (const n of pinNodes) {
    let boxId = n.boxId
    let pinId = n.pinId
    if (!boxId || !pinId) {
      const matchedBoxId = sortedBoxIds.find((candidate) =>
        n.id.startsWith(`${candidate}-`),
      )
      if (matchedBoxId) {
        boxId = matchedBoxId
        pinId = n.id.slice(matchedBoxId.length + 1)
      } else {
        const dashIdx = n.id.indexOf("-")
        if (dashIdx === -1) {
          throw new Error(`Invalid pin node id "${n.id}" – no dash separator`)
        }
        boxId = n.id.slice(0, dashIdx)
        pinId = n.id.slice(dashIdx + 1)
      }
    }

    const bCenter = boxNodesById[boxId]
    const offset =
      n.x !== undefined &&
      n.y !== undefined &&
      bCenter?.x !== undefined &&
      bCenter?.y !== undefined
        ? { x: n.x - bCenter.x, y: n.y - bCenter.y }
        : { x: 0, y: 0 }

    pins.push({
      boxId,
      pinId,
      color: n.color,
      networkId: networkIdByPin[n.id] ?? "net0",
      offset,
    })
  }

  return { boxes, pins }
}
