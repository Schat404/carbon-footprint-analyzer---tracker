export type CategoryType = "Food" | "Transport" | "Utilities" | "Shopping";

export interface AnalyzedItem {
  name: string;
  category: CategoryType;
  quantity: number;
  unit: string;
  micro_insight: string;
}

export interface ReceiptMetadata {
  invoice_date: string | null;
  total_cost: number;
}

export interface AnalyzedReceipt {
  id: string;
  title: string;
  invoice_date: string | null;
  total_cost: number;
  items: AnalyzedItem[];
  parsedAt: string;
  rawTextUsed?: string;
}

export interface DemoTemplate {
  id: string;
  title: string;
  description: string;
  text: string;
}
