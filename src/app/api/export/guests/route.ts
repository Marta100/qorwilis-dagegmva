import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/data";
import { getI18n } from "@/lib/i18n/server";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "couple") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const db = await getDb();
  const { t } = await getI18n();
  const w = await db.weddings.findOne({ owner: session.userId });
  if (!w) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const invs = await db.invitations.find({ wedding: w._id }, { sort: { guestName: 1 } });

  const statusLabel = { yes: t.guests.statusYes, no: t.guests.statusNo, pending: t.guests.statusPending };
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(t.dash.guests);
  ws.columns = [
    { header: t.guests.colGuest, key: "guest", width: 30 },
    { header: t.guests.colStatus, key: "status", width: 14 },
    { header: t.guests.colPeople, key: "attending", width: 10 },
    { header: t.guests.maxPeople, key: "max", width: 12 },
    { header: t.guests.colMessage, key: "message", width: 40 },
    { header: t.invite.giftAmount, key: "gift", width: 12 },
    { header: t.invite.giftMessage, key: "giftMessage", width: 40 },
  ];
  ws.getRow(1).font = { bold: true };
  for (const i of invs) {
    ws.addRow({
      guest: i.guestName,
      status: statusLabel[i.status],
      attending: i.status === "yes" ? i.attending : 0,
      max: i.maxPeople,
      message: i.message ?? "",
      gift: i.giftAmount ?? "",
      giftMessage: i.giftMessage ?? "",
    });
  }
  const total = invs.reduce((n, i) => n + (i.status === "yes" ? i.attending : 0), 0);
  ws.addRow({});
  ws.addRow({ guest: t.dash.statHeadcount, attending: total }).font = { bold: true };

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="guests.xlsx"`,
      "cache-control": "no-store",
    },
  });
}
