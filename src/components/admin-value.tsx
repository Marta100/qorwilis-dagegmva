import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getPath, isDateField, type AdminCollection, type AdminField } from "@/lib/admin-schema";
import { fieldLabel, optionLabel, type Refs } from "@/lib/admin-view";
import type { AdminDoc } from "@/lib/adminService";
import type { Locale } from "@/lib/config";
import { stamp } from "@/lib/event-utils";
import type { Dict } from "@/lib/i18n";

type Ctx = { t: Dict; locale: Locale; name: AdminCollection; refs: Refs };

function Photo({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" loading="lazy" className="size-16 rounded-lg border object-cover" />
    </a>
  );
}

/** One stored value, readable. `short`: for a table cell. */
export function AdminValue({ f, doc, ctx, short }: { f: AdminField; doc: AdminDoc | Record<string, unknown>; ctx: Ctx; short?: boolean }) {
  const { t, locale, name, refs } = ctx;
  const a = t.admin;
  const v = getPath(doc, f.key);
  if (f.kind === "bool") return (f.defaultOn ? v !== false : !!v) ? <Badge variant="success">{a.yes}</Badge> : <span className="text-muted-foreground">{a.no}</span>;
  if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return <span className="text-muted-foreground">{a.empty}</span>;
  if (isDateField(f)) return <span className="whitespace-nowrap tabular-nums">{stamp(v as string)}</span>;
  if (f.kind === "image") return <Photo url={v as string} />;
  if (f.kind === "images") return <span className="flex flex-wrap gap-2">{(v as string[]).map((u) => <Photo key={u} url={u} />)}</span>;
  if (f.kind === "ref" || f.kind === "refs")
    return (
      <span className="flex flex-wrap gap-x-3 gap-y-1">
        {[v].flat().map((id) => {
          const label = refs.get(f.ref!)?.find((o) => o.value === id)?.label;
          return !label || f.ref === "categories" ? <span key={String(id)}>{label ?? String(id)}</span>
            : <Link key={String(id)} href={`/admin/${f.ref}/${id}`} className="text-primary underline underline-offset-4">{label}</Link>;
        })}
      </span>
    );
  if (f.kind === "rows")
    return (
      <Table>
        <TableHeader><TableRow>{f.sub!.map((s) => <TableHead key={s.key}>{fieldLabel(t, s.key)}</TableHead>)}</TableRow></TableHeader>
        <TableBody>
          {(v as Record<string, unknown>[]).map((row, i) => (
            <TableRow key={i}>{f.sub!.map((s) => <TableCell key={s.key}><AdminValue f={s} doc={row} ctx={ctx} /></TableCell>)}</TableRow>
          ))}
        </TableBody>
      </Table>
    );
  if (f.options) return <>{optionLabel(t, locale, name, f.key, String(v))}</>;
  if (f.key === "size") return <span className="tabular-nums">{Math.round(Number(v) / 1024)} KB</span>;
  if (f.key === "ratingAvg") return <>{Number(v).toFixed(1)}</>;
  if (f.key === "providers") return <>{(v as (keyof typeof a.providers)[]).map((p) => a.providers[p] ?? p).join(", ")}</>;
  const text = Array.isArray(v) ? v.join(", ") : String(v);
  return <span className={short ? "line-clamp-2 max-w-80 break-words" : "break-words whitespace-pre-wrap"}>{text}</span>;
}
