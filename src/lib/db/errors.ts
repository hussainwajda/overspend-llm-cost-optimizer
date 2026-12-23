// Supabase returns errors as plain objects, which print as "[object Object]"
// in a log line. Turning them into real Errors keeps the code and message.
export function dbError(error: { code?: string; message: string }): Error {
  return new Error(`database error${error.code ? ` ${error.code}` : ""}: ${error.message}`);
}
