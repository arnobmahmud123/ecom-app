import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function handleApiError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        message: "Validation failed.",
        errors: error.flatten()
      },
      { status: 400 }
    );
  }

  console.error(error);

  return NextResponse.json(
    {
      message: "Internal server error."
    },
    { status: 500 }
  );
}
