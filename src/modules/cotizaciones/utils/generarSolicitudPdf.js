let cachedLogoPromise = null

function loadLogoMeta() {
  if (!cachedLogoPromise) {
    cachedLogoPromise = (async () => {
      try {
        const response = await fetch('/logo.png')
        if (!response.ok) return null
        const blob = await response.blob()
        const dataUrl = await new Promise((resolve) => {
          const reader = new FileReader()
          reader.onloadend = () =>
            resolve(typeof reader.result === 'string' ? reader.result : null)
          reader.onerror = () => resolve(null)
          reader.readAsDataURL(blob)
        })
        if (!dataUrl) return null

        const ratio = await new Promise((resolve) => {
          const img = new Image()
          img.onload = () =>
            resolve(img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : null)
          img.onerror = () => resolve(null)
          img.src = dataUrl
        })

        return { dataUrl, ratio }
      } catch {
        cachedLogoPromise = null
        return null
      }
    })()
  }
  return cachedLogoPromise
}

function sanitizeFilenamePart(value, fallback) {
  const cleaned = String(value ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return cleaned || fallback
}

function getEmpresaNombre(cotizacion, items) {
  for (const item of items ?? []) {
    const origenes = item.origenes ?? item.origen ?? item.requerimientos
    if (Array.isArray(origenes) && origenes[0]?.razon_social) {
      return String(origenes[0].razon_social)
    }
  }
  return String(cotizacion?.razon_social ?? 'Clínica La Luz')
}

export async function generarSolicitudPdf({ cotizacion = {}, items = [], proveedor = {} }) {
  const [{ jsPDF }, autoTableModule, logo] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    loadLogoMeta(),
  ])
  const autoTable = autoTableModule.default ?? autoTableModule

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const marginX = 14
  const brandRed = [177, 26, 26]
  const brandGray = [139, 136, 137]

  let cursorY = 14

  if (logo?.dataUrl) {
    try {
      const targetHeight = 12
      const targetWidth = logo.ratio ? Math.min(48, targetHeight * logo.ratio) : 34
      doc.addImage(
        logo.dataUrl,
        'PNG',
        marginX,
        cursorY,
        targetWidth,
        targetHeight,
        undefined,
        'FAST',
      )
    } catch {
      // Continuar sin logo si la imagen no es válida para jsPDF.
    }
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.setTextColor(...brandRed)
  doc.text('SOLICITUD DE COTIZACIÓN', pageWidth - marginX, cursorY + 5, { align: 'right' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...brandGray)
  const codigo = cotizacion.codigo ?? `#${cotizacion.id ?? '—'}`
  doc.text(`Código: ${codigo}`, pageWidth - marginX, cursorY + 10.5, { align: 'right' })

  cursorY += 18
  doc.setDrawColor(...brandRed)
  doc.setLineWidth(0.6)
  doc.line(marginX, cursorY, pageWidth - marginX, cursorY)
  cursorY += 6

  // Datos de la cotización
  const empresa = getEmpresaNombre(cotizacion, items)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(30, 30, 30)
  doc.text('Datos de la cotización', marginX, cursorY)
  cursorY += 5

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(`Título: ${cotizacion.titulo ?? '—'}`, marginX, cursorY)
  doc.text(`Moneda: ${cotizacion.moneda ?? '—'}`, pageWidth / 2 + 10, cursorY)
  cursorY += 5
  doc.text(`Empresa: ${empresa}`, marginX, cursorY)
  doc.text(`Fecha límite: ${cotizacion.fecha_limite ?? '—'}`, pageWidth / 2 + 10, cursorY)
  cursorY += 5

  if (cotizacion.observacion) {
    const obsLines = doc.splitTextToSize(
      `Observación: ${cotizacion.observacion}`,
      pageWidth - marginX * 2,
    )
    doc.text(obsLines, marginX, cursorY)
    cursorY += obsLines.length * 4.2 + 1
  }

  cursorY += 3

  // Datos del proveedor
  doc.setFillColor(247, 247, 248)
  doc.setDrawColor(225, 225, 228)
  doc.setLineWidth(0.3)
  doc.roundedRect(marginX, cursorY, pageWidth - marginX * 2, 18, 2, 2, 'FD')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(30, 30, 30)
  doc.text('Proveedor', marginX + 3, cursorY + 5.5)

  doc.setFont('helvetica', 'normal')
  doc.text(`Razón social: ${proveedor.razon_social ?? '—'}`, marginX + 3, cursorY + 11)
  doc.text(`RUC: ${proveedor.ruc ?? '—'}`, marginX + 3, cursorY + 15.5)
  doc.text(
    `Celular: ${proveedor.celular ?? proveedor.telefono ?? '—'}`,
    pageWidth / 2 + 10,
    cursorY + 15.5,
  )

  cursorY += 24

  // Tabla de ítems
  const hasItems = Array.isArray(items) && items.length > 0
  const body = hasItems
    ? items.map((item, idx) => [
        String(item.orden ?? idx + 1),
        String(item.descripcion ?? '—'),
        String(item.unidad ?? '—'),
        String(item.cantidad ?? '—'),
        '',
        '',
        '',
      ])
    : [['—', 'Sin ítems registrados.', '—', '—', '', '', '']]

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [['#', 'Descripción', 'Unidad', 'Cant.', 'Marca', 'P. Unit. (c/IGV)', 'Observación']],
    body,
    styles: {
      fontSize: 8.2,
      cellPadding: 2.5,
      textColor: [35, 35, 35],
      lineColor: [220, 220, 224],
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: brandRed,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.2,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 66 },
      2: { cellWidth: 18, halign: 'center' },
      3: { cellWidth: 16, halign: 'right' },
      4: { cellWidth: 24, fillColor: [255, 252, 230] },
      5: { cellWidth: 24, fillColor: [255, 252, 230], halign: 'right' },
      6: { cellWidth: 'auto', fillColor: [255, 252, 230] },
    },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages()
      doc.setFontSize(7.5)
      doc.setTextColor(...brandGray)
      doc.text(
        `Página ${data.pageNumber} de ${pageCount} · Precios unitarios expresados con IGV incluido.`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 8,
        { align: 'center' },
      )
    },
  })

  const afterTableY = (doc.lastAutoTable?.finalY ?? cursorY) + 8
  const pageHeight = doc.internal.pageSize.getHeight()
  const condY = afterTableY + 26 > pageHeight ? (doc.addPage(), 18) : afterTableY

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(30, 30, 30)
  doc.text('Condiciones comerciales', marginX, condY)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.8)
  doc.text(
    `Forma de pago: ${proveedor.forma_pago || '_______________________________'}`,
    marginX,
    condY + 6,
  )
  doc.text(
    `Tiempo de entrega: ${proveedor.tiempo_entrega || '___________________________'}`,
    marginX,
    condY + 12,
  )
  doc.text(
    `Validez de oferta: ${proveedor.validez_oferta || '____________________________'}`,
    marginX,
    condY + 18,
  )

  const cotPart = sanitizeFilenamePart(cotizacion.codigo ?? cotizacion.id, 'sol')
  const provPart = sanitizeFilenamePart(proveedor.id ?? proveedor.ruc, 'prov')
  const fileName = `cotizacion_${cotPart}_solicitud_${provPart}.pdf`
  const blob = doc.output('blob')

  return { blob, fileName }
}
