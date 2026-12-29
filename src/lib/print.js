export function printReport(title, contentHTML) {
  const printWindow = window.open('', '_blank');
  
  // Base styles for printing
  const styles = `
    body { 
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #000;
      padding: 20px;
    }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12px; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background-color: #f3f4f6 !important; -webkit-print-color-adjust: exact; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .font-mono { font-family: monospace; }
    .text-red { color: #dc2626; -webkit-print-color-adjust: exact; }
    .text-green { color: #16a34a; -webkit-print-color-adjust: exact; }
    h1 { font-size: 20px; margin-bottom: 5px; }
    h2 { font-size: 16px; margin-bottom: 20px; color: #4b5563; }
    @media print {
      @page { margin: 1cm; }
      body { padding: 0; }
    }
  `;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title}</title>
        <style>${styles}</style>
      </head>
      <body>
        ${contentHTML}
      </body>
    </html>
  `);
  
  printWindow.document.close();
  
  // Wait for resources to load if any, then print
  setTimeout(() => {
    printWindow.print();
  }, 250);
}
