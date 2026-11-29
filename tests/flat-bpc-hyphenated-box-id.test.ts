import { expect, test } from "bun:test"
import { convertFromFlatBpcGraph } from "../lib/flat-bpc/convertFromFlatBpcGraph"
import { convertToFlatBpcGraph } from "../lib/flat-bpc/convertToFlatBpcGraph"
import type { MixedBpcGraph } from "../lib/types"

test("roundtrips fixed and floating boxes whose boxId or pinId contains hyphens", () => {
  const original: MixedBpcGraph = {
    boxes: [
      { kind: "fixed", boxId: "mcu-u1", center: { x: 10, y: -4 } },
      { kind: "floating", boxId: "usb-c-port" },
    ],
    pins: [
      {
        boxId: "mcu-u1",
        pinId: "vdd-io",
        networkId: "vcc",
        color: "red",
        offset: { x: 2.5, y: 1.25 },
      },
      {
        boxId: "usb-c-port",
        pinId: "vbus-1",
        networkId: "vcc",
        color: "red",
        offset: { x: 0, y: 0 },
      },
    ],
  }

  const flat = convertToFlatBpcGraph(original)
  const restored = convertFromFlatBpcGraph(flat)

  expect(restored.boxes).toEqual(original.boxes)
  expect(restored.pins).toHaveLength(2)
  expect(restored.pins[0]).toMatchObject({
    boxId: "mcu-u1",
    pinId: "vdd-io",
    offset: { x: 2.5, y: 1.25 },
  })
  expect(restored.pins[1]).toMatchObject({
    boxId: "usb-c-port",
    pinId: "vbus-1",
  })
  expect(restored.pins[0]?.networkId).toBe(restored.pins[1]?.networkId)
})
