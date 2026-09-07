'use client';

import { useMemo, useState } from 'react';
import type { ScheduleSlot } from '@/lib/types';

interface BookingLite {
  day: string;
  start_time: string;
  booking_date: string; // ISO date
  client_name: string;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function toISODate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function TrainerCalendar({ schedule, bookings }: { schedule: ScheduleSlot[]; bookings: BookingLite[] }) {
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState<string | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const todayIso = toISODate(new Date());
  const scheduleDays = useMemo(() => new Set(schedule.map((s) => s.day)), [schedule]);

  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: { day: number; iso: string }[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day);
    cells.push({ day, iso: toISODate(d) });
  }

  const bookedByDayStart = useMemo(
    () => new Set(bookings.map((b) => `${b.day}|${b.start_time}`)),
    [bookings]
  );

  const selectedDetail = useMemo(() => {
    if (!selected) return null;
    const dateObj = new Date(`${selected}T00:00:00`);
    const weekday = DAY_NAMES[dateObj.getDay()];
    const niceDate = dateObj.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const slotsForDay = schedule.filter((s) => s.day === weekday);
    const dayBookings = bookings.filter((b) => b.booking_date === selected);
    return { niceDate, weekday, slotsForDay, dayBookings };
  }, [selected, schedule, bookings]);

  return (
    <div className="card" style={{ padding: 24 }}>
      <div className="cal-head">
        <h4>{MONTH_NAMES[month]} {year}</h4>
        <div className="cal-nav">
          <button className="btn btn-outline btn-sm" onClick={() => { setCursor(new Date(year, month - 1, 1)); setSelected(null); }}>‹ Prev</button>
          <button className="btn btn-outline btn-sm" onClick={() => { setCursor(new Date(year, month + 1, 1)); setSelected(null); }}>Next ›</button>
        </div>
      </div>

      <div className="cal-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="cal-dow">{d}</div>
        ))}
      </div>
      <div className="cal-grid" style={{ marginTop: 6 }}>
        {Array.from({ length: firstDayOffset }).map((_, i) => (
          <div key={`empty-${i}`} className="cal-cell empty" />
        ))}
        {cells.map(({ day, iso }) => {
          const weekday = DAY_NAMES[new Date(`${iso}T00:00:00`).getDay()];
          const dayBookings = bookings.filter((b) => b.booking_date === iso);
          const hasSchedule = scheduleDays.has(weekday);
          const classes = ['cal-cell'];
          if (iso === todayIso) classes.push('today');
          if (iso === selected) classes.push('selected');
          return (
            <div key={iso} className={classes.join(' ')} onClick={() => setSelected(iso)}>
              <div className="cal-daynum">{day}</div>
              <div className="cal-dots">
                {dayBookings.length > 0
                  ? dayBookings.slice(0, 4).map((_, i) => <span key={i} className="cal-dot booked" />)
                  : hasSchedule && <span className="cal-dot" />}
              </div>
            </div>
          );
        })}
      </div>

      {selectedDetail && (
        <div className="cal-daydetail">
          <h4 style={{ fontSize: 15, marginBottom: 14 }}>{selectedDetail.niceDate}</h4>
          {selectedDetail.slotsForDay.length === 0 ? (
            <div className="empty-note">No recurring slots scheduled on {selectedDetail.weekday}s.</div>
          ) : (
            selectedDetail.slotsForDay.map((s, i) => {
              const isBooked = bookedByDayStart.has(`${selectedDetail.weekday}|${s.start}`);
              const bookingOnThisDate = selectedDetail.dayBookings.find((b) => b.start_time === s.start);
              return (
                <div key={i} className={`slot-row${isBooked ? ' is-booked' : ''}`}>
                  <span>
                    {s.start} – {s.end}
                    {s.specialty ? ` · ${s.specialty}` : ''}
                    {bookingOnThisDate ? ` · ${bookingOnThisDate.client_name}` : ''}
                  </span>
                  <span className={isBooked ? 'tag-booked' : 'tag-open'}>{isBooked ? 'Booked' : 'Open'}</span>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
