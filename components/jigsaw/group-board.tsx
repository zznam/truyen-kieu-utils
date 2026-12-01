import { useState } from 'react'
import { changeSeat, coverage, fillCoverage, swapHomes, type Jigsaw } from '@/lib/jigsaw'

export function GroupBoard({ project, update }: { project: Jigsaw; update: (p: Jigsaw) => void }) {
  const [seat, setSeat] = useState(1)
  const [partner, setPartner] = useState(2)
  const number = Math.min(seat, project.seats.length)
  const chosen = project.seats[number - 1]
  const { byHome, experts } = coverage(project)
  const repair = fillCoverage(project)
  const [last, setLast] = useState('')
  return (
    <section className="jg-card">
      <h2>Hai cách chia nhóm</h2>
      <div className="jg-fields">
        <label>
          Chọn ghế
          <select value={number} onChange={e => setSeat(Number(e.target.value))}>
            {project.seats.map((s, i) => (
              <option value={i + 1} key={i}>
                {i + 1} · nhà {s.home} · mảnh {s.station}
                {s.absent ? ' · vắng' : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mảnh của ghế {number}
          <select
            value={chosen.station}
            onChange={e => update(changeSeat(project, number, { station: Number(e.target.value) }))}
          >
            {project.stations.map((_, i) => (
              <option value={i + 1} key={i}>
                Mảnh {i + 1}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="jg-check">
        <input
          type="checkbox"
          checked={chosen.absent}
          onChange={e => update(changeSeat(project, number, { absent: e.target.checked }))}
        />
        Ghế {number} vắng mặt
      </label>
      <details>
        <summary>Đổi chỗ giữa hai nhóm nhà</summary>
        <label>
          Ghế đổi nhóm với ghế {number}
          <select
            value={Math.min(partner, project.seats.length)}
            onChange={e => setPartner(Number(e.target.value))}
          >
            {project.seats.map((s, i) => (
              <option key={i} value={i + 1}>
                Ghế {i + 1} · nhà {s.home}
              </option>
            ))}
          </select>
        </label>
        <button
          className="button secondary"
          disabled={chosen.home === project.seats[Math.min(partner, project.seats.length) - 1].home}
          onClick={() =>
            update(swapHomes(project, number, Math.min(partner, project.seats.length)))
          }
        >
          Đổi nhóm nhà, giữ mảnh
        </button>
      </details>
      <h3>Bàn chuyên gia</h3>
      <ul>
        {experts.map((numbers, i) => (
          <li key={i}>
            Mảnh {i + 1} ·{' '}
            {numbers.length ? 'ghế ' + numbers.join(', ') : 'không có chuyên gia có mặt'}
          </li>
        ))}
      </ul>
      <h3>Độ phủ nhóm nhà</h3>
      <div className="jg-table">
        <table>
          <caption>Ghế có mặt ở từng mảnh</caption>
          <thead>
            <tr>
              <th scope="col">Nhóm nhà</th>
              {project.stations.map((_, i) => (
                <th scope="col" key={i}>
                  Mảnh {i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {byHome.map((row, h) => (
              <tr key={h}>
                <th scope="row">Nhà {h + 1}</th>
                {row.map((ids, i) => (
                  <td data-missing={!ids.length} key={i}>
                    {ids.length ? ids.join(', ') : 'Thiếu'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details>
        <summary>Phương án khi thiếu mảnh</summary>
        {repair.moves.length > 0 && (
          <>
            <p>Chuyển ghế đang cùng giữ một mảnh sang mảnh còn thiếu trong chính nhóm nhà.</p>
            <ul>
              {repair.moves.map(m => (
                <li key={m.number}>
                  Ghế {m.number} · mảnh {m.from} → {m.to}
                </li>
              ))}
            </ul>
          </>
        )}
        <button
          className="button secondary"
          disabled={!repair.moves.length}
          onClick={() => {
            update(repair.project)
            setLast(`Đã phân lại ${repair.moves.length} ghế.`)
          }}
        >
          Áp dụng phân lại
        </button>
        {last && <p role="status">{last}</p>}
        {byHome.every(group => group.every(ids => ids.length)) ? (
          <p>Mọi nhóm nhà đều có người giữ từng mảnh.</p>
        ) : (
          <ul>
            {byHome.flatMap((row, h) =>
              row.flatMap((ids, i) =>
                ids.length
                  ? []
                  : [
                      <li key={h + '/' + i}>
                        Nhà {h + 1} thiếu mảnh {i + 1} ·{' '}
                        {experts[i].length
                          ? `hỏi ghế ${experts[i][0]} ở nhà ${project.seats[experts[i][0] - 1].home}`
                          : 'giáo viên cần cấp thẻ mảnh này'}
                        .
                      </li>,
                    ]
              )
            )}
          </ul>
        )}
      </details>
    </section>
  )
}
