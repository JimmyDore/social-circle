import * as d3 from 'd3'

export interface PersonnePlacee {
  nom: string
  valeur: number // 1..10
  tags: string[]
}

export function placerAngles(
  personnes: PersonnePlacee[],
): (PersonnePlacee & { angle: number })[] {
  const parAnneau = d3.group(personnes, (p) => p.valeur)
  const resultat: (PersonnePlacee & { angle: number })[] = []
  for (const [valeur, groupe] of parAnneau) {
    // Offset dépendant de l'anneau pour éviter que tous les anneaux s'alignent sur le même rayon.
    const offset = (valeur * Math.PI) / 7
    groupe.forEach((p, i) => {
      resultat.push({ ...p, angle: offset + (i * 2 * Math.PI) / groupe.length })
    })
  }
  return resultat
}

export function renderRings(
  svg: SVGSVGElement,
  personnes: PersonnePlacee[],
  size: number,
  labelMoi: string,
): void {
  const sel = d3.select(svg)
  sel.selectAll('*').remove()
  sel.attr('viewBox', `0 0 ${size} ${size}`)

  const centre = size / 2
  const rayonMax = size / 2 - 24
  const rayon = (valeur: number) => (valeur / 10) * rayonMax

  const g = sel.append('g').attr('transform', `translate(${centre},${centre})`)

  // Anneaux 1..10
  g.selectAll('circle.anneau')
    .data(d3.range(1, 11))
    .join('circle')
    .attr('class', 'anneau')
    .attr('r', rayon)
    .attr('fill', 'none')
    .attr('stroke', '#27272a')
    .attr('stroke-width', 1)

  // Moi, au centre
  g.append('circle').attr('r', 5).attr('fill', '#fafafa')
  g.append('text')
    .attr('y', 20)
    .attr('text-anchor', 'middle')
    .attr('fill', '#71717a')
    .attr('font-size', 11)
    .text(labelMoi)

  // Personnes
  const places = placerAngles(personnes)
  const noeud = g
    .selectAll('g.personne')
    .data(places)
    .join('g')
    .attr('class', 'personne')
    .attr(
      'transform',
      (d) => `translate(${rayon(d.valeur) * Math.cos(d.angle)},${rayon(d.valeur) * Math.sin(d.angle)})`,
    )

  noeud.append('circle').attr('r', 4).attr('fill', '#a1a1aa')
  noeud
    .append('text')
    .attr('y', -9)
    .attr('text-anchor', 'middle')
    .attr('fill', '#d4d4d8')
    .attr('font-size', 11)
    .text((d) => d.nom)
}
