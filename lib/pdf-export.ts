/**
 * Renders the off-screen A4 pages (`.resume-page-export`, see components/document/document-preview.tsx)
 * to a multi-page PDF and downloads it. Falls back to the browser's print dialog if anything fails.
 * Loaded on demand: only needed for this one action.
 */
export async function downloadPagesAsPdf(fileBaseName: string): Promise<void> {
  const pageElements = Array.from(document.querySelectorAll<HTMLElement>('.resume-page-export'))
  if (pageElements.length === 0) {
    window.print()
    return
  }

  try {
    // html-to-image renders via the browser itself (SVG foreignObject), so modern CSS colours that
    // Tailwind v4 emits (oklch / lab / color-mix) come out right — unlike html2canvas, whose colour
    // parser drops them and left text invisible in the PDF.
    const [{ toPng }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')])

    const pdf = new jsPDF('p', 'mm', 'a4')
    for (let i = 0; i < pageElements.length; i++) {
      const dataUrl = await toPng(pageElements[i], {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        width: pageElements[i].offsetWidth,
        height: pageElements[i].offsetHeight,
      })
      if (i > 0) pdf.addPage()
      pdf.addImage(dataUrl, 'PNG', 0, 0, 210, 297)
    }
    pdf.save(`${fileBaseName}.pdf`)
  } catch (error) {
    console.error('Error generating PDF:', error)
    window.print()
  }
}
