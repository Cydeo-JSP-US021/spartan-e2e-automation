export type ApiGender = 'Male' | 'Female';
export type UiGender = 'MALE' | 'FEMALE';

export interface SpartanPayload {
  name: string;
  gender: ApiGender;
  phone: string;
}

export interface Spartan extends SpartanPayload {
  id: number;
}

export interface SpartanPartialUpdatePayload {
  name?: string;
  gender?: ApiGender;
  phone?: string;
}

export interface SpartanSearchCriteria {
  nameContains?: string;
  gender?: string;
}

export interface ResponseWrapper<T = undefined> {
  message: string;
  totalElement?: number;
  data?: T;
}

export interface ValidationException {
  errorField: string;
  rejectedValue?: unknown;
  reason: string;
}

export interface ExceptionWrapper {
  message: string;
  httpStatus: string;
  localDateTime: string;
  errorCount?: number;
  validationExceptions?: ValidationException[];
}

export interface UiSpartanRow {
  id: number;
  name: string;
  phone: string;
  gender: UiGender;
}
