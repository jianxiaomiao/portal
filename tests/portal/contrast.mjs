export async function sampleContrast(page, selectors) {
  const samples = await page.evaluate(selectors => selectors.map(selector => {
    const el = document.querySelector(selector)
    const box = el.getBoundingClientRect()
    return {selector, color:getComputedStyle(el).color, x:box.x, y:box.y, width:box.width, height:box.height}
  }), selectors)
  const clean = await page.screenshot({ style: selectors.join(',') + '{color:transparent!important;text-shadow:none!important}' +
    '.ot-explore-cue span{visibility:hidden}' })
  const results = await page.evaluate(async ({samples, png}) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + png
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0)
    const pixels = ctx.getImageData(0, 0, img.width, img.height).data
    function lum(rgb) {
      const [r,g,b] = rgb.map(c => { const v = c/255; return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4 })
      return .2126*r + .7152*g + .0722*b
    }
    return samples.map(sample => {
      const ink = lum(sample.color.match(/[.\d]+/g).map(Number))
      let minimum = Infinity
      for (const fx of [.12,.25,.5,.75,.88]) for (const fy of [.3,.5,.7]) {
        const i = 4*(Math.round(sample.y+fy*sample.height)*img.width+Math.round(sample.x+fx*sample.width))
        const paper = lum(Array.from(pixels.slice(i,i+3)))
        minimum = Math.min(minimum,(Math.max(ink,paper)+.05)/(Math.min(ink,paper)+.05))
      }
      return [sample.selector, Number(minimum.toFixed(2))]
    })
  }, {samples, png:clean.toString('base64')})

  return Object.fromEntries(results)
}
