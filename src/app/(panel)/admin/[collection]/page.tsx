import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, Pencil, Plus, Search } from "lucide-react";
import { DeleteRecord } from "@/components/admin-form";
import { AdminValue } from "@/components/admin-value";
import { FilterPanel } from "@/components/filter-panel";
import { DateInput } from "@/components/date-input";
import { FormField } from "@/components/form-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ADMIN, isAdminCollection, isDateField } from "@/lib/admin-schema";
import { hasCollection, listRecords } from "@/lib/adminService";
import { fieldLabel, formSpec, loadRefs, recordTitle } from "@/lib/admin-view";
import { requireRole } from "@/lib/auth";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";

export default async function AdminTable({ params, searchParams }: PageProps<"/admin/[collection]">) {
  await requireRole("admin");
  const [{ collection: name }, sp, { t, locale }] = await Promise.all([params, searchParams, getI18n()]);
  if (!isAdminCollection(name) || !hasCollection(name)) notFound();
  const a = t.admin;
  const get = (k: string) => (typeof sp[k] === "string" ? sp[k] : "");
  const { docs, total, page, pages, filtered } = await listRecords(name, get);
  const refs = await loadRefs(name, locale, docs);
  const { fields, viewOnly } = ADMIN[name];
  const columns = fields.filter((f) => f.table);
  const ctx = { t, locale, name, refs };
  const pageHref = (n: number) => {
    const p = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === "string" && !!e[1] && e[0] !== "page"));
    if (n > 1) p.set("page", String(n));
    return `/admin/${name}${p.size ? `?${p}` : ""}`;
  };
  const icon = buttonVariants({ variant: "ghost", size: "icon-sm" });

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-normal">{a.collections[name]}</h2>
        {!viewOnly && <Link href={`/admin/${name}/new`} className={buttonVariants()}><Plus aria-hidden /> {a.create}</Link>}
      </div>

      <Card size="sm"><CardContent>
        {/* The key resets the fields when the filters in the address change. */}
        <form method="get" key={pageHref(1)}>
          <FilterPanel label={a.filters} count={filtered} className="grid gap-4 max-md:mt-4 sm:grid-cols-2 lg:grid-cols-4">
            {fields.filter((f) => f.filter).flatMap((f) => {
              const label = fieldLabel(t, f.key);
              if (isDateField(f))
                return (["From", "To"] as const).map((side) => (
                  <FormField key={f.key + side} label={fmt(side === "From" ? a.from : a.to, { field: label })}><DateInput name={f.key + side} aria-label={fmt(side === "From" ? a.from : a.to, { field: label })} defaultValue={get(f.key + side)} /></FormField>
                ));
              const options = f.kind === "bool" ? [{ value: "yes", label: a.yes }, { value: "no", label: a.no }] : formSpec(t, locale, name, refs, { ...f, refRole: undefined }).options;
              return (
                <FormField key={f.key} label={label}>
                  {options ? (
                    <NativeSelect name={f.key} defaultValue={get(f.key)}>
                      <NativeSelectOption value="">{t.common.all}</NativeSelectOption>
                      {options.map((o) => <NativeSelectOption key={o.value} value={o.value}>{o.label}</NativeSelectOption>)}
                    </NativeSelect>
                  ) : <Input type="search" name={f.key} defaultValue={get(f.key)} />}
                </FormField>
              );
            })}
            <div className="flex items-end gap-2">
              <Button className="flex-1"><Search aria-hidden /> {a.apply}</Button>
              <Link href={`/admin/${name}`} className={buttonVariants({ variant: "ghost" })}>{t.common.reset}</Link>
            </div>
          </FilterPanel>
        </form>
      </CardContent></Card>

      <p className="text-muted-foreground" role="status">{fmt(a.found, { n: total })}</p>
      {docs.length === 0 ? (
        <Empty><EmptyHeader><EmptyMedia variant="icon"><Search aria-hidden /></EmptyMedia><EmptyDescription>{a.none}</EmptyDescription></EmptyHeader></Empty>
      ) : (
        <Card className="overflow-hidden py-0">
          <Table className="min-w-[60rem]">
            <TableHeader className="bg-muted/60">
              <TableRow>
                {columns.map((f) => <TableHead key={f.key}>{fieldLabel(t, f.key)}</TableHead>)}
                <TableHead className="sticky right-0 bg-muted text-right">{a.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {docs.map((d) => {
                const title = recordTitle(ctx, d);
                return (
                  <TableRow key={d._id}>
                    {columns.map((f) => <TableCell key={f.key}><AdminValue f={f} doc={d} ctx={ctx} short /></TableCell>)}
                    {/* Stays in view while a wide table scrolls. */}
                    <TableCell className="sticky right-0 bg-card">
                      <div className="flex justify-end gap-1">
                        <Link href={`/admin/${name}/${d._id}`} aria-label={`${a.view}: ${title}`} title={a.view} className={icon}><Eye aria-hidden className="size-5" /></Link>
                        {!viewOnly && <Link href={`/admin/${name}/${d._id}/edit`} aria-label={`${t.common.edit}: ${title}`} title={t.common.edit} className={icon}><Pencil aria-hidden className="size-5" /></Link>}
                        <DeleteRecord name={name} id={d._id} title={title} />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
      {pages > 1 && (
        <nav aria-label={fmt(a.page, { page, pages })} className="flex items-center justify-center gap-4">
          {page > 1 && <Link href={pageHref(page - 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>{a.prev}</Link>}
          <span>{fmt(a.page, { page, pages })}</span>
          {page < pages && <Link href={pageHref(page + 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>{a.next}</Link>}
        </nav>
      )}
    </section>
  );
}
