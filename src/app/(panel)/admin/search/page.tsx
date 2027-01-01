import Link from "next/link";
import { Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { searchRecords } from "@/lib/adminService";
import { requireRole } from "@/lib/auth";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";

/** The top bar's search: names, e-mails and titles in every collection that has them. */
export default async function AdminSearch({ searchParams }: PageProps<"/admin/search">) {
  await requireRole("admin");
  const [{ t }, { q }] = await Promise.all([getI18n(), searchParams]);
  const text = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const groups = (await searchRecords(text)).filter((g) => g.found.length);
  const a = t.admin;
  return (
    <section className="space-y-6">
      <h2 className="text-3xl font-normal wrap-anywhere">{fmt(a.searchFor, { q: text })}</h2>
      {groups.length === 0 && <Empty><EmptyHeader><EmptyMedia variant="icon"><Search aria-hidden /></EmptyMedia><EmptyDescription>{a.none}</EmptyDescription></EmptyHeader></Empty>}
      <div className="grid items-start gap-5 md:grid-cols-2">
        {groups.map((g) => (
          <Card key={g.name} size="sm">
            <CardHeader><CardTitle>{a.collections[g.name]}</CardTitle></CardHeader>
            <CardContent>
              <ul className="divide-y">
                {g.found.map((r) => (
                  <li key={r.id}><Link href={`/admin/${g.name}/${r.id}`} className="block py-2.5 hover:underline"><span className="font-medium wrap-anywhere">{r.title}</span>{r.note && <span className="block text-sm text-muted-foreground wrap-anywhere">{r.note}</span>}</Link></li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
