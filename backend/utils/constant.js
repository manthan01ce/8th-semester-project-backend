const REPORT_STATUS = {
    PENDING: 'p',
    SUBMITTED: 'y',
    EVALUATED: 'e',
    RESUBMISSION: 'r',
};

const STATUS = {
    INACTIVE: 'inactive',
    ACTIVE: 'active',
};

const EVALUATION_STATUS = {
    PENDING: 'p',
    EVALUATED: 'e',
};

const ROLES = {
    SUPERADMIN: 0,
    STUDENT: 1,
    FACULTY: 2,
    ADMIN: 3,
    EVALUATOR: 4,
};

const WEEK_STATUS = {
    RED: 'r',
    GREEN: 'g',
    BLUE: 'b',
    YELLOW: 'y',
    DARK_GREY: 'd',
    LIGHT_GREY: 'l',
}

const APPROVAL_STATUS = {
    PENDING: 'p',
    SUBMITTED: 's',
    APPROVED: 'a',
    REJECTED: 'r',
}

module.exports = {
    REPORT_STATUS,
    STATUS,
    APPROVAL_STATUS,
    ROLES,
    WEEK_STATUS,
    EVALUATION_STATUS,
};
