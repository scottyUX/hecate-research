import { Fragment, type ReactNode } from "react";

// Box-and-arrow diagrams for journal papers, drawn with plain elements so
// they follow the paper's colours and wrap on narrow screens. A diagram is a
// list of items read top to bottom; a `split` item fans out into columns,
// each of which is again a list.

type Tone = "plain" | "ink" | "accent" | "dashed";

export type FlowItem =
  | string
  | { t: string; s?: string; tone?: Tone }
  | { label: string }
  | { split: FlowItem[][]; join?: boolean };

const LINE = "var(--paper-muted)";
const GAP = 10;

function isSplit(item: FlowItem): item is { split: FlowItem[][]; join?: boolean } {
  return typeof item === "object" && "split" in item;
}

function isLabel(item: FlowItem): item is { label: string } {
  return typeof item === "object" && "label" in item;
}

function Stem({ head = true, grow = false }: { head?: boolean; grow?: boolean }) {
  return (
    <div className={grow ? "flex min-h-3 flex-1 flex-col items-center" : "flex flex-col items-center"} aria-hidden>
      <div className={grow ? "w-px flex-1" : "h-3 w-px"} style={{ background: LINE }} />
      {head ? (
        <div
          style={{
            width: 0,
            height: 0,
            borderLeft: "4px solid transparent",
            borderRight: "4px solid transparent",
            borderTop: `6px solid ${LINE}`,
          }}
        />
      ) : null}
    </div>
  );
}

function Box({ t, s, tone = "plain" }: { t: string; s?: string; tone?: Tone }) {
  const style =
    tone === "ink"
      ? { background: "var(--paper-ink)", color: "#fff", borderColor: "var(--paper-ink)" }
      : tone === "accent"
        ? { background: "var(--paper-card)", borderColor: "var(--paper-accent)" }
        : { background: "#fff", borderColor: "var(--paper-line)" };
  return (
    <div
      className="max-w-full rounded-md border px-2.5 py-1.5 text-center font-sans text-[12.5px] leading-[1.3]"
      style={{ ...style, borderStyle: tone === "dashed" ? "dashed" : "solid" }}
    >
      <div className="font-semibold">{t}</div>
      {s ? <div className={tone === "ink" ? "text-white/80" : "text-[var(--paper-muted)]"}>{s}</div> : null}
    </div>
  );
}

function Bar({ n }: { n: number }) {
  const inset = `calc((100% - ${(n - 1) * GAP}px) / ${2 * n})`;
  return <div className="h-px" style={{ background: LINE, marginLeft: inset, marginRight: inset }} aria-hidden />;
}

function Split({ columns, join, top }: { columns: FlowItem[][]; join?: boolean; top: boolean }) {
  const n = columns.length;
  return (
    <div className="w-full self-stretch">
      {top ? <Bar n={n} /> : null}
      <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, columnGap: GAP }}>
        {columns.map((items, index) => (
          <div key={index} className="flex min-w-0 flex-col items-center">
            {top ? <Stem head={!isLabel(items[0])} /> : null}
            <Flow items={items} />
            {join ? <Stem head={false} grow /> : null}
          </div>
        ))}
      </div>
      {join ? <Bar n={n} /> : null}
    </div>
  );
}

export function Flow({ items }: { items: FlowItem[] }) {
  return (
    <div className="flex w-full min-w-0 flex-col items-center">
      {items.map((item, index) => (
        <Fragment key={index}>
          {index > 0 ? <Stem head={!isSplit(item) && !isLabel(item)} /> : null}
          {isSplit(item) ? (
            <Split columns={item.split} join={item.join} top={index > 0} />
          ) : isLabel(item) ? (
            <div className="font-mono text-[11px] tracking-wide text-[var(--paper-muted)] uppercase">{item.label}</div>
          ) : typeof item === "string" ? (
            <Box t={item} />
          ) : (
            <Box {...item} />
          )}
        </Fragment>
      ))}
    </div>
  );
}

export function DiagramFigure({ id, caption, children }: { id: string; caption: string; children: ReactNode }) {
  return (
    <figure id={id} className="my-6 scroll-mt-8">
      <div className="overflow-x-auto rounded-md border border-[var(--paper-line)] bg-[var(--paper-card)]/40 p-4">
        <div className="min-w-[520px]">{children}</div>
      </div>
      <figcaption className="mt-2 font-sans text-[13px] leading-[1.45] text-[#555]">{caption}</figcaption>
    </figure>
  );
}

export function DiagramPanels({ panels }: { panels: { title: string; body: ReactNode }[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {panels.map((panel) => (
        <div key={panel.title} className="min-w-0">
          <p className="mb-2 text-center font-sans text-[12px] font-semibold tracking-wide text-[var(--paper-muted)] uppercase">
            {panel.title}
          </p>
          {panel.body}
        </div>
      ))}
    </div>
  );
}
