const Sequelize = require("sequelize");
const sequelize = require("../config/db");
const { STATUS, APPROVAL_STATUS } = require("../utils/constant");

const Company_request_table = sequelize.define(
     "company_request_table",
     {
          id: {
                               type: Sequelize.INTEGER,
                               autoIncrement: true,
                               primaryKey: true,
                             },
          student_id: {
               type: Sequelize.STRING,
               field: "student_id",
          },
          company_name: {
               type: Sequelize.STRING,
               field: "company_name",
          },
          company_website: {
               type: Sequelize.STRING,
               field: "company_website",
          },
          company_address: {
               type: Sequelize.STRING(500),
               field: "company_address"
          },
          company_city: {
               type: Sequelize.STRING(500),
               field: "company_city",
          },
          company_pincode: {
               type: Sequelize.INTEGER,
               field: "company_pincode",
          },
          company_contact: {
               type: Sequelize.DECIMAL(10, 0),
               field: "company_contact",
          },
          joining_date: {
               type: Sequelize.DATE,
               field: "joining_date",
          },
          number_of_employees: {
               type: Sequelize.INTEGER,
               field: "number_of_employees",
          },
          no_of_branch_and_location: {
               type: Sequelize.STRING,
               field: "no_of_branch_and_location",
          },
          head_office_address: {
               type: Sequelize.STRING(500),
               field: "head_office_address",
          },
          contacted_person_name: {
               type: Sequelize.STRING,
               field: "contacted_person_name",
          },
          contacted_person_contact: {
               type: Sequelize.DECIMAL(10, 0),
               field: "contacted_person_contact",
          },
          contacted_person_email: {
               type: Sequelize.STRING,
               field: "contacted_person_email",
          },
          HR_name: {
               type: Sequelize.STRING,
               field: "HR_name",
          },
          HR_email: {
               type: Sequelize.STRING,
               field: "HR_email",
          },
          HR_contact: {
               type: Sequelize.DECIMAL(10, 0),
               field: "HR_contact",
          },
          client_of_company: {
               type: Sequelize.STRING,
               field: "client_of_company",
          },
          how_you_get: {
               type: Sequelize.STRING,
               field: "how_you_get",
          },
          reason_to_join: {
               type: Sequelize.STRING,
               field: "reason_to_join",
          },
          external_guide_name: {
               type: Sequelize.STRING,
               field: "external_guide_name",
          },
          external_guide_contact: {
               type: Sequelize.DECIMAL(10, 0),
               field: "external_guide_contact",
          },
          external_guide_email: {
               type: Sequelize.STRING,
               field: "external_guide_email",
          },
          stipend: {
               type: Sequelize.INTEGER,
               field: "stipend",
          },
          confirmation_letter: {
               type: Sequelize.STRING,
               field: "confirmation_letter_link",
          },
          flag_confirmation_letter: {
               type: Sequelize.ENUM(APPROVAL_STATUS.PENDING, APPROVAL_STATUS.SUBMITTED, APPROVAL_STATUS.APPROVED, APPROVAL_STATUS.REJECTED),
               field: 'flag_confirmation_letter',
               defaultValue: APPROVAL_STATUS.PENDING,
          },
          company_update_request_date: {
               type: Sequelize.DATE,
               field: "company_update_request_date",
          },
          flag_company_details: {
               type: Sequelize.ENUM(APPROVAL_STATUS.PENDING, APPROVAL_STATUS.SUBMITTED, APPROVAL_STATUS.APPROVED, APPROVAL_STATUS.REJECTED),
               field: 'flag_company_details',
               defaultValue: APPROVAL_STATUS.PENDING,
          },
          department_name: {
               type: Sequelize.STRING,
               field: "department_name",
          },
          comment : {
               type : Sequelize.STRING,
               field : "comment"
          },
          technology: {
               type: Sequelize.STRING,
               allowNull: true,
          },
            current_company_project: {
               type: Sequelize.STRING,
               allowNull: true,
          },
     },
     {
          timestamps: true,
          underscored: true,
          createdAt: "created_at",
          updatedAt: "updated_at",
          freezeTableName: true,
     }
);

Company_request_table.sync()
     .catch((err) => console.log(`Error: ${err}`));

module.exports = Company_request_table;