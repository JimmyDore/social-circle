import * as d3 from 'd3'
import type { AppData } from '../lib/model'

export interface Serie {
  nom: string
  points: { date: Date; valeur: number }[]
}

export function seriesDepuis(data: AppData, personneId?: string): Serie[] {
  return data.personnes
    .filter((p) => (personneId ? p.id === personneId : true))
    .map((p) => ({
      nom: p.nom,
      points: data.notes
        .filter((n) => n.personneId === p.id)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((n) => ({ date: new Date(n.date), valeur: n.valeur })),
    }))
    .filter((s) => s.points.length > 0)
}

export function renderTimeline(
  svg: SVGSVGElement,
  series: Serie[],
  width: number,
  height: number,
): void {
  const sel = d3.select(svg)
  sel.selectAll('*').remove()
  sel.attr('viewBox', `0 0 ${width} ${height}`)

  const marge = { top: 16, right: 90, bottom: 28, left: 28 }
  const dates = series.flatMap((s) => s.points.map((p) => p.date))
  if (dates.length === 0) return

  const x = d3
    .scaleTime()
    .domain(d3.extent(dates) as [Date, Date])
    .range([marge.left, width - marge.right])
  // 1 (proche) en HAUT, 10 (périphérie) en bas — l'axe se lit comme une distance.
  const y = d3
    .scaleLinear()
    .domain([1, 10])
    .range([marge.top, height - marge.bottom])

  sel
    .append('g')
    .attr('transform', `translate(0,${height - marge.bottom})`)
    .call(d3.axisBottom(x).ticks(5).tickSizeOuter(0))
    .attr('color', '#52525b')

  sel
    .append('g')
    .attr('transform', `translate(${marge.left},0)`)
    .call(d3.axisLeft(y).tickValues([1, 5, 10]).tickSizeOuter(0))
    .attr('color', '#52525b')

  const couleur = d3.scaleOrdinal<string, string>(d3.schemeTableau10).domain(series.map((s) => s.nom))
  const ligne = d3
    .line<{ date: Date; valeur: number }>()
    .x((p) => x(p.date))
    .y((p) => y(p.valeur))

  for (const s of series) {
    sel
      .append('path')
      .datum(s.points)
      .attr('fill', 'none')
      .attr('stroke', couleur(s.nom))
      .attr('stroke-width', 1.5)
      .attr('d', ligne)
    sel
      .selectAll(null)
      .data(s.points)
      .join('circle')
      .attr('cx', (p) => x(p.date))
      .attr('cy', (p) => y(p.valeur))
      .attr('r', 3)
      .attr('fill', couleur(s.nom))
    const fin = s.points[s.points.length - 1]
    sel
      .append('text')
      .attr('x', x(fin.date) + 8)
      .attr('y', y(fin.valeur) + 4)
      .attr('fill', couleur(s.nom))
      .attr('font-size', 11)
      .text(s.nom)
  }
}
