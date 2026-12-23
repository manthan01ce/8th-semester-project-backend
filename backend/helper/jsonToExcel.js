const ExcelJS = require('exceljs');

async function convertJsonToExcel(jsonData, excelBuffer) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Sheet1');

    const header = Object.keys(jsonData[0]);
    sheet.addRow(header);

    jsonData.forEach((obj) => {
        const row = [];
        header.forEach((column) => {
            row.push(obj[column]);
        });
        sheet.addRow(row);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;
}

module.exports = convertJsonToExcel;
