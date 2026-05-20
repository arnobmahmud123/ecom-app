import Papa from "papaparse";
import * as XLSX from "xlsx";

type InventoryRow = {
  sku: string;
  product: string;
  batchNo: string;
  expiryDate: string;
  quantity: number;
  mrp: number;
  salePrice: number;
  purchasePrice: number;
  warehouse: string;
};

type OrderRow = {
  orderNo: string;
  date: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  paymentReference: string;
  total: number;
  customer: string;
};

export function inventoryToCsv(rows: InventoryRow[]) {
  return Papa.unparse(rows);
}

export function ordersToXlsx(rows: OrderRow[]) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Orders");
  return XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
}
