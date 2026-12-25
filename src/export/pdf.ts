import {
  appendBezierCurve,
  closePath,
  fill,
  lineTo,
  LineCapStyle,
  moveTo,
  PDFDocument,
  popGraphicsState,
  pushGraphicsState,
  concatTransformationMatrix,
  rgb,
  setFillingColor,
  setLineCap,
  setLineWidth,
  setStrokingColor,
  stroke,
  type PDFOperator,
} from 'pdf-lib'
import { circle, type Command, type Scene } from '../poster/shapes'

const PT = 72 / 25.4

const color = (hex: string) =>
  rgb(
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  )

const operators = (commands: Command[]): PDFOperator[] =>
  commands.map((c) => {
    if (c[0] === 'M') return moveTo(c[1], c[2])
    if (c[0] === 'L') return lineTo(c[1], c[2])
    if (c[0] === 'C') return appendBezierCurve(c[1], c[2], c[3], c[4], c[5], c[6])
    return closePath()
  })

export async function toPdf(scene: Scene, title: string) {
  const { bleed: b, width, height } = scene
  const doc = await PDFDocument.create()
  doc.setTitle(title)
  doc.setCreator('O Anın Göğü')
  const page = doc.addPage([(width + 2 * b) * PT, (height + 2 * b) * PT])
  page.setTrimBox(b * PT, b * PT, width * PT, height * PT)
  page.setBleedBox(0, 0, (width + 2 * b) * PT, (height + 2 * b) * PT)
  page.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(PT, 0, 0, -PT, b * PT, (height + b) * PT),
    setLineCap(LineCapStyle.Round),
  )
  for (const shape of scene.shapes) {
    if (shape.kind === 'dots') {
      page.pushOperators(setFillingColor(color(shape.fill)))
      for (const [x, y, r] of shape.dots) page.pushOperators(...operators(circle(x, y, r)), fill())
      continue
    }
    if (!shape.commands.length) continue
    if (shape.fill) {
      page.pushOperators(setFillingColor(color(shape.fill)), ...operators(shape.commands), fill())
    }
    if (shape.stroke) {
      page.pushOperators(
        setStrokingColor(color(shape.stroke)),
        setLineWidth(shape.width ?? 0.2),
        ...operators(shape.commands),
        stroke(),
      )
    }
  }
  page.pushOperators(popGraphicsState())
  return doc.save()
}
