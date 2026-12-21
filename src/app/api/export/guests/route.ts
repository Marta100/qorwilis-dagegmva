import ExcelJS from "exceljs";
import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { getOwnedEvent, isId, listRsvps } from "@/lib/dataService";
import { getI18n } from "@/lib/i18n/server";
import { dropAnswered, flattenGuests, guestStats, overLimit } from "@/lib/stats";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "host") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const eventId = request.nextUrl.searchParams.get("event") ?? "";
  const event = isId(eventId) ? await getOwnedEvent(session.userId, eventId) : null;
  if (!event) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const { t } = await getI18n();
  const rows = flattenGuests(dropAnswered(await listRsvps(eventId)));
  // Over the plan's limit the export is the locked extra (the dashboard still shows everyone).
  const wedding = event.type === "wedding";
  if (overLimit(rows, event.plan, wedding) > 0) return NextResponse.json({ error: "limit" }, { status: 403 });
  const stats = guestStats(rows, wedding);

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(t.guests.title.slice(0, 31));
  ws.columns = [
    { header: t.guests.colName, key: "name", width: 30 },
    { header: t.guests.colGroup, key: "group", width: 26 },
    { header: t.guests.colStatus, key: "status", width: 14 },
    { header: t.guests.colAge, key: "age", width: 16 },
    { header: t.guests.colNote, key: "note", width: 40 },
    { header: t.guests.colTime, key: "at", width: 20 },
  ];
  ws.getRow(1).font = { bold: true };
  for (const r of rows) {
    ws.addRow({
      name: r.name,
      group: r.group,
      status: t.statuses[r.status],
      age: t.ageGroups[r.ageGroup],
      note: r.note ?? "",
      at: new Date(r.at).toLocaleString("en-GB", { timeZone: "Asia/Tbilisi" }),
    });
  }
  ws.addRow({});
  ws.addRow({ name: t.kpi.confirmed, group: stats.byStatus.yes }).font = { bold: true };
  ws.addRow({ name: t.kpi.adults, group: stats.adultsYes });
  ws.addRow({ name: t.kpi.kids, group: stats.kidsYes });

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="guests-${eventId.slice(-6)}.xlsx"`,
      "cache-control": "no-store",
    },
  });
}
