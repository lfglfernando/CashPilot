import API_BASE_URL from "./api";
import { getAccessToken } from "./authStorage";

function authorizationHeaders(): HeadersInit {
  const token = getAccessToken();
  if (!token) throw new Error("errors.session");
  return { Authorization: `Bearer ${token}` };
}

export interface DashboardSummary {
  year: number;
  month: number;
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  profitMargin: number;
}

export interface MonthlyProfitLoss {
  month: number;
  revenue: number;
  expenses: number;
  netProfit: number;
}

export async function getDashboardSummary(
  year: number,
  month: number
): Promise<DashboardSummary> {
  const params = new URLSearchParams({
    year: String(year),
    month: String(month),
  });

  const response = await fetch(
    `${API_BASE_URL}/api/dashboard/summary?${params}`,
    { headers: authorizationHeaders() }
  );

  if (!response.ok) {
    throw new Error("errors.dashboard");
  }

  return response.json() as Promise<DashboardSummary>;
}

export async function getMonthlyProfitLoss(
  year: number
): Promise<MonthlyProfitLoss[]> {
  const params = new URLSearchParams({
    year: String(year),
  });

  const response = await fetch(
    `${API_BASE_URL}/api/dashboard/monthly-profit-loss?${params}`,
    { headers: authorizationHeaders() }
  );

  if (!response.ok) {
    throw new Error("errors.dashboard");
  }

  const data = await response.json();

  if (!Array.isArray(data.months)) {
    throw new Error("Invalid monthly profit and loss response");
  }

  return data.months as MonthlyProfitLoss[];
}
