
export enum EvaluationStatus {
  PASS = 'PASS',
  WARNING = 'WARNING',
  FAIL = 'FAIL',
}

export interface AuditSubItem {
  label: string; // Name of the item (e.g. "1. Aprendizaje competencial")
  pass: boolean;
  details: string; // Evidence or reason for failure
}

export interface CriterionResult {
  id: number;
  name: string; // e.g., "1.1. Metodología"
  status: EvaluationStatus;
  observation: string; 
  items: AuditSubItem[]; // List of specific checks (1-9 items depending on category)
  suggestions: string[];
}

export interface AuditReport {
  overallScore: number; // Now represents absolute number of items passed (0 to 49)
  summary: string;
  criteriaResults: CriterionResult[];
  analyzedFileName: string;
}

export interface UploadState {
  isUploading: boolean;
  isProcessing: boolean;
  progress: number;
  error: string | null;
}

export type Language = 'es' | 'eu';
