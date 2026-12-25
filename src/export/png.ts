import type { Scene } from '../poster/shapes'
import { pathData } from './svg'

export function pixelSize(scene: Scene, dpi = 300) {
  const k = dpi / 25.4
  return [
    Math.round((scene.width + 2 * scene.bleed) * k),
    Math.round((scene.height + 2 * scene.bleed) * k),
  ]
}

function withDensity(png: Uint8Array, dpi: number) {
  const chunk = new Uint8Array(21)
  const view = new DataView(chunk.buffer)
  const perMeter = Math.round(dpi / 0.0254)
  view.setUint32(0, 9)
  chunk.set([112, 72, 89, 115], 4)
  view.setUint32(8, perMeter)
  view.setUint32(12, perMeter)
  chunk[16] = 1
  let crc = -1
  for (const byte of chunk.subarray(4, 17)) {
    crc ^= byte
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  view.setUint32(17, ~crc >>> 0)
  return new Blob([png.slice(0, 33), chunk, png.slice(33)], { type: 'image/png' })
}

export async function toPng(scene: Scene, dpi = 300) {
  const [width, height] = pixelSize(scene, dpi)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('canvas')
  const k = dpi / 25.4
  context.setTransform(k, 0, 0, k, scene.bleed * k, scene.bleed * k)
  context.lineCap = 'round'
  for (const shape of scene.shapes) {
    if (shape.kind === 'dots') {
      context.fillStyle = shape.fill
      context.beginPath()
      for (const [x, y, r] of shape.dots) {
        context.moveTo(x + r, y)
        context.arc(x, y, r, 0, Math.PI * 2)
      }
      context.fill()
      continue
    }
    const path = new Path2D(pathData(shape.commands))
    if (shape.fill) {
      context.fillStyle = shape.fill
      context.fill(path)
    }
    if (shape.stroke) {
      context.strokeStyle = shape.stroke
      context.lineWidth = shape.width ?? 0.2
      context.stroke(path)
    }
  }
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
  canvas.width = 0
  if (!blob) throw new Error('canvas')
  return withDensity(new Uint8Array(await blob.arrayBuffer()), dpi)
}
