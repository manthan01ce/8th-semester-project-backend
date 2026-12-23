const PDFDocument = require('pdfkit-table');

const evaluationReportByEvaluatorIDPDF = async (reports, maxEvallength) => {
     return new Promise((resolve, reject) => {
          const baseWidth = 600;
          const extraWidthPerEval = 50;
          const totalWidth = baseWidth + maxEvallength * extraWidthPerEval;
          const pageSize = { width: totalWidth, height: 842 }; // Default height (A4)

          // Create PDF document with dynamic width
          const doc = new PDFDocument({ size: [pageSize.width, pageSize.height], margin: 30 });
          const buffers = [];

          doc.on("data", buffers.push.bind(buffers));
          doc.on("end", () => resolve(Buffer.concat(buffers)));

          // Title
          doc.fontSize(16).text('Evaluation Report', { align: 'center' }).moveDown(2);

          // Dynamic Table Headers
          const headers = [
               { label: "Student ID", width: 80 },
               // { label: "Project ID", width: 80 },
               { label: "Present", width: 60 },
               { label: "Evaluated By", width: 100 },
               ...Array.from({ length: maxEvallength }, (_, i) => ({
                    label: `Eval ${i + 1}`, width: 50
               })),
               { label: "Total Marks", width: 80 },
               { label: "Lock", width: 50 },
          ];

          // Table Rows (Array of Arrays Format)
          const tableRows = Object.keys(reports).map((student_id) => {
               const student = reports[student_id];

               // Convert status codes
               student.evaluation_status = student.evaluation_status === 'p' ? 'Pending' : 'Evaluated';

               // Calculate total marks
               student.total_marks = (student.marks || []).reduce((acc, mark) => acc + parseInt(mark || 0, 10), 0);

               return [
                    student_id,
                    // student.project_id || "-",
                    student.present || "-",
                    student.evaluated_by || "-",
                    ...Array.from({ length: maxEvallength }, (_, i) => (student.marks ? student.marks[i] : "-") || "-"),
                    student.total_marks || 0,
                    student.lock || "-",
               ];
          });

          // Set starting Y position
          let y = doc.y + 20;

          // Print Headers
          doc.font("Helvetica-Bold").fontSize(10);
          let x = 50;
          headers.forEach((header) => {
               doc.text(header.label, x, y, { width: header.width, align: 'center' });
               x += header.width;
          });

          y += 20;
          doc.moveTo(50, y).lineTo(pageSize.width - 50, y).stroke(); // Draw header line

          // Print Rows
          doc.font("Helvetica").fontSize(9);
          tableRows.forEach((row) => {
               y += 20;
               if (y > pageSize.height - 50) { // If reaching bottom, create new page
                    doc.addPage({ size: [pageSize.width, pageSize.height] });
                    y = 50; // Reset Y position for new page
               }
               x = 50;
               row.forEach((cell, index) => {
                    doc.text(cell.toString(), x, y, { width: headers[index].width, align: 'center' });
                    x += headers[index].width;
               });
          });



          doc.end();
     });
};



module.exports = { evaluationReportByEvaluatorIDPDF };