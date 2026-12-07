import { TransactionRecord } from "../types/ledger";
import { sortTransactionsNewestFirst } from "./finance";
import { formatPoishaPlainInput } from "./money";

export function escapeCsvField(value: string): string {
  const str = String(value);
  if (
    str.includes(",") ||
    str.includes('"') ||
    str.includes("\n") ||
    str.includes("\r")
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildLedgerCsv(
  startingBalancePoisha: number,
  transactions: readonly TransactionRecord[],
): string {
  const header =
    "record_type,id,date,type,category,description,amount_bdt,amount_poisha,currency";

  const startingRow = [
    "STARTING_BALANCE",
    "starting_balance",
    "",
    "STARTING_BALANCE",
    "",
    "Opening starting balance",
    formatPoishaPlainInput(startingBalancePoisha),
    String(Math.trunc(startingBalancePoisha)),
    "BDT",
  ]
    .map(escapeCsvField)
    .join(",");

  const sorted = sortTransactionsNewestFirst(transactions);
  const txRows = sorted.map((tx) =>
    [
      "TRANSACTION",
      tx.id,
      tx.dateIso,
      tx.type,
      tx.category,
      tx.description,
      formatPoishaPlainInput(tx.amountPoisha),
      String(Math.trunc(tx.amountPoisha)),
      tx.currency,
    ]
      .map(escapeCsvField)
      .join(","),
  );

  return [header, startingRow, ...txRows].join("\r\n");
}

export function getCsvExportFilename(todayIso: string): string {
  return `artho-transactions-${todayIso}.csv`;
}
