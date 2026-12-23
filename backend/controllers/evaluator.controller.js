require("dotenv").config();
const path = require("path");
const fs = require("fs");

const{
     getExamDetails,
     getEvaluationData,
     submitEvaluationData,
     insertEvaluationData,
     isevaluationScoreValid,
     lockEvaluation
} = require("../dao/evaluator.dao");

const ExcelJS = require('exceljs');
const convertJsonToExcel = require("../helper/jsonToExcel");
const { error } = require("console");
const { compareSync } = require("bcryptjs");

exports.getExamDetails = async (req, res) => {
     try {
          const { id, exam_id } = req.user;
          const department_name = req.department_name.toLowerCase();
          const examDetails = await getExamDetails(id, exam_id, department_name);

          if (!examDetails) {
               return res.status(404).json({
                    success: false,
                    statusCode: 404,
                    message: 'Exam details not found.',
               });
          }

          if(!examDetails.success && examDetails.success === false){
               return res.status(500).json({
                    success: false,
                    statusCode: 500,
                    message: 'Internal server error.',
               });
          }

          return res.status(200).json({
               success: true,
               statusCode: 200,
               message: 'Exam details fetched successfully.',
               data: examDetails
          });
     } catch (err) {
          return res.status(500).json({
               success: false,
               statusCode: 500,
               message: 'Internal server error.',
          })
     }
}

exports.getEvaluationData = async (req, res) => {
     try{
          const { id, exam_id } = req.user; //id: evaluator_id
          const department_name = req.department_name.toLowerCase();

          const inputData = {
               exam_id: exam_id,
               evaluator_id: id,
               department_name: department_name
          }

          const examDetails = await getEvaluationData(inputData);

          if (!examDetails) {
               return res.status(404).json({
                    success: false,
                    statusCode: 404,
                    message: 'Exam details not found.',
               });
          }

          if(!examDetails.success && examDetails.success === false){
               return res.status(200).json({
                    success: false,
                    statusCode: 200,
                    message: examDetails.message,
               });
          }

          return res.status(200).json({
               success: true,
               statusCode: 200,
               message: 'Evaluation data fetched successfully.',
               data: examDetails
          });
     } catch (error) {
          console.log(error);
          return res.status(500).json({
               success: false,
               statusCode: 500,
               message: 'Internal server error.',
          })
     }
}

exports.submitEvaluationData = async (req, res) => {
     try {
          const { id, exam_id } = req.user; //id: evaluator_id
          const { project_id } = req.body;
          const department_name = req.department_name.toLowerCase();

          const inputData = {
               evaluator_id: id,
               project_id: project_id,
               exam_id: exam_id,
               department_name: department_name
          }          

          const examDetails = await submitEvaluationData(inputData);

          if (!examDetails) {
               return res.status(404).json({
                    success: false,
                    statusCode: 404,
                    message: 'Exam details not found.',
               });
          }

          if(!examDetails.success && examDetails.success === false){
               return res.status(200).json({
                    success: false,
                    statusCode: 200,
                    message: examDetails.message,
               });
          }

          return res.status(200).json({
               success: true,
               statusCode: 200,
               message: 'Evaluation data fetched successfully.',
               data: examDetails
          });
     } catch (err) {
          return res.status(500).json({
               success: false,
               statusCode: 500,
               message: 'Internal server error.',
          })
     }
}

exports.insertEvaluationData = async (req, res) => {
     try {
          const { id, exam_id } = req.user; //id: evaluator_id
          const { evaluation_data } = req.body;
          const department_name = req.department_name.toLowerCase();

          inputData = {
               evaluator_id: id,
               exam_id: exam_id,
               evaluation_data: evaluation_data,
               project_id: evaluation_data.project_id,
               comment: evaluation_data.comment,
               department_name: department_name
          }

          if(inputData.comment.length > 2000){
               return res.status(200).json({
                    success: false,
                    statusCode: 200,
                    message: "Comment should not be more than 2000 characters."
               })
          }

          delete inputData.evaluation_data.project_id;
          delete inputData.evaluation_data.comment;

          const evaluationScoreValidation = await isevaluationScoreValid(inputData);          

          if(!evaluationScoreValidation){
               return res.status(200).json({
                    success: false,
                    statusCode: 200,
                    message: "Evaluation score is more that highest score."
               })
          }

          const examDetails = await insertEvaluationData(inputData);

          if (!examDetails) {
               return res.status(404).json({
                    success: false,
                    statusCode: 404,
                    message: 'Exam details not found.',
               });
          }

          if(!examDetails.success && examDetails.success === false){
               return res.status(200).json({
                    success: false,
                    statusCode: 200,
                    message: examDetails.message,
               });
          }

          return res.status(200).json({
               success: true,
               statusCode: 200,
               message: 'Evaluation data inserted successfully.',
               data: examDetails
          });
     } catch (err) {
          return res.status(500).json({
               success: false,
               statusCode: 500,
               message: 'Internal server error.',
          })
     }
}

exports.lockEvalaution = async (req, res) => {
     try{
          const { id, exam_id } = req.user;
          const department_name = req.department_name.toLowerCase();

          const inputData = {
               evaluator_id: id,
               exam_id: exam_id,
               department_name: department_name
          }

          const examDetails = await lockEvaluation(inputData);

          if (!examDetails) {
               return res.status(404).json({
                    success: false,
                    statusCode: 404,
                    message: 'Exam details not found.',
               });
          }

          if(!examDetails.success && examDetails.success === false){
               return res.status(200).json({
                    success: false,
                    statusCode: 200,
                    message: `${examDetails.message}`,
               });
          }

          return res.status(200).json({
               success: true,
               statusCode: 200,
               message: 'Evaluation data locked successfully.',
               data: examDetails
          });

     } catch(error){
          console.log(error);
          return res.status(500).json({
               success: false,
               statusCode: 500,
               message: 'Internal server error.',
          })
     }
}