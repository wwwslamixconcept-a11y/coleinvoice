// Local processing for dark ink on light, plain paper. Preserve existing transparency.
export async function cleanSignature(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const scale = Math.min(1, 800 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const ctx = canvas.getContext('2d', {willReadFrequently:true})
    if (!ctx) throw new Error('Signature processing is unavailable.')
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const d = pixels.data
    let x0=canvas.width,y0=canvas.height,x1=-1,y1=-1
    for(let i=0;i<d.length;i+=4) {
      const light = Math.min(d[i],d[i+1],d[i+2]); const spread=Math.max(d[i],d[i+1],d[i+2])-light
      if (light >= 245 && spread < 20) d[i+3]=0
      else if(light > 175 && spread < 35) d[i+3]=Math.round(d[i+3]*Math.max(0,245-light)/70)
      if(d[i+3]>20){const x=(i/4)%canvas.width,y=Math.floor(i/4/canvas.width);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    }
    if(x1<0) throw new Error('No visible signature found. Use dark ink on light paper.')
    ctx.putImageData(pixels,0,0)
    const crop=document.createElement('canvas');crop.width=x1-x0+9;crop.height=y1-y0+9
    const out=crop.getContext('2d');if(!out) throw new Error('Signature processing is unavailable.')
    out.drawImage(canvas,x0,y0,x1-x0+1,y1-y0+1,4,4,x1-x0+1,y1-y0+1)
    return crop.toDataURL('image/png')
  } finally { URL.revokeObjectURL(url) }
}
