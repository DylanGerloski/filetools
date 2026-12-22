// Reading and writing .xlsx, through ExcelJS. Its browser build is an ordinary
// script that sets window.ExcelJS, not a module, so it is loaded with a tag
// and only when a spreadsheet is actually involved.

let loading = null;

/** @returns {Promise<object>} window.ExcelJS */
export function loadExcelJS() {
  if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('../vendor/exceljs/exceljs.min.js', import.meta.url).href;
      script.onload = () => (window.ExcelJS ? resolve(window.ExcelJS) : reject(new Error('The spreadsheet code loaded but did not start. Reload the page and try again.')));
      script.onerror = () => reject(new Error('The tool’s code hasn’t finished downloading yet. Reconnect for a moment, then try again.'));
      document.head.appendChild(script);
    }).catch((err) => {
      loading = null; // let the next try start over
      throw err;
    });
  }
  return loading;
}

/** @returns {Promise<{name:string, rows:string[][]}[]>} every sheet that has something in it. */
export async function readSheets(bytes) {
  const [ExcelJS, { normalizeCellValue }] = await Promise.all([loadExcelJS(), import('../pure/xlsxExtract.mjs')]);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(bytes);
  return workbook.worksheets.map((sheet) => {
    const width = sheet.actualColumnCount || sheet.columnCount || 0;
    const rows = [];
    sheet.eachRow({ includeEmpty: false }, (row) => {
      rows.push(Array.from({ length: width }, (_, i) => String(normalizeCellValue(row.getCell(i + 1).value) ?? '')));
    });
    return { name: sheet.name, rows };
  }).filter((s) => s.rows.length);
}

/** @param {string[][]} rows header first. @returns {Promise<ArrayBuffer>} */
export async function writeSheet(rows) {
  const [ExcelJS, { detectNumericColumns }] = await Promise.all([loadExcelJS(), import('../pure/csvToXlsx.mjs')]);
  const numeric = detectNumericColumns(rows);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Sheet1');
  rows.forEach((row, r) => sheet.addRow(row.map((cell, i) => (r > 0 && numeric[i] && cell !== '' ? Number(cell) : cell))));
  return workbook.xlsx.writeBuffer();
}
