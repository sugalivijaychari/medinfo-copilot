// The limits of the access flow as the server sets them: ACCESS_HOURS and QUESTIONS_PER_ACCESS
// in backend/app/config.py, and MINUTES_A_CODE_IS_VALID in backend/app/access/service.py.
// The landing page states them before a visitor has access, so they are repeated here;
// a change on the server is made here too.
export const ACCESS_HOURS = 24;
export const QUESTIONS_PER_ACCESS = 30;
export const MINUTES_A_CODE_IS_VALID = 10;
export const CODE_LENGTH = 6;
