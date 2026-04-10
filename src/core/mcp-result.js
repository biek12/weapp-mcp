export function toolResult(result) {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(result, null, 2),
      },
    ],
    structuredContent: result,
  };
}

export function toolErrorText(error) {
  if (!error) return "Unknown error";
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return String(error);
}
