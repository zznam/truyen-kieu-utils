'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { downloadText } from '@/components/download-text'
import { agreement, type Locus, type Profile } from '@/lib/collation-align'
import {
  apparatus,
  decisionState,
  editedEdition,
  parallelCsv,
  profileNames,
  type Dossier,
} from '@/lib/collation'

export function ApparatusPanel({
  d,
  loci,
  profile,
}: {
  d: Dossier
  loci: Locus[]
  profile: Profile
}) {
  const [output, setOutput] = useState<'apparatus' | 'edition' | 'csv'>('apparatus')
  const accepted = loci.filter(
    l =>
      decisionState(
        l,
        d.decisions.find(r => r.key === l.key)
      ) === 'accepted'
  ).length
  const text =
    output === 'apparatus'
      ? apparatus(d, loci, profile)
      : output === 'edition'
        ? editedEdition(d, loci)
        : parallelCsv(d, loci)
  const voters = [{ id: null, siglum: 'Nền' }, ...d.witnesses]
  return (
    <section className="col-card col-stack">
      <h2>Bảng khảo dị</h2>
      <p>
        {d.witnesses.length} bản chép · {loci.length} vị trí căn · {accepted} quyết định đã chốt.
      </p>
      <details>
        <summary>Mức đồng thuận từng cặp</summary>
        <p>
          Tỷ số của số vị trí trùng trên số vị trí ít nhất một bản có lời, theo cách so “
          {profileNames[profile]}”.
        </p>
        <ul>
          {voters.flatMap((a, i) =>
            voters.slice(i + 1).map(b => {
              const counts = agreement(loci, a.id, b.id!, profile)
              return (
                <li key={a.siglum + '-' + b.id}>
                  {a.siglum} ↔ {b.siglum} · {counts.same} / {counts.total}
                </li>
              )
            })
          )}
        </ul>
      </details>
      <label>
        Bản xuất
        <select value={output} onChange={e => setOutput(e.target.value as typeof output)}>
          <option value="apparatus">Chú thích khảo dị</option>
          <option value="edition">Bản đọc đã hiệu đính</option>
          <option value="csv">Bảng căn song song CSV</option>
        </select>
      </label>
      <pre className="col-output" aria-label="Xem trước bản xuất">
        {text}
      </pre>
      <Button
        variant="outline"
        onClick={() =>
          downloadText(
            text,
            output === 'csv'
              ? 'kieu-can-dong.csv'
              : output === 'edition'
                ? 'kieu-hieu-dinh.txt'
                : 'kieu-khao-di.txt',
            output === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8'
          )
        }
      >
        Tải bản xuất
      </Button>
    </section>
  )
}
