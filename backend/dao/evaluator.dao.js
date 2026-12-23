const Project = require('../models/Project');
const EvaluationMaxScore = require('../models/EvaluationMaxScore');
const Eaxm = require('../models/Exam');
const Examdetails = require('../models/Examdetails');
const Evaluator = require('../models/Evaluators');
const { fetchDep } = require("../models/Studentscoredep");
const { EVALUATION_STATUS } = require('../utils/constant');
const sequelize = require("../config/db");

const getExamDetails = async (Evaluator_id, exam_id, department_name) => {
     try {
          const examDetail = {};
          const examName = await Eaxm.findOne({
               where: {
                    exam_id,
               },
               attributes: ['exam_name'],
          });
          examDetail.exam_name = examName.exam_name;

          const customQuery = `
               SELECT
                    projects.project_id,
                    projects.project_name,
                    projects.student_id
               FROM 
                    examdetails
               LEFT JOIN
                    projects
               ON
                    examdetails.project_id = projects.project_id
               WHERE 
                    examdetails.exam_id = :examId
               AND
                    examdetails.evaluator_id = :evaluatorId
               ORDER BY
                    projects.project_id ASC;
          `;

          const projectData = await sequelize.query(customQuery, {
               replacements: {
                    examId: exam_id,
                    evaluatorId: Evaluator_id
               },
               type: sequelize.QueryTypes.SELECT,
          });
          const projectDetails = {};

          let model = await fetchDep();
          model = model[department_name];

          let examData = await model.findAll({
               where: {
                    exam_id: exam_id,
                    evaluator_id: Evaluator_id
               },
               attributes: ['project_id']
          });

          examData = examData.map((data) => data.project_id);

          for (const project of projectData) {
               if (projectDetails[project.project_id]) {
                    projectDetails[project.project_id].student_id.push(project.student_id);
               } else {
                    projectDetails[project.project_id] = {
                         project_name: project.project_name,
                         student_id: [project.student_id],
                    }
                    projectDetails[project.project_id].evaluation_status = examData.includes(project.project_id) ? EVALUATION_STATUS.EVALUATED : EVALUATION_STATUS.PENDING;
               }
          }
          examDetail.project_details = projectDetails;

          let MaxScore = [];
          const evaluationMaxScores = await EvaluationMaxScore.findAll({
               where: {
                    exam_id,
               },
               sort: [
                    ['EvalCriteria', 'ASC']
               ],
               attributes: ['MaxMarks'],
          });
          for (const score of evaluationMaxScores) {
               MaxScore.push(score.MaxMarks);
          }
          examDetail.evaluation_criteria = MaxScore;


          return examDetail;
     } catch (err) {
          console.log(err);
          return {
               success: false,
               message: 'Internal server error.',
          }
     }
}

const getEvaluationData = async (inputData) => {
     try {
          let model = await fetchDep();
          model = model[inputData.department_name];

          let examData = await model.findAll({
               where: {
                    exam_id: inputData.exam_id,
                    evaluator_id: inputData.evaluator_id
               },
               attributes: ['project_id', 'student_id', 'present', 'marks', 'lock', 'comment']
          });

          let evaluationDetails = {}

          for (const enteries of examData) {
               if (evaluationDetails[enteries.student_id]) {
                    marks = parseInt(evaluationDetails[enteries.student_id].total_marks) + parseInt(enteries.marks);
                    evaluationDetails[enteries.student_id].total_marks = marks;
                    evaluationDetails[enteries.student_id].evaluationMarks.push(enteries.marks);
                    evaluationDetails[enteries.student_id].present = enteries.present;
                    evaluationDetails[enteries.student_id].lock = enteries.lock;
               } else {
                    evaluationDetails[enteries.student_id] = {
                         project_id: enteries.project_id,
                         evaluationMarks: [enteries.marks],
                         present: enteries.present,
                         total_marks: enteries.marks,
                    }
               }
          }

          return evaluationDetails;
     } catch (error) {
          console.log(error);
          return {
               success: false,
               message: 'Internal server error.',
          }
     }
}

const submitEvaluationData = async (inputData) => {
     try {
          const evulator_data = await Examdetails.findAll({
               where: {
                    evaluator_id: inputData.evaluator_id,
                    project_id: inputData.project_id
               },
               attributes: ['project_id']
          });

          if (evulator_data.length === 0) {
               return {
                    success: false,
                    message: `This project's evaluation is not given to you.`
               }
          }

          let model = await fetchDep();
          model = model[inputData.department_name];

          let evaluationData = {};
          const examData = await model.findAll({
               where: {
                    exam_id: inputData.exam_id,
                    project_id: inputData.project_id,
                    // evaluator_id: inputData.evaluator_id
               },
               order: [["evalcriteria", "ASC"]],
          });

          if (examData.length === 0) {
               let studentData = await Project.findAll({
                    where: {
                         project_id: inputData.project_id,
                    },
                    attributes: ['student_id']
               });
               studentData = studentData.map((data) => data.student_id);

               const evaluationMaxScores = await EvaluationMaxScore.findAll({
                    where: {
                         exam_id: inputData.exam_id,
                    },
                    sort: [
                         ['EvalCriteria', 'ASC']
                    ],
                    attributes: ['EvalCriteria'],
               });

               const evScore = [];
               const evlationLength = evaluationMaxScores.length;
               for (let i = 0; i < evlationLength; i++) {
                    evScore.push(0);
               }

               for (const student_id of studentData) {
                    evaluationData[student_id] = {
                         marks: evScore,
                         present: true
                    }
               }

               evaluationData["comment"] = "";
               evaluationData["lock"] = false;
          } else {
               for (const data of examData) {
                    if (evaluationData[data.student_id]) {
                         evaluationData[data.student_id].marks.push(data.marks);
                    } else {
                         evaluationData[data.student_id] = {
                              marks: [data.marks],
                              present: data.present,
                         }
                    }
               }
               evaluationData["comment"] = examData[0].comment;
               evaluationData["lock"] = examData[0].lock;
          }

          return evaluationData;
     } catch (err) {
          console.log(err);
          return {
               success: false,
               message: 'Internal server error.',
          }
     }
}

