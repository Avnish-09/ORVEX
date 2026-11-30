function ascii(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '?')
}

function pdfEscape(value: string): string {
  return ascii(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

export function downloadTextPdf(title: string, lines: string[], filename: string): void {
  const wrapped = lines.flatMap((line) => {
    const normalized = ascii(line)
    if (!normalized) return ['']
    const result: string[] = []
    let remaining = normalized
    while (remaining.length > 92) {
      const splitAt = remaining.lastIndexOf(' ', 92)
      const index = splitAt > 20 ? splitAt : 92
      result.push(remaining.slice(0, index))
      remaining = remaining.slice(index).trimStart()
    }
    result.push(remaining)
    return result
  })
  const pageLines = Array.from({ length: Math.max(1, Math.ceil(wrapped.length / 46)) }, (_, index) => wrapped.slice(index * 46, (index + 1) * 46))
  const encoder = new TextEncoder()
  const objects: string[] = []
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>'
  objects[2] = `<< /Type /Pages /Kids [${pageLines.map((_, index) => `${4 + index * 2} 0 R`).join(' ')}] /Count ${pageLines.length} >>`
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  pageLines.forEach((contentLines, index) => {
    const pageId = 4 + index * 2
    const streamId = pageId + 1
    const allLines = index === 0 ? [title, '', ...contentLines] : contentLines
    const textCommands = allLines.map((line, lineIndex) => `(${pdfEscape(line)}) Tj${lineIndex === allLines.length - 1 ? '' : ' 0 -15 Td'}`).join('\n')
    const stream = `BT /F1 10 Tf 48 790 Td\n${textCommands}\nET`
    const length = encoder.encode(stream).length
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${streamId} 0 R >>`
    objects[streamId] = `<< /Length ${length} >>\nstream\n${stream}\nendstream`
  })
  let pdfDocument = '%PDF-1.4\n'
  const offsets = [0]
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = encoder.encode(pdfDocument).length
    pdfDocument += `${id} 0 obj\n${objects[id]}\nendobj\n`
  }
  const xrefOffset = encoder.encode(pdfDocument).length
  pdfDocument += `xref\n0 ${objects.length}\n0000000000 65535 f \n`
  for (let id = 1; id < objects.length; id++) pdfDocument += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`
  pdfDocument += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  const url = URL.createObjectURL(new Blob([pdfDocument], { type: 'application/pdf' }))
  const anchor = document.createElement('a')
  anchor.href = url; anchor.download = filename; anchor.click()
  URL.revokeObjectURL(url)
}
