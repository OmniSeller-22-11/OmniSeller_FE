import { isAxiosError } from 'axios';

const NETWORK_ERROR = 'Không thể kết nối đến máy chủ. Vui lòng thử lại.';

export function authErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    if (!error.response) return NETWORK_ERROR;
    const message = (error.response.data as { message?: unknown } | undefined)?.message;
    if (typeof message === 'string' && message.trim().length > 0) return message;
  }
  return fallback;
}
