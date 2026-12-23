const ExcelJS = require('exceljs');
const { array } = require('joi');

const overallReportExcel = async (reports) => {
    const workbook = new ExcelJS.Workbook();

    workbook.addWorksheet('Overall Report');

    const worksheet = workbook.getWorksheet('Overall Report');
    const columns = [
        { header: 'Student ID', key: 'student_id', width: 15 },
        { header: 'Evaluated By', key: 'evaluated_by', width: 15 },
        { header: 'W1', key: 'w1', width: 8 },
        { header: 'W2', key: 'w2', width: 8 },
        { header: 'W3', key: 'w3', width: 8 },
        { header: 'W4', key: 'w4', width: 8 },
        { header: 'W5', key: 'w5', width: 8 },
        { header: 'W6', key: 'w6', width: 8 },
        { header: 'W7', key: 'w7', width: 8 },
        { header: 'W8', key: 'w8', width: 8 },
        { header: 'W9', key: 'w9', width: 8 },
        { header: 'W10', key: 'w10', width: 8 },
        { header: 'W11', key: 'w11', width: 8 },
        { header: 'W12', key: 'w12', width: 8 },
        { header: 'W13', key: 'w13', width: 8 },
        { header: 'W14', key: 'w14', width: 8 },
        { header: 'W15', key: 'w15', width: 8 },
        { header: 'Overall Total Marks', key: 'overall_total_marks', width: 20 }
    ];

    worksheet.columns = columns;

    worksheet.getRow(1).font = { bold: true };

    let overallReport = [];

    reports.forEach((report) => {
        let index = overallReport.findIndex((item) => item.student_id === report.student_id);

        if (index === -1) {
            overallReport.push({
                student_id: report.student_id,
                evaluated_by: report.evaluated_by,
                w1: report.week_no === 1 ? report.total_marks : 0,
                w2: report.week_no === 2 ? report.total_marks : 0,
                w3: report.week_no === 3 ? report.total_marks : 0,
                w4: report.week_no === 4 ? report.total_marks : 0,
                w5: report.week_no === 5 ? report.total_marks : 0,
                w6: report.week_no === 6 ? report.total_marks : 0,
                w7: report.week_no === 7 ? report.total_marks : 0,
                w8: report.week_no === 8 ? report.total_marks : 0,
                w9: report.week_no === 9 ? report.total_marks : 0,
                w10: report.week_no === 10 ? report.total_marks : 0,
                w11: report.week_no === 11 ? report.total_marks : 0,
                w12: report.week_no === 12 ? report.total_marks : 0,
                w13: report.week_no === 13 ? report.total_marks : 0,
                w14: report.week_no === 14 ? report.total_marks : 0,
                w15: report.week_no === 15 ? report.total_marks : 0,
            })
        } else {
            overallReport[index][`w${report.week_no}`] = report.total_marks;
        }
    });

    overallReport.forEach((report) => {
        worksheet.addRow([
            report.student_id,
            report.evaluated_by,
            report.w1,
            report.w2,
            report.w3,
            report.w4,
            report.w5,
            report.w6,
            report.w7,
            report.w8,
            report.w9,
            report.w10,
            report.w11,
            report.w12,
            report.w13,
            report.w14,
            report.w15,
            report.w1 + report.w2 + report.w3 + report.w4 + report.w5 + report.w6 + report.w7 + report.w8 + report.w9 + report.w10 + report.w11 + report.w12 + report.w13 + report.w14 + report.w15
        ]);
    });

    // generate 15 worksheets for 15 weeks and add to workbook
    for (let i = 0; i < 15; i++) {
        workbook.addWorksheet(`W_${i + 1}`);

        // add header row
        const worksheet = workbook.getWorksheet(`W_${i + 1}`);
        const columns = [
            { header: 'Student ID', key: 'student_id', width: 15 },
            { header: 'Evaluated By', key: 'evaluated_by', width: 15 },
            { header: 'Submission Start Date', key: 'submission_start_date', width: 20 },
            { header: 'Submission End Date', key: 'submission_end_date', width: 20 },
            { header: 'Submission Status', key: 'submission_status', width: 20 },
            { header: 'Evaluation 1', key: 'evaluation_1', width: 15 },
            { header: 'Evaluation 2', key: 'evaluation_2', width: 15 },
            { header: 'Evaluation 3', key: 'evaluation_3', width: 15 },
            { header: 'Evaluation 4', key: 'evaluation_4', width: 15 },
            { header: 'Total Marks', key: 'total_marks', width: 15 }
        ];

        worksheet.columns = columns;
    }

    // iterate foreach loop for all the data in reports array, and add to worksheet accordingly

    reports.forEach((report) => {
        switch(report.submission_status) {
            case 'p':
                report.submission_status = 'Pending';
                break;
            case 'y':
                report.submission_status = 'Submitted';
                break;
            case 'e':
                report.submission_status = 'Evaluated';
                break;
            case 'r':
                report.submission_status = 'Resubmission';
                break;
            default:
                break;
        }
        const worksheet = workbook.getWorksheet(`W_${report.week_no}`);
        worksheet.addRow([
            report.student_id,
            report.evaluated_by,
            report.submission_start_date,
            report.submission_end_date,
            report.submission_status,
            report.evaluation_1,
            report.evaluation_2,
            report.evaluation_3,
            report.evaluation_4,
            report.total_marks
        ]);
    });

    for (let i = 0; i < 15; i++) {
        const worksheet = workbook.getWorksheet(`W_${i + 1}`);
        worksheet.getRow(1).font = { bold: true };
    }

    const buffer = await workbook.xlsx.writeBuffer();

    return buffer;
}

const evaluationReportByExamIDExcel = async (reports, maxEvallength)  => {
    const workbook = new ExcelJS.Workbook();

    workbook.addWorksheet('Evaluation Report');

    const worksheet = workbook.getWorksheet('Evaluation Report');

    const columns = [
        { header: 'Student ID', key: 'student_id', width: 15 },
        { header: 'Present', key: 'present', width: 15 },
        { header: 'Evaluated By', key: 'evaluated_by', width: 15 },
        { header: 'Evaluation Status', key: 'evaluation_status', width: 20 },
        ...Array.from({ length: maxEvallength }, (_, i) => ({ header: `Evaluation ${i + 1}`, key: `evaluation_${i + 1}`, width: 15 })),
        { header: 'Total Marks', key: 'total_marks', width: 15 },
        { header: 'Lock', key: 'lock', width: 15 },
        { header: 'Comment', key: 'comment', width: 15 },
    ];

    worksheet.columns = columns;

    for(const student_id in reports){
        switch(reports[student_id].evaluation_status) {
            case 'p':
                reports[student_id].evaluation_status = 'Pending';
                break;
            case 'e':
                reports[student_id].evaluation_status = 'Evaluated';
                break;
            default:
                break;
        }

        reports[student_id].total_marks = reports[student_id].marks.reduce((acc, mark) => acc + parseInt(mark, 10), 0);

        worksheet.addRow([
            student_id,
            reports[student_id].present,
            reports[student_id].evaluated_by,
            reports[student_id].evaluation_status,
            ...Array.from({ length: maxEvallength }, (_, i) => reports[student_id].marks[i]),
            reports[student_id].total_marks,
            reports[student_id].lock,
            reports[student_id].comment
        ]);
    };

    worksheet.eachRow((row) => {
        row.eachCell((cell) => {
            cell.alignment = { horizontal: 'left' };
        });
    });

    const buffer = await workbook.xlsx.writeBuffer();

    return buffer;
}


module.exports = {
    overallReportExcel,
    evaluationReportByExamIDExcel
};