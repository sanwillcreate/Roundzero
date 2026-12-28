export const consumption = { tokens: 0, characters: 0, seconds: 0 };
export async function request<T>(
  data: object,
  signal?: AbortSignal,
): Promise<T> {
  const form = data instanceof FormData;
  const res = await fetch("/api/session", {
    method: "POST",
    headers: form ? {} : { "Content-Type": "application/json" },
    body: form ? data : JSON.stringify(data),
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(60000)])
      : AbortSignal.timeout(60000),
  });
  consumption.tokens += Number(res.headers.get("X-Tokens"));
  consumption.characters += Number(res.headers.get("X-Characters"));
  if (form) {
    const blob = data.get("file");
    if (blob instanceof Blob) consumption.seconds += (blob.size - 44) / 32000;
  }
  const result = await res.json();
  if (!res.ok) throw Error(result.error);
  return result;
}
export async function extract(file: File) {
  if (
    file.size > 5000000 ||
    file.type !== "application/pdf" ||
    !(await file.slice(0, 5).text()).startsWith("%PDF-")
  )
    throw Error("Select a PDF under 5 MB.");
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const doc = await pdf.getDocument({
    data: await file.arrayBuffer(),
    maxImageSize: 4000000,
  }).promise;
  try {
    if (doc.numPages > 10) throw Error("Use a resume of up to ten pages.");
    let text = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      text +=
        content.items
          .map((item) =>
            "str" in item ? item.str + (item.hasEOL ? "\n" : "") : "",
          )
          .join(" ") + "\n";
    }
    if (text.trim().length < 20)
      throw Error(
        "No readable text. Use a text PDF or enter details manually.",
      );
    return text.slice(0, 16000);
  } finally {
    await doc.loadingTask.destroy();
  }
}
