// 邀请卡直接使用本站已校验过的群码，不请求外部绘图或二维码服务。
export function groupCard(code: HTMLImageElement, title: string, expiry: string) {
  const card = document.createElement('canvas')
  card.width = 1080
  card.height = 1440
  const ctx = card.getContext('2d')
  if (!ctx) return

  ctx.scale(3, 3)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 360, 480)
  const label = (text: string, x: number, y: number, size: number, weight: number, color: string) => {
    ctx.font = `${weight} ${size}px system-ui, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
  }
  const ellipse = (x: number, y: number, rx: number, ry: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  // 用九宫格示意群聊，不展示任何真实成员的照片。
  const palette = ['#427a70', '#d78b4a', '#658abb', '#8777ae', '#12a96b', '#d57462', '#5c91a2', '#c19641', '#608a54']
  palette.forEach((color, i) => {
    const x = 30 + (i % 3) * 20
    const y = 24 + Math.floor(i / 3) * 20
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(x, y, 18, 18, 3)
    ctx.clip()
    ctx.fillStyle = color + '36'
    ctx.fillRect(x, y, 18, 18)
    ellipse(x + 9, y + 7, 3.6, 3.6, color)
    ellipse(x + 9, y + 18.4, 7, 7, color)
    ctx.restore()
  })
  label(title, 102, 48, 21, 650, '#161a19')
  label('OpenCode 中文交流群', 103, 72, 15, 400, '#646e69')

  // 912 像素的源图在三倍画布中原尺寸绘制，保留四周的空白区。
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(code, 28, 94, 304, 304)

  const bubble = (x: number, y: number, radius: number, side: number) => {
    ellipse(x, y, radius + 1.5, radius * 0.83 + 1.5, '#fff')
    ellipse(x, y, radius, radius * 0.83, '#07b966')
    ctx.beginPath()
    ctx.moveTo(x, y + 4)
    ctx.lineTo(x + side * radius * 0.76, y + radius * 0.93)
    ctx.lineTo(x + side * radius * 0.58, y + 3)
    ctx.fill()
    for (const offset of [-0.38, 0.38]) ellipse(x + radius * offset, y - 1.6, 1.1, 1.1, '#fff')
  }
  bubble(80, 414, 10, -1)
  bubble(91, 420, 8, 1)
  label('微信扫一扫，加入群聊', 109, 423, 18, 600, '#202824')
  ctx.textAlign = 'center'
  label(expiry, 180, 454, 14, 400, '#636d68')
  return card.toDataURL('image/png')
}
