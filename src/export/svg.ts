import type { Command, Scene } from '../poster/shapes'

const n = (value: number) => Number(value.toFixed(3)).toString()

export const pathData = (commands: Command[]) =>
  commands.map(([type, ...values]) => type + (values as number[]).map(n).join(' ')).join('')

export function toSvg(scene: Scene, showBleed = false) {
  const b = showBleed ? scene.bleed : 0
  const parts = scene.shapes.map((shape) => {
    if (shape.kind === 'dots') {
      const d = shape.dots
        .map(([x, y, r]) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`)
        .join('')
      return `<path d="${d}" fill="${shape.fill}"/>`
    }
    const stroke = shape.stroke
      ? ` stroke="${shape.stroke}" stroke-width="${n(shape.width ?? 0.2)}" stroke-linecap="round"`
      : ''
    return `<path d="${pathData(shape.commands)}" fill="${shape.fill ?? 'none'}"${stroke}/>`
  })
  const w = scene.width + 2 * b
  const h = scene.height + 2 * b
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-b} ${-b} ${n(w)} ${n(h)}">${parts.join('')}</svg>`
}
