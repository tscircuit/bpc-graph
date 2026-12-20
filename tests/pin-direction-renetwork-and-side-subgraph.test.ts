import { expect, test } from "bun:test"
import { getBoxSideSubgraph } from "lib/box-sides/getBoxSideSubgraph"
import {
  getPinDirection,
  getPinDirectionOrThrow,
} from "lib/graph-utils/getPinDirection"
import { renetworkWithCondition } from "lib/renetwork/renetworkWithCondition"
import type { BpcFixedBox, BpcGraph } from "lib/types"

test("getPinDirection resolves string pinId when given a BpcBox object", () => {
  const box: BpcFixedBox = {
    kind: "fixed",
    boxId: "U1",
    center: { x: 0, y: 0 },
  }
  const g: BpcGraph = {
    boxes: [box],
    pins: [
      {
        boxId: "U1",
        pinId: "pin1",
        networkId: "net1",
        color: "red",
        offset: { x: -1, y: 0 },
      },
      {
        boxId: "U1",
        pinId: "pin2",
        networkId: "net2",
        color: "blue",
        offset: { x: 1, y: 0 },
      },
    ],
  }

  expect(getPinDirectionOrThrow(g, box, "pin1")).toBe("x-")
  expect(getPinDirection(g, box, "pin2")).toBe("x+")
})

test("renetworkWithCondition splits pins on different boxes sharing the same pinId", () => {
  const g: BpcGraph = {
    boxes: [
      { kind: "fixed", boxId: "box1", center: { x: -5, y: 0 } },
      { kind: "fixed", boxId: "box2", center: { x: 0, y: 0 } },
      { kind: "fixed", boxId: "box3", center: { x: 5, y: 0 } },
    ],
    pins: [
      {
        boxId: "box1",
        pinId: "pin1",
        networkId: "network1",
        color: "red",
        offset: { x: 0, y: 0 },
      },
      {
        boxId: "box2",
        pinId: "pin1",
        networkId: "network1",
        color: "red",
        offset: { x: -0.5, y: 0 },
      },
      {
        boxId: "box2",
        pinId: "pin2",
        networkId: "network1",
        color: "red",
        offset: { x: 0.5, y: 0 },
      },
      {
        boxId: "box3",
        pinId: "pin1",
        networkId: "network1",
        color: "red",
        offset: { x: 0, y: 0 },
      },
    ],
  }

  const { renetworkedGraph } = renetworkWithCondition(g, (from, to) => {
    const side1 = from.box.center!.x + from.pin.offset.x < 0 ? "left" : "right"
    const side2 = to.box.center!.x + to.pin.offset.x < 0 ? "left" : "right"
    return side1 === side2
  })

  const netOf = (boxId: string, pinId: string) =>
    renetworkedGraph.pins.find((p) => p.boxId === boxId && p.pinId === pinId)!
      .networkId

  expect(netOf("box1", "pin1")).toBe(netOf("box2", "pin1"))
  expect(netOf("box2", "pin2")).toBe(netOf("box3", "pin1"))
  expect(netOf("box1", "pin1")).not.toBe(netOf("box3", "pin1"))
})

test("getBoxSideSubgraph includes neighbor boxes and pins sharing pinId with root box", () => {
  const bpcGraph: BpcGraph = {
    boxes: [
      { kind: "fixed", boxId: "U1", center: { x: 0, y: 0 } },
      { kind: "fixed", boxId: "R1", center: { x: -4, y: 0 } },
    ],
    pins: [
      {
        boxId: "U1",
        pinId: "pin1",
        networkId: "net_left",
        color: "red",
        offset: { x: -1, y: 0 },
      },
      {
        boxId: "U1",
        pinId: "pin2",
        networkId: "net_right",
        color: "blue",
        offset: { x: 1, y: 0 },
      },
      {
        boxId: "R1",
        pinId: "pin1",
        networkId: "net_left",
        color: "red",
        offset: { x: 0.5, y: 0 },
      },
      {
        boxId: "R1",
        pinId: "pin2",
        networkId: "net_other",
        color: "green",
        offset: { x: -0.5, y: 0 },
      },
    ],
  }

  const leftSubgraph = getBoxSideSubgraph({
    bpcGraph,
    boxId: "U1",
    side: "left",
  })

  expect(leftSubgraph.boxes.map((b) => b.boxId).sort()).toEqual(["R1", "U1"])
  expect(leftSubgraph.pins.map((p) => `${p.boxId}.${p.pinId}`).sort()).toEqual([
    "R1.pin1",
    "R1.pin2",
    "U1.pin1",
  ])
})
