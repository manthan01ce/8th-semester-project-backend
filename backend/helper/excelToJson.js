// const ExcelJS = require('exceljs');
const xlsx = require('xlsx');

// async function convertExcelToJson(excelBuffer) {
//     const workbook = new ExcelJS.Workbook();

//     try {
//         await workbook.xlsx.load(excelBuffer);

//         const sheet = workbook.getWorksheet(1);
//         const jsonData = [];

//         sheet.eachRow((row, rowNumber) => {
//             // Assuming the first row contains column headers
//             if (rowNumber !== 1) {
//                 const rowData = {};
//                 row.eachCell((cell, colNumber) => {
//                     const headerCell = sheet.getRow(1).getCell(colNumber);
//                     const header = headerCell.result === undefined ? headerCell.value : headerCell.result.toString().trim();

//                     let value = cell.result !== undefined ? cell.result : cell.value;

//                     if (value.hyperlink) {
//                         value = value.text;
//                     }

//                     // Check if the cell's type is Date and format it
//                     if (cell.type === ExcelJS.ValueType.Date) {
//                         value = cell.value.toISOString(); // Convert to ISO string //Used this to solve the gmt - 5:30 error
//                     } else {
//                         value = value == null ? null : value.toString().trim();
//                     }

//                     rowData[header] = value;
//                 });

//                 jsonData.push(rowData);
//             }
//         });

//         return jsonData;
//     } catch (error) {
//         console.error('Error reading the file:', error);
//     }
// }


//Updated the code to improve the reading efficiency and better error handling

const convertExcelToJson = async (excelBuffer) => {
    try{
        const workbook = xlsx.read(excelBuffer, { type: 'buffer' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = xlsx.utils.sheet_to_json(sheet);
        return jsonData;
    } catch (error) {
        console.error('Error reading the file:', error);
    }
}

module.exports = convertExcelToJson;
