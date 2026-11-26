import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Mail, MapPin, Navigation, Phone } from 'lucide-react';
import { apiFetch } from '../api/client';

export default function ShowroomsPage() {
  const [showrooms, setShowrooms] = useState([]);
  const [selected, setSelected] = useState(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    document.title = 'Hệ thống Showroom MUCARDI toàn quốc';
    apiFetch('/showrooms').then((res) => {
      setShowrooms(res.data);
      setSelected(res.data[0] || null);
    });
  }, []);

  const locateNearest = () => {
    setLocating(true);
    navigator.geolocation?.getCurrentPosition(
      async (pos) => {
        const res = await apiFetch(`/showrooms?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`);
        setShowrooms(res.data);
        setSelected(res.data[0] || null);
        setLocating(false);
      },
      async () => {
        const res = await apiFetch('/showrooms?lat=10.7769&lng=106.7009');
        setShowrooms(res.data);
        setSelected(res.data[0] || null);
        setLocating(false);
      }
    );
  };

  return (
    <section className="section" style={{ paddingTop: 36 }}>
      <div className="container">
        <div className="section-header">
          <div>
            <p className="eyebrow">Mạng lưới chi nhánh chính hãng · FR11</p>
            <h2>Showroom MUCARDI Việt Nam</h2>
          </div>
          <button type="button" className="btn btn--navy" onClick={locateNearest} disabled={locating}>
            <Compass size={16} /> {locating ? 'Đang định vị...' : 'Định vị Showroom gần tôi nhất'}
          </button>
        </div>

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div style={{ display: 'grid', gap: 14 }}>
            {showrooms.map((sr) => (
              <div
                key={sr.MaShowroom}
                className="panel"
                onClick={() => setSelected(sr)}
                style={{
                  cursor: 'pointer',
                  borderColor: selected?.MaShowroom === sr.MaShowroom ? 'var(--navy)' : 'var(--border)',
                  borderWidth: selected?.MaShowroom === sr.MaShowroom ? 2 : 1
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ fontSize: 18, color: 'var(--navy)' }}>{sr.TenShowroom}</strong>
                  {sr.KhoangCachKm !== undefined ? (
                    <span className="badge badge--ok tabular">Cách {sr.KhoangCachKm} km</span>
                  ) : (
                    <span className="badge">{sr.TinhThanh}</span>
                  )}
                </div>
                <p style={{ margin: '0 0 6px', fontSize: 13.5, color: 'var(--muted)' }}>
                  <MapPin size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} /> {sr.DiaChi}
                </p>
                <p className="tabular" style={{ margin: '0 0 6px', fontSize: 13.5 }}>
                  <Phone size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} /> Hotline: <strong>{sr.Hotline}</strong> · {sr.GioMoCua}
                </p>
                <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--muted)' }}>
                  <Mail size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} /> {sr.Email}
                </p>
                <div style={{ display: 'flex', gap: 10 }}>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sr.ToaDoGPS)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn--outline btn--sm"
                  >
                    <Navigation size={14} /> Mở Google Maps
                  </a>
                  <Link to={`/lai-thu?showroom=${sr.MaShowroom}`} className="btn btn--cta btn--sm">
                    Đặt lịch lái thử tại đây
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="panel" style={{ padding: 0, overflow: 'hidden', minHeight: 520, position: 'sticky', top: 92 }}>
            {selected && (
              <iframe
                title={selected.TenShowroom}
                src={`https://maps.google.com/maps?q=${encodeURIComponent(selected.ToaDoGPS)}&z=15&output=embed`}
                style={{ width: '100%', height: 520, border: 0 }}
                loading="lazy"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
