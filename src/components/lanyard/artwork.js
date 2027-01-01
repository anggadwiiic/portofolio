import { CanvasTexture, SRGBColorSpace } from 'three'

function print(width, height, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * 3)
  canvas.height = Math.ceil(height * 3)
  const ctx = canvas.getContext('2d')
  ctx.scale(canvas.width / width, canvas.height / height)
  paint(ctx)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// The DOM supplies the same font metrics and coordinates at each breakpoint.
export function artworkFor({ art, width, height, band }, { pass, year, nameLines, roleLines }) {
  const photo = art.querySelector('img')
  const side = parseFloat(getComputedStyle(photo).width)
  const top = photo.offsetTop + 1
  const label = art.querySelector('.pass-label')
  const name = art.querySelector('.pass-name')
  const role = art.querySelector('.pass-role')
  const orange = getComputedStyle(label, '::after')
  const dot = parseFloat(orange.width) / 2
  const left = 1 + parseFloat(getComputedStyle(label).paddingLeft)

  function text(ctx, node, lines, y) {
    const style = getComputedStyle(node)
    const line = parseFloat(style.lineHeight)
    ctx.fillStyle = style.color
    ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
    ctx.letterSpacing = style.letterSpacing
    const metrics = ctx.measureText('Hg')
    const baseline = (line + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2
    lines.forEach((value, i) => ctx.fillText(value, left, y + baseline + line * i))
  }

  function portrait(ctx) {
    ctx.beginPath()
    ctx.roundRect(1, 1, side - 2, side - 2, side * .064)
    ctx.clip()
    ctx.drawImage(photo, 1, 1, side - 2, side - 2)
  }

  const front = print(width, height, ctx => {
    const y = 1 + parseFloat(getComputedStyle(label).paddingTop)
    text(ctx, label, [pass.label.toUpperCase() + ' / ' + year], y)
    text(ctx, name, nameLines, name.offsetTop + 1)
    text(ctx, role, roleLines.map(line => line.toUpperCase()), role.offsetTop + 1)
    ctx.beginPath()
    ctx.arc(width - left - dot, y + parseFloat(getComputedStyle(label).lineHeight) / 2, dot, 0, Math.PI * 2)
    ctx.fillStyle = orange.backgroundColor
    ctx.shadowColor = '#ff6a3d66'
    ctx.shadowBlur = 24
    ctx.fill()
    ctx.strokeStyle = '#ff6a3d20'
    ctx.lineWidth = 7
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.translate((width - side) / 2, top)
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(255,255,255,.14)'
    ctx.beginPath()
    ctx.roundRect(.5, .5, side - 1, side - 1, side * .064)
    ctx.stroke()
    ctx.filter = 'grayscale(1) contrast(1.03)'
    portrait(ctx)
  })
  const color = print(side, side, portrait)
  const back = print(width, height, ctx => {
    ctx.fillStyle = getComputedStyle(role).color
    ctx.font = '600 ' + width * .34 + 'px ' + getComputedStyle(name).fontFamily
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(pass.monogram, width / 2, height / 2)
  })
  const strap = print(4, band, ctx => {
    ctx.fillStyle = 'rgba(184,255,87,.34)'
    ctx.fillRect(0, 0, 4, band)
    ctx.fillStyle = '#d9ffa7cc'
    ctx.fillRect(0, 0, 4, 1)
    ctx.fillStyle = '#6fac32ef'
    ctx.fillRect(0, band - 1, 4, 1)
  })
  return { front, color, back, strap, side, photoY: height / 2 - top - side / 2 }
}
