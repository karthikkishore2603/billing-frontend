export function exportToExcel(data, columns, filename) {
  const XLSX = require('xlsx');
  const ws = XLSX.utils.json_to_sheet(
    data.map(row => {
      const obj = {};
      columns.forEach(col => {
        // If data index is nested or functional, col.key might not be direct mapping, 
        // but for reports we usually provide flat data or map it before export.
        obj[col.header || col.title] = row[col.key || col.dataIndex];
      });
      return obj;
    })
  );
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Report');
  XLSX.writeFile(wb, `${filename}.xlsx`);
}
