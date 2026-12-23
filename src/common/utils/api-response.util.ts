import type { ApiResponse } from '../interfaces/api-response.interface.js';

export function apiSuccess<T = null>(
  message: string,
  data: T | null = null,
): ApiResponse<T> {
  return {
    success: true,
    message,
    data,
  };
}

export function apiFailure<T = null>(
  message: string,
  data: T | null = null,
): ApiResponse<T> {
  return {
    success: false,
    message,
    data,
  };
}