const insertEvaluationData = async (inputData) => {
     try {
          const evulator_data = await Examdetails.findAll({
               where: {
                    evaluator_id: inputData.evaluator_id,
                    project_id: inputData.project_id
               },
          });

          if (evulator_data.length === 0) {
               return {
                    success: false,
                    message: `This project's evaluation is not given to you.`
               }
          }

          let model = await fetchDep();
          model = model[inputData.department_name];

          const evaluator = await Evaluator.findOne({
               where: {
                    evaluator_id: inputData.evaluator_id
               },
               attributes: ['evaluator_id', 'evaluator_name']
          });

          const lockStatus = await model.findOne({
               where: {
                    exam_id: inputData.exam_id,
                    project_id: inputData.project_id,
               },
               attributes: ['lock']
          })

          if(lockStatus && lockStatus.lock){
               return {
                    success: false,
                    message: "This project is locked and you can not evaluate again."
               }
          }

          for (const student_id in inputData.evaluation_data) {
               const examData = await model.findOne({
                    where: {
                         student_id: student_id,
                         exam_id: inputData.exam_id,
                         project_id: inputData.project_id,
                         // evaluator_id: inputData.evaluator_id,
                    },
               });

               let E_index = 1;
               await sequelize.transaction(async (t) => {
                    if (examData) {
                         for (const evalScore of inputData.evaluation_data[student_id].marks) {
                              const evalCriteria = "E" + E_index;
                              console.log(evalCriteria);
                              await model.update({
                                   marks: evalScore,
                                   comment: inputData.comment,
                                   evaluated_by: evaluator.evaluator_name,
                                   present: inputData.evaluation_data[student_id].isPresent
                              }, {
                                   where: {
                                        student_id: student_id,
                                        exam_id: inputData.exam_id,
                                        project_id: inputData.project_id,
                                        evaluator_id: inputData.evaluator_id,
                                        evalcriteria: evalCriteria,
                                   },
                                   transaction: t,
                              });
                              E_index++;
                         }
                    } else {
                         for (const evalScore of inputData.evaluation_data[student_id].marks) {
                              console.log(evalScore);
                              const evalCriteria = "E" + E_index;
                              await model.create({
                                   student_id: student_id,
                                   exam_id: inputData.exam_id,
                                   project_id: inputData.project_id,
                                   evaluator_id: inputData.evaluator_id,
                                   evalcriteria: evalCriteria,
                                   marks: evalScore,
                                   evaluated_by: evaluator.evaluator_name,
                                   comment: inputData.comment,
                                   present: inputData.evaluation_data[student_id].isPresent
                              }, { transaction: t });
                              E_index++;
                         }
                    }
               });
          }

          return "Evaluation data inserted successfully.";
     } catch (error) {
          console.log(error);
          return {
               success: false,
               message: 'Internal server error.',
          }
     }
}

const isevaluationScoreValid = async (inputData) => {
     try {
          let maxEvaluationScore = await EvaluationMaxScore.findAll({
               where: {
                    exam_id: inputData.exam_id
               },
               attributes: ['MaxMarks'],
               sort: [
                    ['EvalCriteria', 'ASC']
               ]
          });

          maxEvaluationScore = maxEvaluationScore.map((score) => score.MaxMarks);

          for (const student_id in inputData.evaluation_data) {
               let index = 0;
               for (const evalScore of inputData.evaluation_data[student_id].marks) {
                    if (maxEvaluationScore[index] < evalScore) {
                         return false;
                    }
                    index++;
               }
               index = 0;
          }

          return true;
     } catch (error) {
          console.log(error);
          return {
               success: false,
               message: 'Internal server error.'
          }
     }
}

const lockEvaluation = async (inputData) => {
     try {
          let model = await fetchDep();
          model = model[inputData.department_name];

          const projectList = await Examdetails.findAll({
               where: {
                    exam_id: inputData.exam_id,
                    evaluator_id: inputData.evaluator_id
               },
               attributes: ['project_id']
          });

          const examData = await model.findAll({
               where: {
                    exam_id: inputData.exam_id,
                    evaluator_id: inputData.evaluator_id
               },
               attributes: ['project_id']
          });

          let allProjectsEvaluated = true;
          for (const project of projectList) {
               const projectExists = examData.some(exam => exam.project_id === project.project_id);
               if (!projectExists) {
                    allProjectsEvaluated = false;
                    break;
               }
          }

          if (!allProjectsEvaluated) {
               return {
                    success: false,
                    message: "Please evaluate all the projects first."
               }
          } else {
               if (examData.length > 0) {
                    await model.update({
                         lock: true
                    }, {
                         where: {
                              exam_id: inputData.exam_id,
                              evaluator_id: inputData.evaluator_id
                         }
                    });
               } else {
                    return {
                         success: false,
                         message: 'Evaluation data not found.'
                    }
               }
          }

          return model;

     } catch (error) {
          console.log(error);
          return {
               success: false,
               message: 'Internal server error.'
          }
     }
}


module.exports = {
     getExamDetails,
     getEvaluationData,
     submitEvaluationData,
     insertEvaluationData,
     isevaluationScoreValid,
     lockEvaluation
};