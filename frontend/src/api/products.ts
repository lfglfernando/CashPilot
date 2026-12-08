import { getAccessToken } from "../services/authStorage";
import API_BASE_URL from "../services/api";
import type { ProfitInputs, ProfitResult } from "./productProfit";

export type ProductInputs = ProfitInputs & { name: string };
export type SavedProduct = ProfitResult & { id: string; name: string };
export type ProductErrors = Partial<Record<keyof ProductInputs, string>>;

export class ProductsApiError extends Error {
  status: number;
  fieldErrors: ProductErrors;

  constructor(message: string, status: number, fieldErrors: ProductErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}


export function getProductToken() {
  return getAccessToken();
}

async function request(path: string, method: string, signal: AbortSignal, input?: ProductInputs): Promise<unknown> {
  const token = getProductToken();
  if (!token) throw new ProductsApiError("errors.productsLogin", 401);

  const response = await fetch(`${API_BASE_URL}/api/products${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(input ? { "Content-Type": "application/json" } : {}),
    },
    body: input ? JSON.stringify(input) : undefined,
    signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
  });

  if (response.status === 204) return null;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401) throw new ProductsApiError("errors.sessionExpired", 401);
    const fieldErrors: ProductErrors = {};
    if (data && typeof data === "object" && "errors" in data && data.errors && typeof data.errors === "object") {
      for (const field of ["name", "sellingPrice", "costPrice"] as const) {
        const messages = (data.errors as Record<string, unknown>)[field];
        if (Array.isArray(messages) && typeof messages[0] === "string") fieldErrors[field] = field === "name" ? "errors.productName" : "errors.amount";
      }
    }
    throw new ProductsApiError(
      Object.keys(fieldErrors).length ? "errors.productDetails"
        : response.status === 404 ? "errors.productMissing"
          : "errors.products",
      response.status,
      fieldErrors,
    );
  }
  return data;
}

function isProduct(value: unknown): value is SavedProduct {
  if (!value || typeof value !== "object") return false;
  const product = value as Record<string, unknown>;
  return typeof product.id === "string" && typeof product.name === "string"
    && ["sellingPrice", "costPrice", "profitPerUnit", "profitMarginPercent"].every(
      (field) => typeof product[field] === "number" && Number.isFinite(product[field]),
    );
}

export async function loadProducts(signal: AbortSignal): Promise<SavedProduct[]> {
  const data = await request("/", "GET", signal);
  if (!Array.isArray(data) || !data.every(isProduct)) throw new Error("errors.productResponse");
  return data;
}

export async function saveProduct(input: ProductInputs, id: string | null, signal: AbortSignal): Promise<SavedProduct> {
  const data = await request(id ? `/${encodeURIComponent(id)}` : "/", id ? "PUT" : "POST", signal, input);
  if (!isProduct(data)) throw new Error("errors.productResponse");
  return data;
}

export async function deleteProduct(id: string, signal: AbortSignal): Promise<void> {
  await request(`/${encodeURIComponent(id)}`, "DELETE", signal);
}
