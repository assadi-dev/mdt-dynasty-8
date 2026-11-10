import {
  changeRoleManyEmployeesSchema,
  setZonesManyEmployeesSchema,
  changeRoleSchema,
  checkLoginSchema,
  createEmployeeSchema,
  deleteManyEmployeesSchema,
  employeeIdSchema,
  liftManyEmployeesSchema,
  listEmployeesSchema,
  listTeamSchema,
  revokeSessionsManyEmployeesSchema,
  suspendEmployeeSchema,
  suspendManyEmployeesSchema,
  updateEmployeeSchema,
  updateMyProfileSchema,
  updatePhotoSchema,
} from "./schema"

export const employeesValidator = {
  validateUpdateMyProfile: (data: unknown) =>
    updateMyProfileSchema.safeParse(data),
  validateId: (data: unknown) => employeeIdSchema.safeParse(data),
  validateCreate: (data: unknown) => createEmployeeSchema.safeParse(data),
  validateCheckLogin: (data: unknown) => checkLoginSchema.safeParse(data),
  validateUpdate: (data: unknown) => updateEmployeeSchema.safeParse(data),
  validateList: (data: unknown) => listEmployeesSchema.safeParse(data),
  validateTeamList: (data: unknown) => listTeamSchema.safeParse(data),
  validateDeleteMany: (data: unknown) =>
    deleteManyEmployeesSchema.safeParse(data),
  validateChangeRole: (data: unknown) => changeRoleSchema.safeParse(data),
  validateUpdatePhoto: (data: unknown) => updatePhotoSchema.safeParse(data),
  validateSuspend: (data: unknown) => suspendEmployeeSchema.safeParse(data),
  validateSuspendMany: (data: unknown) =>
    suspendManyEmployeesSchema.safeParse(data),
  validateLiftMany: (data: unknown) => liftManyEmployeesSchema.safeParse(data),
  validateRevokeSessionsMany: (data: unknown) =>
    revokeSessionsManyEmployeesSchema.safeParse(data),
  validateChangeRoleMany: (data: unknown) =>
    changeRoleManyEmployeesSchema.safeParse(data),
  validateSetZonesMany: (data: unknown) =>
    setZonesManyEmployeesSchema.safeParse(data),
}
