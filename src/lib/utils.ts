import { clsx, type ClassValue } from "clsx";
import { url } from "inspector/promises";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Calls local FastAPI backend to detect fake/real news.
 * @param text The news/article text to analyze
 * @returns The prediction result from the FastAPI backend
 */
export async function analyzeText(text: string): Promise<{ result: string }> {
  const response = await fetch("http://127.0.0.1:5000/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!response.ok) {
    throw new Error("API error: " + response.statusText);
  }
  return await response.json();
}

export async function fetchRandomExamples(n = 1): Promise<string[]> {
  const response = await fetch(`http://127.0.0.1:5000/examples?n=${n}`);
  if (!response.ok) {
    throw new Error('Examples API error: ' + response.statusText);
  }
  const data = await response.json();
  return data.examples || [];
}
