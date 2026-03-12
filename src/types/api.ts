export interface PaginationMeta {
  page: number
  limit: number
  total: number
}

export interface ApiErrorPayload {
  code: string
  message: string
}

export interface ApiSuccessResponse<T> {
  success: true
  data?: T
  meta?: PaginationMeta
}

export interface ApiFailureResponse {
  success: false
  error: ApiErrorPayload
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiFailureResponse
