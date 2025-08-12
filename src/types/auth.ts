// src/types/auth.ts
export interface SignInResponse {
  status: number;
  data: {
    message: string;
    success: boolean;
    data: {
      emp_id: number;
      user_name: string;
      emp_name: string;
      emp_designation: string;
      area: string;
      division: string;
      headquarter: string;
      region: string;
      role: string;
      password: string;
      vedio_limit: number | null;
      '1lmanager_id': number | null;
      '2lmanager_id': number | null;
      '3lmanager_id': number | null;
    };
  };
}