export interface LineItem {
  id: string;
  concept: string;
  detail: string;
  amount: number;
}

export interface ProviderInfo {
  name: string;
  addressLine1: string;
  addressLine2: string;
  nif: string;
  email: string;
  phone: string;
  iban: string;
}

export interface ClientInfo {
  id?: string; // Optional ID for saved clients
  name: string;
  addressLine1: string;
  addressLine2: string;
  nif: string;
}

export interface InvoiceSettings {
  provider: ProviderInfo;
  legalText: string;
  ivaRate: number;
  irpfRate: number;
}

export interface InvoiceData {
  number: string;
  date: string;
  client: ClientInfo;
  items: LineItem[];
}

export interface SavedInvoice extends InvoiceData {
  savedAt: number; // Timestamp
  total: number; // Cached total for easy display
}