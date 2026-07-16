export type ApiResponse<T = unknown> = {
  data: T | null;
  error: string | null;
  message: string;
};

export function ok<T>(data: T, message = "OK"): ApiResponse<T> {
  return { data, error: null, message };
}

export function fail(error: string, message = "Request failed"): ApiResponse<null> {
  return { data: null, error, message };
}

export function jsonOk<T>(data: T, message = "OK", status = 200) {
  return Response.json(ok(data, message), { status });
}

export function jsonFail(error: string, status = 400, message = "Request failed") {
  return Response.json(fail(error, message), { status });
}
