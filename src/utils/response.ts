/**
 * Response envelope used by the front end (inherited from the samuraijs API):
 * resultCode 0 = success, 1 = business error (still HTTP 200 so the client
 * reads `messages[0]`), 10 = captcha (unused).
 */
export const ResultCode = {
  Success: 0,
  Error: 1,
} as const;

export type FieldError = { field: string, error: string };

export type ResponseData<D = object> = {
  data: D,
  resultCode: number,
  messages: string[],
  fieldsErrors: FieldError[],
};

export const ok = <D extends object = object>(data: D = {} as D): ResponseData<D> => ({
  data,
  resultCode: ResultCode.Success,
  messages: [],
  fieldsErrors: [],
});

export const fail = (messages: string | string[], fieldsErrors: FieldError[] = []): ResponseData => ({
  data: {},
  resultCode: ResultCode.Error,
  messages: Array.isArray(messages) ? messages : [messages],
  fieldsErrors,
});
