// Small chart builders for the Explore page. Each returns an HTML string: inline SVG or a table, no script.
// Colours: the validated categorical order (blue, orange, aqua, yellow) and the blue sequential ramp from the
// data-viz reference palette, light theme only (the site has no dark theme). Every chart has a data table.

export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600'];

const esc = (s: string | number) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const W = 720;
const H = 300;
const M = { l: 44, r: 16, t: 14, b: 30 };

function niceMax(v: number): number {
	if (v <= 0) return 1;
	const p = 10 ** Math.floor(Math.log10(v));
	const n = v / p;
	return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

function axes(xs: (string | number)[], yMax: number, fmt: (n: number) => string, xAt: (i: number) => number): string {
	const y = (v: number) => M.t + (H - M.t - M.b) * (1 - v / yMax);
	let out = '';
	for (let k = 0; k <= 4; k++) {
		const v = (yMax * k) / 4;
		out += `<line x1="${M.l}" x2="${W - M.r}" y1="${y(v)}" y2="${y(v)}" class="ch-grid"/><text x="${M.l - 6}" y="${y(v) + 4}" text-anchor="end" class="ch-tick">${esc(fmt(v))}</text>`;
	}
	const step = Math.ceil(xs.length / 9);
	xs.forEach((x, i) => {
		if (i % step === 0 || i === xs.length - 1) out += `<text x="${xAt(i)}" y="${H - 8}" text-anchor="middle" class="ch-tick">${esc(x)}</text>`;
	});
	return out;
}

function table(caption: string, head: string[], rows: (string | number)[][]): string {
	return `<details class="ch-data"><summary>הצגת הנתונים כטבלה</summary><div class="ch-scroll" role="region" aria-label="${esc(caption)}, טבלה" tabindex="0"><table><caption class="sr-only">${esc(caption)}</caption><thead><tr>${head.map((h) => (h ? `<th scope="col">${esc(h)}</th>` : '<td></td>')).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}

function legend(items: { name: string; color: string }[]): string {
	return `<ul class="ch-legend">${items.map((s) => `<li><span class="ch-key" style="background:${s.color}"></span>${esc(s.name)}</li>`).join('')}</ul>`;
}

export interface Series { name: string; color: string; values: (number | null)[] }

/** Stacked bars: one bar for each x, one segment for each series. */
export function stackedBars(label: string, xs: (string | number)[], series: Series[], unit = ''): string {
	const totals = xs.map((_, i) => series.reduce((a, s) => a + (s.values[i] ?? 0), 0));
	const yMax = niceMax(Math.max(...totals));
	const band = (W - M.l - M.r) / xs.length;
	const bw = Math.min(30, band * 0.7);
	const x = (i: number) => M.l + band * i + band / 2;
	const y = (v: number) => M.t + (H - M.t - M.b) * (1 - v / yMax);
	let bars = '';
	xs.forEach((xv, i) => {
		let acc = 0;
		series.forEach((s) => {
			const v = s.values[i] ?? 0;
			if (!v) return;
			const top = y(acc + v);
			const h = y(acc) - top;
			bars += `<rect x="${x(i) - bw / 2}" y="${top}" width="${bw}" height="${Math.max(h - 1, 0.5)}" fill="${s.color}" rx="2"><title>${esc(xv)} · ${esc(s.name)}: ${v}${unit}</title></rect>`;
			acc += v;
		});
	});
	const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" class="ch-svg">${axes(xs, yMax, (n) => String(Math.round(n)), x)}${bars}</svg>`;
	return `<figure class="ch" dir="ltr">${legend(series)}${svg}${table(label, ['', ...series.map((s) => s.name), 'סך הכול'], xs.map((xv, i) => [xv, ...series.map((s) => s.values[i] ?? 0), totals[i]]))}</figure>`;
}

/** Lines: one line for each series. A null value leaves a gap. Direct labels at the last point. */
export function lines(label: string, xs: (string | number)[], series: Series[], opts: { yMax?: number; fmt?: (n: number) => string; tableFmt?: (n: number) => string } = {}): string {
	const fmt = opts.fmt ?? ((n) => String(Math.round(n)));
	const tfmt = opts.tableFmt ?? fmt;
	const yMax = opts.yMax ?? niceMax(Math.max(...series.flatMap((s) => s.values.map((v) => v ?? 0))));
	const x = (i: number) => M.l + ((W - M.l - M.r) * i) / Math.max(xs.length - 1, 1);
	const y = (v: number) => M.t + (H - M.t - M.b) * (1 - v / yMax);
	let body = '';
	series.forEach((s) => {
		let d = '';
		let pen = false;
		s.values.forEach((v, i) => {
			if (v == null) { pen = false; return; }
			d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
			pen = true;
		});
		body += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
		s.values.forEach((v, i) => {
			if (v != null) body += `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${s.color}" stroke="#fff" stroke-width="2"><title>${esc(xs[i])} · ${esc(s.name)}: ${esc(fmt(v))}</title></circle>`;
		});
	});
	const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" class="ch-svg">${axes(xs, yMax, fmt, x)}${body}</svg>`;
	return `<figure class="ch" dir="ltr">${series.length > 1 ? legend(series) : ''}${svg}${table(label, ['', ...series.map((s) => s.name)], xs.map((xv, i) => [xv, ...series.map((s) => (s.values[i] == null ? '' : tfmt(s.values[i] as number)))]))}</figure>`;
}

/** Heat table: rows by columns, blue ramp, the number is in each cell (so the table is the chart). */
export function heat(label: string, cols: (string | number)[], rows: { label: string; values: number[] }[], opts: { max?: number; fmt?: (n: number) => string } = {}): string {
	const fmt = opts.fmt ?? ((n) => String(n));
	const max = opts.max ?? Math.max(...rows.flatMap((r) => r.values), 1);
	const cell = (v: number) => {
		const a = v <= 0 ? 0 : 0.12 + 0.88 * Math.min(v / max, 1);
		return `background:rgba(15,74,150,${a.toFixed(2)});color:${a > 0.5 ? '#fff' : 'inherit'}`;
	};
	return `<figure class="ch ch-heat"><div class="ch-scroll" role="region" aria-label="${esc(label)}, טבלה" tabindex="0"><table dir="ltr"><caption class="sr-only">${esc(label)}</caption><thead><tr><td></td>${cols.map((c) => `<th scope="col">${esc(String(c).slice(-2))}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row" dir="auto">${esc(r.label)}</th>${r.values.map((v, i) => `<td style="${cell(v)}" title="${esc(r.label)} · ${esc(cols[i])}: ${esc(fmt(v))}">${v ? esc(fmt(v)) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div></figure>`;
}

/** Horizontal bars as HTML. */
export function hbars(label: string, items: { label: string; value: number; note?: string }[], color = SERIES[0]): string {
	const max = Math.max(...items.map((i) => i.value), 1);
	return `<figure class="ch ch-bars" aria-label="${esc(label)}"><ol>${items.map((i) => `<li><span class="ch-bar-label" dir="auto">${esc(i.label)}</span><span class="ch-bar-track"><span class="ch-bar" style="width:${((i.value / max) * 100).toFixed(1)}%;background:${color}"></span></span><span class="ch-bar-value">${i.value}${i.note ? ` <small>${esc(i.note)}</small>` : ''}</span></li>`).join('')}</ol></figure>`;
}
