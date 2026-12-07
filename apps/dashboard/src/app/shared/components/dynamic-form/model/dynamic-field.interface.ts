import { ValidatorFn } from "@angular/forms";

export type DynamicFieldType =
  | "text"
  | "email"
  | "password"
  | "number"
  | "tel"
  | "textarea"
  | "select"
  | "file";

export interface DynamicFieldOption {
  label: string;
  value: string | number;
}

export interface DynamicFieldValidators {
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string | RegExp;
  custom?: ValidatorFn[];
}

export interface DynamicFileConfig {
  multiple?: boolean;
}

export interface DynamicField {
  name: string;
  type: DynamicFieldType;
  label: string;
  id:string;
  placeholder?: string;
  helperText?: string;

  defaultValue?: unknown;
  disabled?: boolean;
  readonly?: boolean;

  rows?: number;

  validators?: DynamicFieldValidators;

  options?: DynamicFieldOption[];

  fileConfig?: DynamicFileConfig;

  // Derived field: its value is recalculated from the other values whenever the form changes
  // (e.g. price after discount). Usually combined with `readonly`
  compute?: (values: Record<string, any>) => unknown;

  span?: 1 | 2 | 3 | 4 | 6 | 12;
}
